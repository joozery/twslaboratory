import "server-only";
import { MongoBulkWriteError } from "mongodb";
import { bangkokNow } from "@/lib/format";
import { fromDraft, regNoPrefix, validate, type RecordInput } from "@/lib/records";
import { isRegistered, REGISTRATION, STATION_STATUS, stationsOn } from "@/lib/stations";
import type { TestId } from "@/lib/tests";
import type { PersonDraft, StationMark, VisitRecord } from "@/lib/types";
import { can, type User } from "@/lib/users";
import { recordsCollection, type RecordDoc } from "./db";
import { duplicateKey, HttpError, text } from "./http";
import { listStations } from "./stations";
import { listTests } from "./tests";

// One person may register once a day, which the database checks by ID number. People without a
// number get this stand-in, unique to their record, so they never clash with each other.
const NO_CITIZEN_ID = "none:";

const toRecord = (d: RecordDoc): VisitRecord => ({
  id: d._id, date: d.date, time: d.time, name: d.name, age: d.age, sex: d.sex, company: d.company, department: d.department,
  citizenId: d.citizenId.startsWith(NO_CITIZEN_ID) ? "" : d.citizenId,
  code: d.code ?? "", hn: d.hn ?? "", phone: d.phone ?? "", note: d.note ?? "",
  tests: d.tests, stations: d.stations ?? {},
});

/** The code is left out when empty, so the unique index ignores it */
const toFields = (_id: string, { code, ...input }: RecordInput) => ({
  ...input,
  citizenId: input.citizenId || NO_CITIZEN_ID + _id,
  ...(code && { code }),
});

const mark = (user: User, status: StationMark["status"]): StationMark => ({ status, by: user.name, at: new Date().toISOString() });

/** People who may only see reports never receive names or ID numbers */
function visibleTo(user: User, docs: RecordDoc[]) {
  const records = docs.map(toRecord);
  if (can(user.role, "patients")) return records;
  return records.map((r) => ({ ...r, name: "", citizenId: "", age: null, department: "", code: "", hn: "", phone: "", note: "" }));
}

const FIELDS = { createdAt: 0, updatedAt: 0, createdBy: 0, updatedBy: 0 };

/** Newest first. Record ids contain the date, so the built-in _id index serves these ranges. */
export async function recordsFrom(user: User, date: string) {
  const range = { _id: { $gte: regNoPrefix(date) } };
  const docs = await (await recordsCollection()).find(range, { projection: FIELDS }).sort({ _id: -1 }).toArray();
  return visibleTo(user, docs);
}

/** Everything older than that date; fetched after the page is on screen */
export async function recordsBefore(user: User, date: string) {
  const range = { _id: { $lt: regNoPrefix(date) } };
  const docs = await (await recordsCollection()).find(range, { projection: FIELDS }).sort({ _id: -1 }).toArray();
  return visibleTo(user, docs);
}

/** Added or edited since then, for screens that are already open */
export async function changedRecords(user: User, since: Date) {
  const docs = await (await recordsCollection()).find({ updatedAt: { $gte: since } }, { projection: FIELDS }).toArray();
  return visibleTo(user, docs);
}

type ParseOptions = { known: Set<TestId>; needTests?: boolean };

function parsePerson(body: Record<string, unknown>, { known, needTests = true }: ParseOptions): RecordInput {
  const person: PersonDraft = {
    name: text(body.name, 150),
    citizenId: text(body.citizenId, 13),
    age: typeof body.age === "number" && Number.isInteger(body.age) && body.age >= 0 ? String(body.age) : "",
    sex: body.sex === "male" || body.sex === "female" ? body.sex : "",
    company: text(body.company, 200),
    department: text(body.department, 200),
    code: text(body.code, 40),
    hn: text(body.hn, 40),
    phone: text(body.phone, 30),
    note: text(body.note, 300),
  };
  const tests = (Array.isArray(body.tests) ? body.tests : []).filter((t): t is TestId => known.has(t));
  const problems = validate(person, tests);
  if (!needTests) delete problems.tests;
  const problem = Object.values(problems)[0];
  if (problem) throw new HttpError(400, problem);
  return fromDraft(person, tests);
}

const knownTests = async () => new Set((await listTests()).map((t) => t.id));

function parseDate(value: unknown) {
  const date = text(value, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw new HttpError(400, "วันที่ไม่ถูกต้อง");
  return date;
}

/** The error to show when a unique index refused the write */
function clash(error: unknown) {
  const key = duplicateKey(error);
  if (key === "citizenId") return new HttpError(409, "เลขบัตรนี้ลงทะเบียนในวันเดียวกันแล้ว");
  if (key === "code") return new HttpError(409, "รหัสบาร์โค้ดนี้มีคนอื่นใช้ในวันเดียวกันแล้ว");
  return null;
}

async function nextNumber(date: string) {
  const prefix = regNoPrefix(date);
  const range = { _id: { $gte: prefix, $lt: `${prefix}~` } };
  const last = await (await recordsCollection()).findOne(range, { sort: { _id: -1 }, projection: { _id: 1 } });
  return last ? Number(last._id.slice(prefix.length)) + 1 : 1;
}

const regNo = (date: string, n: number) => regNoPrefix(date) + String(n).padStart(4, "0");

/** Issues the registration number here, so two computers can never get the same one */
export async function createRecord(user: User, body: Record<string, unknown>) {
  const input = parsePerson(body, { known: await knownTests() });
  const date = parseDate(body.date);
  const time = text(body.time, 5);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new HttpError(400, "เวลาไม่ถูกต้อง");

  const records = await recordsCollection();
  for (let attempt = 0; attempt < 20; attempt++) {
    const _id = regNo(date, await nextNumber(date));
    const now = new Date();
    const doc: RecordDoc = {
      _id, date, time, ...toFields(_id, input), stations: { registration: mark(user, "done") },
      createdAt: now, updatedAt: now, createdBy: user.id, updatedBy: user.id,
    };
    try {
      await records.insertOne(doc);
      return toRecord(doc);
    } catch (error) {
      const refused = clash(error);
      if (refused) throw refused;
      if (duplicateKey(error) !== "_id") throw error;
      // another computer took this number a moment ago: try the next one
    }
  }
  throw new HttpError(503, "มีการลงทะเบียนพร้อมกันจำนวนมาก กรุณาลองใหม่");
}

const MAX_IMPORT = 2000;

/** People from a spreadsheet. They wait at the registration desk until someone registers them. */
export async function importRecords(user: User, body: Record<string, unknown>) {
  const date = parseDate(body.date);
  const rows = Array.isArray(body.rows) ? body.rows : [];
  if (!rows.length || rows.length > MAX_IMPORT) throw new HttpError(400, `นำเข้าได้ครั้งละ 1-${MAX_IMPORT} คน`);
  const known = await knownTests();
  let waiting = rows.map((row, i) => {
    try {
      return parsePerson(row && typeof row === "object" ? row : {}, { known, needTests: false });
    } catch (error) {
      throw error instanceof HttpError ? new HttpError(400, `คนที่ ${i + 1}: ${error.message}`) : error;
    }
  });

  const records = await recordsCollection();
  const added: RecordDoc[] = [];
  for (let attempt = 0; attempt < 10; attempt++) {
    // whoever is already on that day's list is skipped, so importing a file twice is harmless
    const existing = await records.find({ date }, { projection: { citizenId: 1, code: 1 } }).toArray();
    const taken = new Set(existing.flatMap((r) => [r.citizenId, r.code && `code:${r.code}`]));
    waiting = waiting.filter(({ citizenId, code }) => {
      const keys = [citizenId, code && `code:${code}`].filter(Boolean);
      if (keys.some((k) => taken.has(k))) return false;
      keys.forEach((k) => taken.add(k));
      return true;
    });
    if (!waiting.length) break;
    const first = await nextNumber(date);
    const now = new Date();
    const docs = waiting.map((input, i): RecordDoc => {
      const _id = regNo(date, first + i);
      return {
        _id, date, time: "00:00", ...toFields(_id, input), stations: { registration: mark(user, "waiting") },
        createdAt: now, updatedAt: now, createdBy: user.id, updatedBy: user.id,
      };
    });
    try {
      await records.insertMany(docs, { ordered: true });
      added.push(...docs);
      waiting = [];
      break;
    } catch (error) {
      if (!(error instanceof MongoBulkWriteError) || error.code !== 11000) throw error;
      // someone registered in between: keep what went in, then number the rest again
      added.push(...docs.slice(0, error.insertedCount));
      waiting = waiting.slice(error.insertedCount);
    }
  }
  if (waiting.length) throw new HttpError(503, `นำเข้าได้ ${added.length} คน กรุณานำเข้าไฟล์เดิมอีกครั้งเพื่อเพิ่มคนที่เหลือ`);
  return { records: added.map(toRecord), skipped: rows.length - added.length };
}

/** With body.register, someone who was only on the list is registered as well */
export async function updateRecord(user: User, id: string, body: Record<string, unknown>) {
  const input = parsePerson(body, { known: await knownTests() });
  const records = await recordsCollection();
  const now = bangkokNow();
  const register = body.register === true && {
    time: now.time,
    "stations.registration": mark(user, "done"),
  };
  try {
    const doc = await records.findOneAndUpdate(
      { _id: id },
      {
        $set: { ...toFields(id, input), ...register, updatedAt: new Date(), updatedBy: user.id },
        ...(!input.code && { $unset: { code: "" as const } }),
      },
      { returnDocument: "after" },
    );
    if (!doc) throw new HttpError(404, "ไม่พบรายการนี้");
    return toRecord(doc);
  } catch (error) {
    throw clash(error) ?? error;
  }
}

/** Changes one station only, so two stations working on the same person never overwrite each other */
export async function setStation(user: User, id: string, body: Record<string, unknown>) {
  const status = text(body.status, 10) as StationMark["status"];
  if (!Object.hasOwn(STATION_STATUS, status)) throw new HttpError(400, "ข้อมูลไม่ถูกต้อง");
  const records = await recordsCollection();
  const current = await records.findOne({ _id: id });
  if (!current) throw new HttpError(404, "ไม่พบรายการนี้");
  const station = stationsOn(await listStations(), current.date).find((s) => s.id === body.station);
  if (!station) throw new HttpError(400, "ไม่มีจุดตรวจนี้ในวันที่ตรวจของคนนี้");
  const arriving = station.id === REGISTRATION && status === "done" && !isRegistered(toRecord(current));
  const doc = await records.findOneAndUpdate(
    { _id: id },
    {
      $set: {
        [`stations.${station.id}`]: mark(user, status),
        ...(arriving && { time: bangkokNow().time }),
        updatedAt: new Date(),
        updatedBy: user.id,
      },
    },
    { returnDocument: "after" },
  );
  if (!doc) throw new HttpError(404, "ไม่พบรายการนี้");
  return toRecord(doc);
}

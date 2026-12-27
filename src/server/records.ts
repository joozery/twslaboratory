import "server-only";
import { fromDraft, regNoPrefix, validate } from "@/lib/records";
import { TESTS } from "@/lib/tests";
import type { PersonDraft, VisitRecord } from "@/lib/types";
import { can, type User } from "@/lib/users";
import { recordsCollection, type RecordDoc } from "./db";
import { duplicateKey, HttpError, text } from "./http";

const toRecord = ({ _id, date, time, name, citizenId, age, sex, company, department, tests }: RecordDoc): VisitRecord => ({
  id: _id, date, time, name, citizenId, age, sex, company, department, tests,
});

/** People who may only see reports never receive names or ID numbers */
function visibleTo(user: User, docs: RecordDoc[]) {
  const records = docs.map(toRecord);
  if (can(user.role, "patients")) return records;
  return records.map((r) => ({ ...r, name: "", citizenId: "", age: null, department: "" }));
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

function parsePerson(body: Record<string, unknown>) {
  const person: PersonDraft = {
    name: text(body.name, 150),
    citizenId: text(body.citizenId, 13),
    age: typeof body.age === "number" && Number.isInteger(body.age) && body.age >= 0 ? String(body.age) : "",
    sex: body.sex === "male" || body.sex === "female" ? body.sex : "",
    company: text(body.company, 200),
    department: text(body.department, 200),
  };
  const wanted = Array.isArray(body.tests) ? body.tests : [];
  const tests = TESTS.filter((t) => wanted.includes(t.id)).map((t) => t.id);
  const problem = Object.values(validate(person, tests))[0];
  if (problem) throw new HttpError(400, problem);
  return fromDraft(person, tests);
}

const sameDay = () => new HttpError(409, "เลขบัตรนี้ลงทะเบียนในวันเดียวกันแล้ว");

/** Issues the registration number here, so two computers can never get the same one */
export async function createRecord(user: User, body: Record<string, unknown>) {
  const person = parsePerson(body);
  const date = text(body.date, 10);
  const time = text(body.time, 5);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw new HttpError(400, "วันที่ไม่ถูกต้อง");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new HttpError(400, "เวลาไม่ถูกต้อง");

  const records = await recordsCollection();
  const prefix = regNoPrefix(date);
  for (let attempt = 0; attempt < 20; attempt++) {
    const last = await records.findOne({ _id: { $gte: prefix, $lt: `${prefix}~` } }, { sort: { _id: -1 }, projection: { _id: 1 } });
    const next = last ? Number(last._id.slice(prefix.length)) + 1 : 1;
    const now = new Date();
    const doc: RecordDoc = { _id: prefix + String(next).padStart(4, "0"), date, time, ...person, createdAt: now, updatedAt: now, createdBy: user.id, updatedBy: user.id };
    try {
      await records.insertOne(doc);
      return toRecord(doc);
    } catch (error) {
      const key = duplicateKey(error);
      if (key === "citizenId") throw sameDay();
      if (key !== "_id") throw error;
      // another computer took this number a moment ago: try the next one
    }
  }
  throw new HttpError(503, "มีการลงทะเบียนพร้อมกันจำนวนมาก กรุณาลองใหม่");
}

export async function updateRecord(user: User, id: string, body: Record<string, unknown>) {
  const person = parsePerson(body);
  try {
    const doc = await (await recordsCollection()).findOneAndUpdate(
      { _id: id },
      { $set: { ...person, updatedAt: new Date(), updatedBy: user.id } },
      { returnDocument: "after" },
    );
    if (!doc) throw new HttpError(404, "ไม่พบรายการนี้");
    return toRecord(doc);
  } catch (error) {
    if (duplicateKey(error) === "citizenId") throw sameDay();
    throw error;
  }
}

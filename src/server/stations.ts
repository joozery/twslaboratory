import "server-only";
import { randomUUID } from "node:crypto";
import { bangkokNow } from "@/lib/format";
import { arrangeStations, stationProblem, stationsOn, type Station } from "@/lib/stations";
import type { User } from "@/lib/users";
import { stationsCollection } from "./db";
import { HttpError, text } from "./http";

/** Built-in stations plus the ones admins have added, removed ones included because old visits still use them */
export async function listStations(): Promise<Station[]> {
  const added = await (await stationsCollection()).find().sort({ createdAt: 1 }).toArray();
  return arrangeStations(
    added.map(({ _id, label, after, from, until }) => ({ id: _id, label, after, from, ...(until && { until }) })),
  );
}

export async function createStation(user: User, body: Record<string, unknown>) {
  const today = bangkokNow().date;
  const current = stationsOn(await listStations(), today);
  const draft = { label: text(body.label, 100).replace(/\s+/g, " "), after: text(body.after, 40) };
  const problem = stationProblem(draft, current);
  if (problem) throw new HttpError(400, problem);
  if (!current.some((s) => s.id === draft.after)) throw new HttpError(400, "กรุณาเลือกลำดับของจุดตรวจ");
  await (await stationsCollection()).insertOne({
    _id: `added-${randomUUID().slice(0, 8)}`, ...draft, from: today, createdAt: new Date(), createdBy: user.id,
  });
  return listStations();
}

/** Takes it out from today on. Earlier visits keep the station and its results. */
export async function removeStation(id: string) {
  const doc = await (await stationsCollection()).findOneAndUpdate(
    { _id: id, until: { $exists: false } },
    { $set: { until: bangkokNow().date } },
    { returnDocument: "after" },
  );
  if (!doc) throw new HttpError(404, "ไม่พบจุดตรวจนี้ หรือถูกลบไปแล้ว");
  return listStations();
}

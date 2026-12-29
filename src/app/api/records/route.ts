import { requireUser } from "@/server/auth";
import { HttpError, readBody, respond } from "@/server/http";
import { listStations } from "@/server/stations";
import { listTests } from "@/server/tests";
import { changedRecords, createRecord, recordsBefore } from "@/server/records";

// a little overlap, so a write that finishes during a check is not missed
const OVERLAP_MS = 5000;

/**
 * GET /api/records?since=<ISO time>  what changed since the last check
 * GET /api/records?before=<date>     everything older than that day
 */
export function GET(request: Request) {
  return respond(async () => {
    const user = await requireUser();
    const params = new URL(request.url).searchParams;
    const now = new Date().toISOString();
    const before = params.get("before");
    if (before !== null) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(before)) throw new HttpError(400, "ข้อมูลไม่ถูกต้อง");
      return { now, records: await recordsBefore(user, before) };
    }
    const since = Date.parse(params.get("since") ?? "");
    if (Number.isNaN(since)) throw new HttpError(400, "ข้อมูลไม่ถูกต้อง");
    const [records, tests, stations] = await Promise.all([
      changedRecords(user, new Date(since - OVERLAP_MS)),
      listTests(),
      listStations(),
    ]);
    return { now, records, tests, stations };
  });
}

export function POST(request: Request) {
  return respond(async () => createRecord(await requireUser("register"), await readBody(request)));
}

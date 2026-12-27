import "server-only";
import { MongoServerError } from "mongodb";

/** An error whose message is safe to show to the user */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Runs a handler and turns errors into JSON; unexpected ones are logged, never sent to the browser */
export async function respond(run: () => Promise<unknown>) {
  try {
    return Response.json(await run(), { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof HttpError) return Response.json({ error: error.message }, { status: error.status });
    console.error("[api]", error instanceof Error ? `${error.name}: ${error.message}` : error);
    return Response.json({ error: "ระบบขัดข้อง กรุณาลองใหม่อีกครั้ง" }, { status: 500 });
  }
}

export async function readBody(request: Request): Promise<Record<string, unknown>> {
  // other sites cannot send this type without asking first, which blocks forged requests
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new HttpError(415, "ข้อมูลไม่ถูกต้อง");
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "ข้อมูลไม่ถูกต้อง");
  return body as Record<string, unknown>;
}

/** Always a plain string, so a request can never smuggle in a query object */
export const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

/** Untrimmed, for passwords */
export const rawText = (value: unknown, max: number) => (typeof value === "string" ? value.slice(0, max) : "");

/** Name of the unique index that refused a write, if that is what happened */
export function duplicateKey(error: unknown) {
  if (!(error instanceof MongoServerError) || error.code !== 11000) return null;
  return Object.keys((error.keyPattern as object | undefined) ?? {})[0] ?? "_id";
}

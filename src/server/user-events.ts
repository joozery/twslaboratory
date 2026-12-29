import "server-only";
import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import type { UserEvent } from "@/lib/user-events";
import type { User } from "@/lib/users";
import { userEventsCollection } from "./db";

const SHOWN = 100;

/** Where the current request comes from */
async function origin() {
  const list = await headers();
  // the last address is the one our own host added; anything before it can be made up by the sender
  const ip = list.get("x-forwarded-for")?.split(",").at(-1)?.trim().replace(/^::ffff:/, "") ?? "";
  return { ip: ip.slice(0, 45), userAgent: (list.get("user-agent") ?? "").slice(0, 400) };
}

const who = ({ id, name, email }: User) => ({ id, name, email });

/** Call after the change has been made. A failure here must not make a finished change look failed. */
export async function logUserEvent(me: User, target: User, { action, changes }: Pick<UserEvent, "action" | "changes">) {
  try {
    await (await userEventsCollection()).insertOne({
      _id: randomUUID(),
      at: new Date(),
      action,
      by: who(me),
      target: { ...who(target), role: target.role },
      changes,
      ...(await origin()),
    });
  } catch (error) {
    console.error("[user-events]", error instanceof Error ? `${error.name}: ${error.message}` : error);
  }
}

/** Newest first */
export async function listUserEvents(): Promise<UserEvent[]> {
  const docs = await (await userEventsCollection()).find().sort({ at: -1 }).limit(SHOWN).toArray();
  return docs.map(({ _id, at, ...event }) => ({ ...event, id: _id, at: at.toISOString() }));
}

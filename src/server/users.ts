import "server-only";
import { randomUUID } from "node:crypto";
import type { UserChange } from "@/lib/user-events";
import { isLastAdmin, ROLES, validateUser, type User, type UserDraft } from "@/lib/users";
import { endAllSessions, toUser } from "./auth";
import { usersCollection, type UserDoc } from "./db";
import { duplicateKey, HttpError, text } from "./http";
import { logUserEvent } from "./user-events";

export async function listUsers() {
  return (await (await usersCollection()).find().sort({ createdAt: 1 }).toArray()).map(toUser);
}

function parseUser(body: Record<string, unknown>): UserDraft {
  const role = ROLES.find((r) => r === body.role);
  if (!role) throw new HttpError(400, "กรุณาเลือกบทบาท");
  const draft = { name: text(body.name, 100), email: text(body.email, 200).toLowerCase(), role };
  const problem = Object.values(validateUser(draft, []))[0];
  if (problem) throw new HttpError(400, problem);
  return draft;
}

const emailTaken = () => new HttpError(409, "อีเมลนี้มีผู้ใช้งานอื่นใช้แล้ว");

const newDoc = (_id: string, draft: UserDraft): UserDoc => {
  const now = new Date();
  return { _id, username: `google:${_id}`, ...draft, active: true, createdAt: now, updatedAt: now };
};

export async function createUser(me: User, body: Record<string, unknown>) {
  const doc = newDoc(randomUUID(), parseUser(body));
  try {
    await (await usersCollection()).insertOne(doc);
  } catch (error) {
    throw duplicateKey(error) === "email" ? emailTaken() : error;
  }
  const user = toUser(doc);
  await logUserEvent(me, user, { action: "add", changes: [] });
  return user;
}

/** What the edit form really changed */
function changesBetween(before: User, after: User) {
  const changes: UserChange[] = [];
  if (before.name !== after.name) changes.push({ field: "name", from: before.name, to: after.name });
  if (before.email !== after.email) changes.push({ field: "email", from: before.email, to: after.email });
  if (before.role !== after.role) changes.push({ field: "role", from: before.role, to: after.role });
  return changes;
}

/** True only for an empty system: accounts without an email still count, so nobody can slip in as admin */
export const needsSetup = async () => !(await (await usersCollection()).findOne({}, { projection: { _id: 1 } }));

/** The first Google account to sign in to an empty system */
export async function createFirstAdmin({ googleSub, ...person }: { name: string; email: string; googleSub: string }) {
  try {
    // the fixed id means that of two simultaneous requests only one can succeed
    await (await usersCollection()).insertOne({ ...newDoc("first-admin", { ...person, role: "admin" }), googleSub });
  } catch (error) {
    if (!duplicateKey(error)) throw error;
  }
}

/** Body is either { active } or the full form */
export async function updateUser(me: User, id: string, body: Record<string, unknown>) {
  const patch: Partial<UserDraft & { active: boolean }> =
    typeof body.active === "boolean" ? { active: body.active } : parseUser(body);
  const list = await listUsers();
  const current = list.find((u) => u.id === id);
  if (!current) throw new HttpError(404, "ไม่พบผู้ใช้งานนี้");

  const losesAdmin = patch.active === false || (patch.role !== undefined && patch.role !== "admin");
  if (losesAdmin && isLastAdmin(list, id))
    throw new HttpError(409, "ต้องมีผู้ดูแลระบบที่เข้าสู่ระบบได้อย่างน้อย 1 คน");
  const emailChanged = patch.email !== undefined && patch.email !== current.email;
  // a typing mistake here would lock the admin out
  if (emailChanged && id === me.id) throw new HttpError(409, "เปลี่ยนอีเมลของตัวเองไม่ได้ ให้ผู้ดูแลระบบคนอื่นเปลี่ยนให้");

  let doc: UserDoc | null;
  try {
    doc = await (await usersCollection()).findOneAndUpdate(
      { _id: id },
      // a different address means a different Google account, so the old link must go
      { $set: { ...patch, updatedAt: new Date() }, ...(emailChanged && { $unset: { googleSub: "" as const } }) },
      { returnDocument: "after" },
    );
  } catch (error) {
    throw duplicateKey(error) === "email" ? emailTaken() : error;
  }
  if (!doc) throw new HttpError(404, "ไม่พบผู้ใช้งานนี้");
  if (patch.active === false || emailChanged) await endAllSessions(id);
  const user = toUser(doc);
  if (patch.active === undefined) {
    const changes = changesBetween(current, user);
    if (changes.length) await logUserEvent(me, user, { action: "edit", changes });
  } else if (current.active !== user.active) {
    await logUserEvent(me, user, { action: user.active ? "resume" : "suspend", changes: [] });
  }
  return user;
}

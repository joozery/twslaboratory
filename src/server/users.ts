import "server-only";
import { randomUUID } from "node:crypto";
import { isLastAdmin, passwordProblem, ROLES, validateUser, type UserDraft } from "@/lib/users";
import { endAllSessions, toUser } from "./auth";
import { usersCollection, type UserDoc } from "./db";
import { duplicateKey, HttpError, rawText, text } from "./http";
import { hashPassword } from "./passwords";

export async function listUsers() {
  return (await (await usersCollection()).find().sort({ createdAt: 1 }).toArray()).map(toUser);
}

function parseUser(body: Record<string, unknown>): UserDraft {
  const role = ROLES.find((r) => r === body.role);
  if (!role) throw new HttpError(400, "กรุณาเลือกบทบาท");
  const draft = { name: text(body.name, 100), username: text(body.username, 30), role };
  const problem = Object.values(validateUser(draft, []))[0];
  if (problem) throw new HttpError(400, problem);
  return draft;
}

async function parsePassword(value: unknown) {
  const password = rawText(value, 200);
  const problem = passwordProblem(password);
  if (problem) throw new HttpError(400, problem);
  return hashPassword(password);
}

async function insertUser(_id: string, draft: UserDraft, passwordHash: string) {
  const now = new Date();
  const doc: UserDoc = { _id, ...draft, passwordHash, active: true, createdAt: now, updatedAt: now };
  try {
    await (await usersCollection()).insertOne(doc);
  } catch (error) {
    const key = duplicateKey(error);
    if (key === "username") throw new HttpError(409, "ชื่อผู้ใช้นี้มีแล้ว");
    if (key === "_id") throw new HttpError(409, "ตั้งค่าผู้ดูแลระบบไปแล้ว กรุณาเข้าสู่ระบบ");
    throw error;
  }
  return toUser(doc);
}

export const createUser = async (body: Record<string, unknown>) =>
  insertUser(randomUUID(), parseUser(body), await parsePassword(body.password));

export const needsSetup = async () =>
  !(await (await usersCollection()).findOne({ passwordHash: { $exists: true } }, { projection: { _id: 1 } }));

export async function createFirstAdmin(body: Record<string, unknown>) {
  if (!(await needsSetup())) throw new HttpError(409, "ตั้งค่าผู้ดูแลระบบไปแล้ว กรุณาเข้าสู่ระบบ");
  const draft = parseUser({ ...body, role: "admin" });
  // the fixed id means that of two simultaneous requests only one can succeed
  return insertUser("first-admin", draft, await parsePassword(body.password));
}

export async function setPassword(id: string, password: string) {
  const passwordHash = await parsePassword(password);
  await (await usersCollection()).updateOne({ _id: id }, { $set: { passwordHash, updatedAt: new Date() } });
}

/** Body is either { active } or the full form; an empty password keeps the current one */
export async function updateUser(id: string, body: Record<string, unknown>) {
  const patch: Partial<UserDoc> = typeof body.active === "boolean" ? { active: body.active } : parseUser(body);
  if (patch.role && body.password) patch.passwordHash = await parsePassword(body.password);

  const losesAdmin = patch.active === false || (patch.role !== undefined && patch.role !== "admin");
  if (losesAdmin && isLastAdmin(await listUsers(), id))
    throw new HttpError(409, "ต้องมีผู้ดูแลระบบที่ใช้งานได้อย่างน้อย 1 คน");
  let doc: UserDoc | null;
  try {
    doc = await (await usersCollection()).findOneAndUpdate(
      { _id: id },
      { $set: { ...patch, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
  } catch (error) {
    throw duplicateKey(error) === "username" ? new HttpError(409, "ชื่อผู้ใช้นี้มีแล้ว") : error;
  }
  if (!doc) throw new HttpError(404, "ไม่พบผู้ใช้งานนี้");
  if (patch.active === false || patch.passwordHash) await endAllSessions(id);
  return toUser(doc);
}

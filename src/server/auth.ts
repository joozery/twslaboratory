import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { can, type Permission, type User } from "@/lib/users";
import { attemptsCollection, sessionsCollection, usersCollection, type UserDoc } from "./db";
import { HttpError } from "./http";
import { verifyPassword } from "./passwords";

const COOKIE = "tws_session";
const SESSION_HOURS = 12;
const MAX_ATTEMPTS = 8;
const ATTEMPT_MINUTES = 10;

export const toUser = ({ _id, name, username, role, active }: UserDoc): User => ({ id: _id, name, username, role, active });

// only the hash is stored, so a leaked database cannot be used to sign in
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Signed-in user or null. Read fresh every request, so suspending someone or changing a role works at once. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [found] = await (await sessionsCollection())
    .aggregate<{ user: UserDoc }>([
      { $match: { _id: hashToken(token), expiresAt: { $gt: new Date() } } },
      { $lookup: { from: "users", localField: "userId", foreignField: "_id", as: "user" } },
      { $unwind: "$user" },
      { $match: { "user.active": true } },
      { $project: { user: 1 } },
    ])
    .toArray();
  return found ? toUser(found.user) : null;
});

/** For API handlers */
export async function requireUser(permission?: Permission) {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "กรุณาเข้าสู่ระบบอีกครั้ง");
  if (permission && !can(user.role, permission)) throw new HttpError(403, "บัญชีนี้ไม่มีสิทธิ์ทำรายการนี้");
  return user;
}

/** For pages. Every page needs its own check: the layout does not run again when moving between pages. */
export async function requirePage(permission?: Permission) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (permission && !can(user.role, permission)) redirect("/");
  return user;
}

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600_000);
  await (await sessionsCollection()).insertOne({ _id: hashToken(token), userId, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    // plain http is only expected on the local network during development
    secure: (await headers()).get("x-forwarded-proto") === "https",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await (await sessionsCollection()).deleteOne({ _id: hashToken(token) });
  jar.delete(COOKIE);
}

/** Signs the user out everywhere, e.g. after a password change */
export const endAllSessions = async (userId: string) => (await sessionsCollection()).deleteMany({ userId });

/** Counts the attempt before checking the password, so parallel guesses cannot slip past the limit */
async function countAttempt(username: string) {
  const attempts = await attemptsCollection();
  const now = new Date();
  const until = new Date(now.getTime() + ATTEMPT_MINUTES * 60_000);
  const expired = { $lte: [{ $ifNull: ["$expiresAt", new Date(0)] }, now] };
  const doc = await attempts.findOneAndUpdate(
    { _id: username },
    [{ $set: { count: { $cond: [expired, 1, { $add: ["$count", 1] }] }, expiresAt: { $cond: [expired, until, "$expiresAt"] } } }],
    { upsert: true, returnDocument: "after" },
  );
  if (doc && doc.count > MAX_ATTEMPTS)
    throw new HttpError(429, `ลองผิดหลายครั้งเกินไป กรุณารอ ${ATTEMPT_MINUTES} นาทีแล้วลองใหม่`);
}

export async function checkCredentials(username: string, password: string) {
  await countAttempt(username);
  const user = await (await usersCollection()).findOne({ username });
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!user || !valid) throw new HttpError(401, "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
  if (!user.active) throw new HttpError(403, "บัญชีนี้ถูกระงับ กรุณาติดต่อผู้ดูแลระบบ");
  await (await attemptsCollection()).deleteOne({ _id: username });
  return toUser(user);
}

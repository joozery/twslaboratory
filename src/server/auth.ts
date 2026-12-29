import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { can, type Permission, type User } from "@/lib/users";
import { sessionsCollection, type UserDoc } from "./db";
import { HttpError } from "./http";

const COOKIE = "tws_session";
const SESSION_HOURS = 12;

export const toUser = ({ _id, name, email, googleSub, role, active }: UserDoc): User => ({
  id: _id, name, email: email ?? "", role, active, linked: Boolean(googleSub),
});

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

/** Signs the user out everywhere, e.g. when suspended */
export const endAllSessions = async (userId: string) => (await sessionsCollection()).deleteMany({ userId });

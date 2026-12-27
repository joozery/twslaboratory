import "server-only";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";

const COST = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEY_LENGTH = 32;

const scrypt = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scryptCallback(password.normalize("NFKC"), salt, KEY_LENGTH, COST, (error, key) => (error ? reject(error) : resolve(key))),
  );

/** One-way: the password itself is never stored */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}:${(await scrypt(password, salt)).toString("base64")}`;
}

const DUMMY = `${Buffer.alloc(16).toString("base64")}:${Buffer.alloc(KEY_LENGTH).toString("base64")}`;

/** Does the same work without a stored hash, so timing does not reveal which usernames exist */
export async function verifyPassword(password: string, stored: string | undefined) {
  const [salt, key] = (stored ?? DUMMY).split(":").map((part) => Buffer.from(part, "base64"));
  const matches = timingSafeEqual(await scrypt(password, salt), key);
  return matches && stored !== undefined;
}

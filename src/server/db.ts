import "server-only";
import { MongoClient, type Db } from "mongodb";
import type { Settings } from "@/lib/settings";
import type { VisitRecord } from "@/lib/types";
import type { User } from "@/lib/users";

export type RecordDoc = Omit<VisitRecord, "id"> & {
  _id: string;
  createdAt: Date;
  updatedAt: Date;
  /** User ids: who registered this visit and who changed it last */
  createdBy: string;
  updatedBy: string;
};
export type UserDoc = Omit<User, "id"> & { _id: string; passwordHash?: string; createdAt: Date; updatedAt: Date };
export type SessionDoc = { _id: string; userId: string; expiresAt: Date };
export type AttemptsDoc = { _id: string; count: number; expiresAt: Date };
export type SettingsDoc = Settings & { _id: "app"; updatedAt: Date };

async function connect() {
  const url = process.env.MONGODB_URL;
  if (!url) throw new Error("MONGODB_URL is not set");
  const client = await new MongoClient(url, {
    serverSelectionTimeoutMS: 8000,
    maxPoolSize: 10,
    minPoolSize: 1,
    // the database is on another machine: smaller answers arrive sooner
    compressors: ["zlib"],
  }).connect();
  const db = client.db(process.env.MONGODB_DB ?? "twslaboratory");
  await Promise.all([
    // the database itself refuses a second registration of one person on one day
    db.collection("records").createIndex({ citizenId: 1, date: 1 }, { unique: true, name: "person_day" }),
    db.collection("records").createIndex({ updatedAt: 1 }),
    db.collection("users").createIndex({ username: 1 }, { unique: true, name: "username" }),
    db.collection("sessions").createIndex({ userId: 1 }),
    // MongoDB removes these by itself once they expire
    db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("loginAttempts").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
  return db;
}

// kept on globalThis so hot reloads in development reuse the same connection
const cache = globalThis as typeof globalThis & { twsDb?: Promise<Db> };

export function getDb() {
  cache.twsDb ??= connect().catch((error) => {
    cache.twsDb = undefined; // try again on the next request
    throw error;
  });
  return cache.twsDb;
}

export const recordsCollection = async () => (await getDb()).collection<RecordDoc>("records");
export const usersCollection = async () => (await getDb()).collection<UserDoc>("users");
export const sessionsCollection = async () => (await getDb()).collection<SessionDoc>("sessions");
export const attemptsCollection = async () => (await getDb()).collection<AttemptsDoc>("loginAttempts");
export const settingsCollection = async () => (await getDb()).collection<SettingsDoc>("settings");

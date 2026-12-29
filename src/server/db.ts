import "server-only";
import { MongoClient, type Db } from "mongodb";
import type { AddedStation } from "@/lib/stations";
import type { Settings } from "@/lib/settings";
import type { Test } from "@/lib/tests";
import type { VisitRecord } from "@/lib/types";
import type { UserEvent } from "@/lib/user-events";
import type { User } from "@/lib/users";

type Added = "code" | "hn" | "phone" | "note" | "stations";
/** Older documents lack the fields that were added later */
export type RecordDoc = Omit<VisitRecord, "id" | Added> & Partial<Pick<VisitRecord, Added>> & {
  _id: string;
  createdAt: Date;
  updatedAt: Date;
  /** User ids: who registered this visit and who changed it last */
  createdBy: string;
  updatedBy: string;
};
export type UserDoc = Omit<User, "id" | "email" | "linked"> & {
  _id: string;
  /** Not used any more, but older databases have a unique index on it */
  username: string;
  /** Lower case. Absent, never empty, so the unique index ignores people without one. */
  email?: string;
  /** Google's permanent account id, stored at the first Google sign-in */
  googleSub?: string;
  createdAt: Date;
  updatedAt: Date;
};
export type TestDoc = Omit<Test, "id"> & { _id: string; createdAt: Date; createdBy: string };
export type StationDoc = Omit<AddedStation, "id"> & { _id: string; createdAt: Date; createdBy: string };
export type SessionDoc = { _id: string; userId: string; expiresAt: Date };
export type UserEventDoc = Omit<UserEvent, "id" | "at"> & { _id: string; at: Date };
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
    db.collection("records").createIndex(
      { code: 1, date: 1 },
      { unique: true, name: "code_day", partialFilterExpression: { code: { $type: "string" } } },
    ),
    db.collection("records").createIndex({ updatedAt: 1 }),
    db.collection("users").createIndex({ email: 1 }, { unique: true, sparse: true, name: "email" }),
    db.collection("userEvents").createIndex({ at: -1 }),
    db.collection("sessions").createIndex({ userId: 1 }),
    // MongoDB removes sessions by itself once they expire
    db.collection("sessions").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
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
export const testsCollection = async () => (await getDb()).collection<TestDoc>("tests");
export const stationsCollection = async () => (await getDb()).collection<StationDoc>("stations");
export const usersCollection = async () => (await getDb()).collection<UserDoc>("users");
export const userEventsCollection = async () => (await getDb()).collection<UserEventDoc>("userEvents");
export const sessionsCollection = async () => (await getDb()).collection<SessionDoc>("sessions");
export const settingsCollection = async () => (await getDb()).collection<SettingsDoc>("settings");

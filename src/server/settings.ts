import "server-only";
import { parseSettings } from "@/lib/settings";
import { settingsCollection } from "./db";

export async function getSettings() {
  return parseSettings(await (await settingsCollection()).findOne({ _id: "app" }));
}

export async function saveSettings(body: Record<string, unknown>) {
  const settings = parseSettings(body);
  await (await settingsCollection()).updateOne(
    { _id: "app" },
    { $set: { ...settings, updatedAt: new Date() } },
    { upsert: true },
  );
  return settings;
}

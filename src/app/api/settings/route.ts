import { requireUser } from "@/server/auth";
import { readBody, respond } from "@/server/http";
import { saveSettings } from "@/server/settings";

export function PUT(request: Request) {
  return respond(async () => {
    await requireUser("admin");
    return saveSettings(await readBody(request));
  });
}

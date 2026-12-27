import { requireUser } from "@/server/auth";
import { readBody, respond } from "@/server/http";
import { updateUser } from "@/server/users";

export function PATCH(request: Request, { params }: RouteContext<"/api/users/[id]">) {
  return respond(async () => {
    await requireUser("admin");
    return updateUser((await params).id, await readBody(request));
  });
}

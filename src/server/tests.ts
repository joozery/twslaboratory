import "server-only";
import { SPECIMENS, testProblem, TESTS, type Specimen, type Test } from "@/lib/tests";
import type { User } from "@/lib/users";
import { testsCollection } from "./db";
import { duplicateKey, HttpError, text } from "./http";

/** Built-in tests plus the ones staff have added */
export async function listTests(): Promise<Test[]> {
  const added = await (await testsCollection()).find().sort({ createdAt: 1 }).toArray();
  return [...TESTS, ...added.map(({ _id, code, label, category, specimen }) => ({ id: _id, code, label, category, specimen }))];
}

export async function createTest(user: User, body: Record<string, unknown>): Promise<Test> {
  const specimen = text(body.specimen, 10) as Specimen;
  if (!Object.hasOwn(SPECIMENS, specimen)) throw new HttpError(400, "กรุณาเลือกสิ่งส่งตรวจ");
  const draft = { code: text(body.code, 20).toUpperCase(), label: text(body.label, 80), specimen };
  const problem = testProblem(draft, await listTests());
  if (problem) throw new HttpError(400, problem);
  const test = { ...draft, category: specimen === "none" ? "general" : "lab" } as const;
  // the id comes from the code, so two computers cannot add the same one twice
  const id = `added-${draft.code.toLowerCase()}`;
  try {
    await (await testsCollection()).insertOne({ _id: id, ...test, createdAt: new Date(), createdBy: user.id });
  } catch (error) {
    throw duplicateKey(error) ? new HttpError(409, `มีรหัส ${draft.code} ในระบบแล้ว`) : error;
  }
  return { id, ...test };
}

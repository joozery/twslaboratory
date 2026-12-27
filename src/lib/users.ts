export type Role = "admin" | "registrar" | "viewer";

export type User = { id: string; name: string; username: string; role: Role; active: boolean };
export type UserDraft = Omit<User, "id" | "active">;

export const ROLES: Role[] = ["admin", "registrar", "viewer"];
export const ROLE_LABEL: Record<Role, string> = {
  admin: "ผู้ดูแลระบบ",
  registrar: "เจ้าหน้าที่ลงทะเบียน",
  viewer: "ผู้ดูรายงาน",
};

export type Permission = "reports" | "register" | "patients" | "export" | "admin";

/** Checked on the server for every page and request; the screens use it only to hide what is not allowed */
export const PERMISSIONS: { id: Permission; label: string; roles: Role[] }[] = [
  { id: "reports", label: "ดูหน้าหลักและรายงาน", roles: ["admin", "registrar", "viewer"] },
  { id: "register", label: "ลงทะเบียนและพิมพ์ใบติดตัว", roles: ["admin", "registrar"] },
  { id: "patients", label: "ดูและแก้ไขข้อมูลผู้รับบริการ", roles: ["admin", "registrar"] },
  { id: "export", label: "ส่งออก Excel", roles: ["admin", "viewer"] },
  { id: "admin", label: "จัดการผู้ใช้งานและตั้งค่า", roles: ["admin"] },
];

export const can = (role: Role, permission: Permission) =>
  PERMISSIONS.some((p) => p.id === permission && p.roles.includes(role));

export const passwordProblem = (password: string) =>
  password.length < 8 ? "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร" : undefined;

/** The system must always keep one admin who can get in */
export const isLastAdmin = (users: User[], id: string) => {
  const admins = users.filter((u) => u.role === "admin" && u.active);
  return admins.length === 1 && admins[0].id === id;
};

export function validateUser(draft: UserDraft, others: User[]) {
  const e: Partial<Record<keyof UserDraft, string>> = {};
  if (!draft.name.trim()) e.name = "กรุณากรอกชื่อ - นามสกุล";
  if (!/^[a-z0-9._-]{3,30}$/.test(draft.username))
    e.username = "ใช้ตัวอักษรอังกฤษ ตัวเลข จุด หรือขีด อย่างน้อย 3 ตัว";
  else if (others.some((u) => u.username === draft.username)) e.username = "ชื่อผู้ใช้นี้มีแล้ว";
  return e;
}

export type Role = "admin" | "registrar" | "viewer";

export type User = {
  id: string;
  name: string;
  /** The Google account this person signs in with. Empty only for accounts from before Google sign-in. */
  email: string;
  role: Role;
  active: boolean;
  /** Has signed in with Google at least once, so this account is known to work */
  linked: boolean;
};
export type UserDraft = Pick<User, "name" | "email" | "role">;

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

/** The system must always keep one admin who can really get in, not merely one with an address typed in */
export const isLastAdmin = (users: User[], id: string) => {
  const admins = users.filter((u) => u.role === "admin" && u.active && u.linked);
  return admins.length === 1 && admins[0].id === id;
};

export function validateUser(draft: UserDraft, others: User[]) {
  const e: Partial<Record<keyof UserDraft, string>> = {};
  if (!draft.name.trim()) e.name = "กรุณากรอกชื่อ - นามสกุล";
  if (!draft.email) e.email = "กรุณากรอกอีเมล Google";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) e.email = "กรุณาตรวจสอบอีเมล";
  else if (others.some((u) => u.email === draft.email)) e.email = "อีเมลนี้มีผู้ใช้งานอื่นใช้แล้ว";
  return e;
}

export const GOOGLE_PROBLEMS = {
  off: "ยังไม่ได้ตั้งค่าการเข้าสู่ระบบด้วย Google",
  cancelled: "ยกเลิกการเข้าสู่ระบบด้วย Google แล้ว",
  expired: "การเข้าสู่ระบบหมดเวลา กรุณาลองใหม่อีกครั้ง",
  failed: "เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
  unknown: "อีเมล Google นี้ยังไม่ได้รับอนุญาต กรุณาแจ้งผู้ดูแลระบบให้เพิ่มอีเมลนี้",
  suspended: "บัญชีนี้ถูกระงับ กรุณาติดต่อผู้ดูแลระบบ",
  changed: "อีเมลนี้เคยผูกกับบัญชี Google อื่น กรุณาติดต่อผู้ดูแลระบบ",
} as const;

export type GoogleProblem = keyof typeof GOOGLE_PROBLEMS;

export const googleProblem = (code: unknown) =>
  typeof code === "string" && Object.hasOwn(GOOGLE_PROBLEMS, code) ? GOOGLE_PROBLEMS[code as GoogleProblem] : undefined;

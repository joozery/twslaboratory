import type { Role } from "./users";

export type UserChange =
  | { field: "name" | "email"; from: string; to: string }
  | { field: "role"; from: Role; to: Role };

type Who = { id: string; name: string; email: string };

/** One change to who may use the system. Names are kept as they were at that moment. */
export type UserEvent = {
  id: string;
  /** ISO time */
  at: string;
  action: "add" | "edit" | "suspend" | "resume";
  by: Who;
  target: Who & { role: Role };
  changes: UserChange[];
  ip: string;
  /** What the browser says about itself */
  userAgent: string;
};

const SYSTEMS: [RegExp, string][] = [
  [/iPhone/, "iPhone"],
  [/iPad/, "iPad"],
  [/Android/, "Android"],
  [/Windows/, "Windows"],
  [/CrOS/, "Chromebook"],
  [/Macintosh/, "Mac"],
  [/Linux/, "Linux"],
];
// Edge, Opera and others also call themselves Chrome, and Chrome calls itself Safari, so the order matters
const BROWSERS: [RegExp, string][] = [
  [/(?:Edg|EdgA|EdgiOS)\/(\d+)/, "Edge"],
  [/OPR\/(\d+)/, "Opera"],
  [/SamsungBrowser\/(\d+)/, "Samsung Internet"],
  [/(?:Firefox|FxiOS)\/(\d+)/, "Firefox"],
  [/(?:Chrome|CriOS)\/(\d+)/, "Chrome"],
  [/Version\/(\d+).*Safari/, "Safari"],
];

/** "Windows · Chrome 140". Browsers never reveal the name of the computer. */
export function deviceOf(userAgent: string) {
  const system = SYSTEMS.find(([pattern]) => pattern.test(userAgent))?.[1];
  let browser: string | undefined;
  for (const [pattern, name] of BROWSERS) {
    const version = pattern.exec(userAgent)?.[1];
    if (version) {
      browser = `${name} ${version}`;
      break;
    }
  }
  return [system, browser].filter(Boolean).join(" · ") || "ไม่ทราบเครื่อง";
}

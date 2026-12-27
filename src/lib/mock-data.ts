import "server-only";
import { addDays, citizenIdCheckDigit } from "./format";
import { TESTS } from "./tests";
import type { VisitRecord } from "./types";
import type { User } from "./users";

// Sample data until the database is connected. Replace getInitialRecords() with a real query.
const MALE = ["ภัทรพล", "กิตติพงศ์", "ธนกร", "ณัฐวุฒิ", "สมชาย", "วีรภัทร", "อนุชา", "ปิยะ"];
const FEMALE = ["ธัญชนก", "สุภาวดี", "กนกวรรณ", "พิมพ์ชนก", "อรทัย", "ศิริพร", "ณัฐธิดา", "จิราพร"];
const LAST = ["วัฒนากุล", "ศรีมงคล", "ใจดี", "บุญส่ง", "แก้วมณี", "ทองสุข", "รุ่งเรือง", "พงษ์ไพร", "สายทอง", "อินทร์แก้ว"];
const COMPANIES = [
  "บริษัท ไทยอินดัสตรี จำกัด", "บริษัท เอสวี อินดัสตรี จำกัด", "บริษัท ไทยเมค จำกัด",
  "บริษัท สยามพาร์ท จำกัด", "บริษัท กรีนฟู้ดส์ จำกัด", "บริษัท นอร์ทโลจิสติกส์ จำกัด",
];
const DEPARTMENTS = ["ฝ่ายผลิต / พนักงาน", "คลังสินค้า / พนักงาน", "ฝ่ายบุคคล / เจ้าหน้าที่", "ซ่อมบำรุง / ช่างเทคนิค", "บัญชี / เจ้าหน้าที่"];

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Person = Omit<VisitRecord, "id" | "date" | "time" | "tests">;

/** Newest first */
export function getInitialRecords(today: string): VisitRecord[] {
  const rnd = random(20261227);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(rnd() * list.length)];

  const person = (): Person => {
    const sex = rnd() < 0.55 ? "male" : "female";
    const title = sex === "male" ? "นาย" : rnd() < 0.5 ? "น.ส." : "นาง";
    // Real Thai IDs never start with 0, so these can't belong to anyone
    const first12 = "0" + Array.from({ length: 11 }, () => Math.floor(rnd() * 10)).join("");
    return {
      name: `${title}${pick(sex === "male" ? MALE : FEMALE)} ${pick(LAST)}`,
      citizenId: first12 + citizenIdCheckDigit(first12),
      age: 20 + Math.floor(rnd() * 38),
      sex,
      company: pick(COMPANIES),
      department: pick(DEPARTMENTS),
    };
  };

  const people: Person[] = [];
  const records: VisitRecord[] = [];
  for (let back = 60; back >= 0; back--) {
    const date = addDays(today, -back);
    const count = back === 0 ? 7 : 1 + Math.floor(rnd() * 5);
    for (let i = 0; i < count; i++) {
      const returning = people.length > 20 && rnd() < 0.08;
      const p = returning ? pick(people) : person();
      if (!returning) people.push(p);
      const minutes = 8 * 60 + i * 9 + Math.floor(rnd() * 6);
      const tests = TESTS.filter((_, n) => rnd() < (n < 9 ? 0.7 : 0.35)).map((t) => t.id);
      records.push({
        ...p,
        id: `TWS-${date.replaceAll("-", "")}-${String(i + 1).padStart(4, "0")}`,
        date,
        time: `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`,
        tests: tests.length ? tests : ["cbc"],
      });
    }
  }
  return records.reverse();
}

export function getInitialUsers(): User[] {
  return [
    { id: "u1", name: "วิภา ศรีมงคล", username: "wipa.s", role: "admin", active: true },
    { id: "u2", name: "สมชาย ใจดี", username: "somchai.j", role: "registrar", active: true },
    { id: "u3", name: "กนกวรรณ บุญส่ง", username: "kanokwan.b", role: "registrar", active: true },
    { id: "u4", name: "ธนกร ทองสุข", username: "thanakorn.t", role: "viewer", active: true },
    { id: "u5", name: "อรทัย แก้วมณี", username: "orathai.k", role: "registrar", active: false },
  ];
}

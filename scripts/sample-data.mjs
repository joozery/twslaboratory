// Sample patients for demos. Every document is marked sample: true.
//   npm run sample:add     adds about 180 made-up visits over the last 60 days
//   npm run sample:today   adds 10 people for today, each at a different stage
//   npm run sample:clear   removes them again and touches nothing else
import { MongoClient } from "mongodb";

const MALE = ["ภัทรพล", "กิตติพงศ์", "ธนกร", "ณัฐวุฒิ", "สมชาย", "วีรภัทร", "อนุชา", "ปิยะ"];
const FEMALE = ["ธัญชนก", "สุภาวดี", "กนกวรรณ", "พิมพ์ชนก", "อรทัย", "ศิริพร", "ณัฐธิดา", "จิราพร"];
const LAST = ["วัฒนากุล", "ศรีมงคล", "ใจดี", "บุญส่ง", "แก้วมณี", "ทองสุข", "รุ่งเรือง", "พงษ์ไพร", "สายทอง", "อินทร์แก้ว"];
const COMPANIES = [
  "บริษัท ไทยอินดัสตรี จำกัด", "บริษัท เอสวี อินดัสตรี จำกัด", "บริษัท ไทยเมค จำกัด",
  "บริษัท สยามพาร์ท จำกัด", "บริษัท กรีนฟู้ดส์ จำกัด", "บริษัท นอร์ทโลจิสติกส์ จำกัด",
];
const DEPARTMENTS = ["ฝ่ายผลิต / พนักงาน", "คลังสินค้า / พนักงาน", "ฝ่ายบุคคล / เจ้าหน้าที่", "ซ่อมบำรุง / ช่างเทคนิค", "บัญชี / เจ้าหน้าที่"];
// same ids and order as src/lib/tests.ts
const TESTS = ["cbc", "fbs", "hba1c", "bun-cr", "lipid", "liver", "ua", "drug", "xray", "physical", "vision", "hearing", "lung", "ekg"];
const DAYS = 60;

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const pad = (n, size) => String(n).padStart(size, "0");

function person() {
  const sex = Math.random() < 0.55 ? "male" : "female";
  const title = sex === "male" ? "นาย" : pick(["น.ส.", "นาง"]);
  // real Thai IDs never start with 0, so these cannot belong to anyone
  const first12 = "0" + Array.from({ length: 11 }, () => Math.floor(Math.random() * 10)).join("");
  const sum = [...first12].reduce((n, digit, i) => n + Number(digit) * (13 - i), 0);
  return {
    name: `${title}${pick(sex === "male" ? MALE : FEMALE)} ${pick(LAST)}`,
    citizenId: first12 + ((11 - (sum % 11)) % 10),
    age: 20 + Math.floor(Math.random() * 38),
    sex,
    company: pick(COMPANIES),
    department: pick(DEPARTMENTS),
  };
}

async function add(records) {
  if (await records.findOne({ sample: true })) return console.log("มีข้อมูลตัวอย่างอยู่แล้ว ไม่ได้เพิ่มซ้ำ");
  const now = new Date();
  const people = [];
  const docs = [];
  for (let back = DAYS; back >= 0; back--) {
    const date = new Date(now.getTime() - back * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
    const prefix = `TWS-${date.replaceAll("-", "")}-`;
    // continue after any real registration of that day
    const last = await records.findOne({ _id: { $gte: prefix, $lt: `${prefix}~` } }, { sort: { _id: -1 } });
    const first = last ? Number(last._id.slice(prefix.length)) + 1 : 1;
    const seen = new Set();
    const count = back === 0 ? 7 : 1 + Math.floor(Math.random() * 5);
    for (let i = 0; i < count; i++) {
      let who = people.length > 20 && Math.random() < 0.08 ? pick(people) : person();
      if (seen.has(who.citizenId)) who = person(); // one visit per person per day
      seen.add(who.citizenId);
      people.push(who);
      const minutes = 8 * 60 + i * 9 + Math.floor(Math.random() * 6);
      const tests = TESTS.filter((_, n) => Math.random() < (n < 9 ? 0.7 : 0.35));
      docs.push({
        _id: prefix + pad(first + i, 4),
        date,
        time: `${pad(Math.floor(minutes / 60), 2)}:${pad(minutes % 60, 2)}`,
        ...who,
        tests: tests.length ? tests : ["cbc"],
        createdAt: now,
        updatedAt: now,
        createdBy: "sample",
        updatedBy: "sample",
        sample: true,
      });
    }
  }
  const { insertedCount } = await records.insertMany(docs);
  console.log(`เพิ่มข้อมูลตัวอย่าง ${insertedCount} รายการ`);
}

const STATIONS = ["registration", "vitals", "lab", "xray", "doctor"];
// one letter per station: waiting, active, done, skipped
const STAGES = ["ddddd", "ddddd", "dddsd", "dddda", "dddaw", "ddaww", "dawww", "dwwww", "wwwww", "wwwww"];
const STATUS = { w: "waiting", a: "active", d: "done", s: "skipped" };

async function today(records) {
  const now = new Date();
  const date = now.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  if (await records.findOne({ sample: true, date })) return console.log("วันนี้มีข้อมูลตัวอย่างอยู่แล้ว ไม่ได้เพิ่มซ้ำ");
  const prefix = `TWS-${date.replaceAll("-", "")}-`;
  const last = await records.findOne({ _id: { $gte: prefix, $lt: `${prefix}~` } }, { sort: { _id: -1 } });
  const first = last ? Number(last._id.slice(prefix.length)) + 1 : 1;
  const docs = STAGES.map((stage, i) => {
    const time = `08:${pad(i * 6, 2)}`;
    const start = Date.parse(`${date}T${time}:00+07:00`);
    const marks = STATIONS.map((id, n) => [
      id,
      { status: STATUS[stage[n]], by: "ข้อมูลตัวอย่าง", at: new Date(start + n * 7 * 60_000).toISOString() },
    ]).filter(([id, m]) => id === "registration" || m.status !== "waiting");
    return {
      _id: prefix + pad(first + i, 4),
      date,
      time: stage[0] === "w" ? "00:00" : time,
      ...person(),
      hn: `EMP-${pad(i + 1, 3)}`,
      phone: "",
      note: i === 4 ? "งดน้ำและอาหารครบ 8 ชม." : "",
      tests: ["cbc", "fbs", "ua", "xray", "physical", ...(i % 3 ? [] : ["hearing", "lung"])],
      stations: Object.fromEntries(marks),
      createdAt: now,
      updatedAt: now,
      createdBy: "sample",
      updatedBy: "sample",
      sample: true,
    };
  });
  const { insertedCount } = await records.insertMany(docs);
  console.log(`เพิ่มข้อมูลตัวอย่างของวันที่ ${date} จำนวน ${insertedCount} คน`);
}

async function clear(records) {
  const { deletedCount } = await records.deleteMany({ sample: true });
  console.log(`ลบข้อมูลตัวอย่าง ${deletedCount} รายการ`);
}

const action = { add, today, clear }[process.argv[2]];
if (!action || !process.env.MONGODB_URL) {
  console.error("ใช้: npm run sample:add, npm run sample:today หรือ npm run sample:clear (ต้องมี MONGODB_URL ใน .env.local)");
  process.exit(1);
}
const client = await new MongoClient(process.env.MONGODB_URL, { serverSelectionTimeoutMS: 8000 }).connect();
try {
  await action(client.db(process.env.MONGODB_DB ?? "twslaboratory").collection("records"));
} finally {
  await client.close();
}

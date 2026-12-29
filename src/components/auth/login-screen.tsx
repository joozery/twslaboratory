import Image from "next/image";
import { InstallButton } from "@/components/ui/install-button";
import type { Posting, Station } from "@/lib/stations";
import { GoogleSignIn } from "./google-sign-in";
import styles from "./auth.module.css";

type Props = {
  /** There are no accounts yet: the first Google account to sign in becomes the admin */
  setup: boolean;
  /** Google sign-in is configured on the server */
  google: boolean;
  problem?: string;
  posting: Posting;
  stations: Station[];
};

export function LoginScreen({ setup, google, problem, posting, stations }: Props) {
  return (
    <div className={styles.screen}>
      <header className={styles.outer}>
        <b>TWS LABORATORY</b>
        <span>หน่วยแพทย์เคลื่อนที่และห้องปฏิบัติการทางการแพทย์</span>
        <InstallButton className={styles.install} />
      </header>
      <main className={styles.card}>
        <div className={styles.picture}>
          <span className={styles.logo}>
            <Image src="/images/logo-clear.webp" alt="TWS Laboratory" width={84} height={58} unoptimized priority />
          </span>
          <div>
            <p className={styles.slogan}>ระบบลงทะเบียนบาร์โค้ดและติดตามจุดตรวจ</p>
            <p>ลงทะเบียนหน้างาน พิมพ์สติ๊กเกอร์ Code 128 และดูรายงานได้ในระบบเดียว</p>
            <ol aria-label="จุดตรวจในระบบ">
              {stations.map((s) => (
                <li key={s.id}>{s.label}</li>
              ))}
            </ol>
          </div>
        </div>
        <div className={styles.side}>
          <div className={styles.box}>
            <small>พอร์ทัลเจ้าหน้าที่</small>
            <h1>{setup ? "ตั้งค่าผู้ดูแลระบบ" : "เข้าสู่ระบบปฏิบัติงาน"}</h1>
            <p className={styles.intro}>
              {setup
                ? "ใช้งานครั้งแรก บัญชี Google แรกที่เข้าสู่ระบบจะเป็นผู้ดูแลระบบ"
                : "เลือกจุดตรวจที่ประจำการ แล้วยืนยันตัวตนด้วยบัญชี Google ของเจ้าหน้าที่"}
            </p>
            <GoogleSignIn ready={google} problem={problem} initialPosting={posting} stations={stations} />
            {!setup && <p className={styles.help}>ใช้ได้เฉพาะอีเมลที่ผู้ดูแลระบบเพิ่มไว้</p>}
          </div>
        </div>
      </main>
      <footer className={styles.outer}>
        <span>TWS LABORATORY Medical Checkup & Barcode System</span>
      </footer>
    </div>
  );
}

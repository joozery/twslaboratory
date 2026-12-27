import Image from "next/image";
import { LoginForm } from "./login-form";
import { SetupForm } from "./setup-form";
import styles from "./auth.module.css";

/** setup: nobody can sign in yet, so the first visitor creates the admin account */
export function LoginScreen({ setup }: { setup: boolean }) {
  return (
    <main className={styles.screen}>
      <div className={styles.picture} aria-hidden>
        <p>ระบบลงทะเบียนและนับยอดตรวจสุขภาพ</p>
      </div>
      <div className={styles.side}>
        <div className={styles.box}>
          <Image src="/images/logo-clear.webp" alt="TWS Laboratory" width={168} height={115} unoptimized priority />
          <h1>{setup ? "สร้างบัญชีผู้ดูแลระบบ" : "เข้าสู่ระบบ"}</h1>
          {setup && <p className={styles.intro}>ใช้งานครั้งแรก บัญชีนี้จะเพิ่มเจ้าหน้าที่คนอื่นและตั้งค่าระบบได้</p>}
          {setup ? <SetupForm /> : <LoginForm />}
        </div>
      </div>
    </main>
  );
}

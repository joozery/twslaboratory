import { Activity } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { SectionHead } from "@/components/ui/section-head";
import { RiskLink } from "./risk-link";
import styles from "./stations.module.css";

const RISKS = [
  "การได้ยิน (Audiometry)",
  "สายตาอาชีวอนามัย (Vision)",
  "สมรรถภาพปอด (Spirometry)",
  "กล้ามเนื้อและกระดูก (Muscle)",
  "คลื่นไฟฟ้าหัวใจ (EKG)",
];

/** Layout only: there is nowhere to read results from yet */
export function RiskPanel() {
  return (
    <Panel>
      <SectionHead
        icon={Activity}
        title="ผลตรวจปัจจัยเสี่ยง 5 หมวด"
        note="ผลตรวจอยู่ในแอป TWS LABORATORY ปัจจัยเสี่ยง ระบบนี้ยังดึงผลมาแสดงไม่ได้"
      >
        <span className={styles.status}>ยังไม่เชื่อมต่อผล</span>
        <RiskLink />
      </SectionHead>
      <ul className={styles.risks}>
        {RISKS.map((label) => (
          <li key={label}>
            <h3>{label}</h3>
            <span className={styles.status}>รอเชื่อมต่อ</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

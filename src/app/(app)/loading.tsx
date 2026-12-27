import styles from "./loading.module.css";

/** Shown the instant a tab is tapped, so navigation never feels stuck */
export default function Loading() {
  return (
    <div className={styles.skeleton} role="status" aria-label="กำลังโหลด">
      <i />
      <i />
      <i />
    </div>
  );
}

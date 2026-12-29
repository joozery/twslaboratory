import type { LucideIcon } from "lucide-react";
import styles from "./ui.module.css";

type Props = { title: string; note?: string; icon?: LucideIcon; children?: React.ReactNode };

/** Heading inside a panel: title, one line of explanation, and controls on the right */
export function SectionHead({ title, note, icon: Icon, children }: Props) {
  return (
    <div className={styles.sectionHead}>
      <div>
        <h2>
          {Icon && <Icon size={17} aria-hidden />}
          {title}
        </h2>
        {note && <p>{note}</p>}
      </div>
      {children}
    </div>
  );
}

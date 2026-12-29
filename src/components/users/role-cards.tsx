import { Check, Minus } from "lucide-react";
import * as m from "motion/react-m";
import { rise } from "@/components/motion/variants";
import { PERMISSIONS, ROLE_LABEL, ROLES } from "@/lib/users";
import styles from "./users.module.css";

/** What each role may do, side by side */
export function RoleCards() {
  return (
    <section aria-labelledby="roles-title">
      <h2 id="roles-title" className={styles.rolesTitle}>
        สิทธิ์ของแต่ละบทบาท
      </h2>
      <div className={styles.roles}>
        {ROLES.map((role) => (
          <m.div key={role} variants={rise} className={styles.roleCard}>
            <h3>{ROLE_LABEL[role]}</h3>
            <ul>
              {PERMISSIONS.map(({ id, label, roles }) => {
                const allowed = roles.includes(role);
                const Icon = allowed ? Check : Minus;
                return (
                  <li key={id} data-allowed={allowed || undefined}>
                    <Icon size={16} strokeWidth={2.4} role="img" aria-label={allowed ? "ได้" : "ไม่ได้"} /> {label}
                  </li>
                );
              })}
            </ul>
          </m.div>
        ))}
      </div>
    </section>
  );
}

import { Check, Minus, ShieldCheck } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { PERMISSIONS, ROLE_LABEL, ROLES } from "@/lib/users";
import styles from "./users.module.css";

export function RolePermissions() {
  return (
    <Panel title="สิทธิ์ของแต่ละบทบาท" icon={ShieldCheck}>
      <table className={styles.permissions}>
        <thead>
          <tr>
            <th scope="col">สิทธิ์</th>
            {ROLES.map((r) => (
              <th key={r} scope="col">
                {ROLE_LABEL[r]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PERMISSIONS.map(({ label, roles }) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {ROLES.map((r) => (
                <td key={r}>
                  {roles.includes(r) ? (
                    <Check size={18} strokeWidth={2.6} role="img" aria-label="ได้" />
                  ) : (
                    <Minus size={16} role="img" aria-label="ไม่ได้" />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}

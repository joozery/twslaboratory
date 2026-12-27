import { Switch } from "@radix-ui/themes";
import styles from "./settings.module.css";

type Props = { label: string; hint: string; checked: boolean; onChange: (on: boolean) => void };

export function SettingSwitch({ label, hint, checked, onChange }: Props) {
  return (
    <label className={styles.switch}>
      <span>
        {label}
        <small>{hint}</small>
      </span>
      <Switch size="3" checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

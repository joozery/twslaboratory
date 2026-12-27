import styles from "./ui.module.css";

type Props = {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
};

/** Label + control + error. The control should set aria-describedby={`${htmlFor}-error`} when invalid. */
export function Field({ label, htmlFor, required, error, className, children }: Props) {
  return (
    <div className={className ? `${styles.field} ${className}` : styles.field}>
      <label htmlFor={htmlFor}>
        {label}
        {required && <span className={styles.required}> *</span>}
      </label>
      {children}
      {error && (
        <p className={styles.error} id={htmlFor && `${htmlFor}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

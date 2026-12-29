import styles from "./action-button.module.css";

type Look = { tone?: "primary" | "green" | "sky" | "outline"; small?: boolean };

const look = ({ tone, small }: Look, className?: string) => ({
  className: className ? `${styles.button} ${className}` : styles.button,
  "data-tone": tone,
  "data-small": small || undefined,
});

export function ActionButton({ tone, small, className, type = "button", ...rest }: React.ComponentProps<"button"> & Look) {
  return <button type={type} {...rest} {...look({ tone, small }, className)} />;
}

/** A link to another site that looks like a button */
export function ActionLink({ tone, small, className, ...rest }: React.ComponentProps<"a"> & Look) {
  return <a target="_blank" rel="noreferrer" {...rest} {...look({ tone, small }, className)} />;
}

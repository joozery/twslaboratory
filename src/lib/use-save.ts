import { useState } from "react";

/** Runs a save, tracking whether it is in progress and what went wrong */
export function useSave() {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const save = async (run: () => Promise<void>) => {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await run();
    } catch (e) {
      setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };
  return { saving, error, save, clearError: () => setError("") };
}

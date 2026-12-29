"use client";

import { ExternalLink } from "lucide-react";
import { ActionButton, ActionLink } from "@/components/ui/action-button";
import { useSettings } from "@/store/clinic-store";

/** Opens the separate risk-factor app. No patient data goes along: how that app takes it is not known yet. */
export function RiskLink({ small }: { small?: boolean }) {
  const { riskUrl } = useSettings();
  const inner = (
    <>
      <ExternalLink size={small ? 12 : 14} aria-hidden /> ส่งไปตรวจปัจจัยเสี่ยง
    </>
  );
  if (riskUrl)
    return (
      <ActionLink tone="sky" small={small} href={riskUrl}>
        {inner}
      </ActionLink>
    );
  return (
    <ActionButton tone="sky" small={small} disabled title="ยังไม่ได้ใส่ลิงก์แอปปัจจัยเสี่ยง ผู้ดูแลใส่ได้ที่หน้าตั้งค่าระบบ">
      {inner}
    </ActionButton>
  );
}

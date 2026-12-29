export type StickerOptions = { qr: boolean; name: boolean; company: boolean };

export type Settings = {
  orgName: string;
  branch: string;
  phone: string;
  /** Filled in for new people on every computer */
  company: string;
  /** Address of the separate risk-factor app; empty = not known yet */
  riskUrl: string;
  /** After saving, stay on the form and keep the company and tests */
  continuous: boolean;
  sticker: StickerOptions;
};

export const DEFAULT_SETTINGS: Settings = {
  orgName: "TWS Laboratory",
  branch: "สำนักงานใหญ่",
  phone: "",
  company: "",
  riskUrl: "",
  continuous: false,
  sticker: { qr: true, name: true, company: true },
};

export const MAX_LENGTH = { orgName: 60, branch: 40, phone: 30, company: 200, riskUrl: 300 };

/** Only web addresses: anything else, such as javascript:, must never become a link */
export const isWebAddress = (value: string) => /^https?:\/\/[^\s]+$/i.test(value) && URL.canParse(value);

/** Checks every value and fills in whatever is missing or invalid */
export function parseSettings(raw: unknown): Settings {
  if (!raw || typeof raw !== "object") return DEFAULT_SETTINGS;
  const v = raw as Partial<Settings>;
  const d = DEFAULT_SETTINGS;
  const text = (value: unknown, max: number, fallback: string) =>
    typeof value === "string" ? value.trim().slice(0, max) : fallback;
  const flag = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);
  return {
    orgName: text(v.orgName, MAX_LENGTH.orgName, d.orgName) || d.orgName,
    branch: text(v.branch, MAX_LENGTH.branch, d.branch) || d.branch,
    phone: text(v.phone, MAX_LENGTH.phone, d.phone),
    company: text(v.company, MAX_LENGTH.company, d.company),
    riskUrl: typeof v.riskUrl === "string" && v.riskUrl.length <= MAX_LENGTH.riskUrl && isWebAddress(v.riskUrl.trim()) ? v.riskUrl.trim() : "",
    continuous: flag(v.continuous, d.continuous),
    sticker: {
      qr: flag(v.sticker?.qr, d.sticker.qr),
      name: flag(v.sticker?.name, d.sticker.name),
      company: flag(v.sticker?.company, d.sticker.company),
    },
  };
}

import {
  Building2, ChartColumn, ClipboardList, House, Settings, UserCog, UserRound, UserRoundPlus, Users, type LucideIcon,
} from "lucide-react";
import { can, type Permission, type Role } from "@/lib/users";

export const SIDEBAR_COOKIE = "tws_sidebar_collapsed";

/** short: used where space is tight, i.e. the tab bar and the phone header */
export type NavItem = {
  label: string;
  short?: string;
  icon: LucideIcon;
  href: string;
  description: string;
  /** Pages where the work date in the header changes nothing */
  noDate?: boolean;
  /** Shown only to roles with this permission */
  needs?: Permission;
};

export const NAV_GROUPS: { label: string; items: NavItem[]; bottom?: boolean }[] = [
  {
    label: "งานประจำวัน",
    items: [
      { label: "หน้าหลัก", icon: House, href: "/", description: "ภาพรวมผู้รับบริการและรายการตรวจ" },
      {
        label: "ลงทะเบียนผู้รับบริการ",
        short: "ลงทะเบียน",
        icon: UserRoundPlus,
        href: "/register",
        needs: "register",
        description: "บันทึกข้อมูลผู้เข้ารับการตรวจสุขภาพ และสร้างบาร์โค้ด (Code 128)",
      },
      {
        label: "ข้อมูลผู้รับบริการ",
        short: "รายชื่อ",
        icon: Users,
        href: "/patients",
        needs: "patients",
        noDate: true,
        description: "ค้นหา แก้ไข ตรวจสอบข้อมูลซ้ำ และดูประวัติย้อนหลัง",
      },
    ],
  },
  {
    label: "ข้อมูลและรายงาน",
    items: [
      { label: "รายการตรวจ", icon: ClipboardList, href: "/tests", description: "จำนวนการตรวจแต่ละรายการ" },
      { label: "ข้อมูลบริษัท", icon: Building2, href: "/companies", description: "จำนวนผู้รับบริการแยกตามบริษัท" },
      { label: "รายงานและสถิติ", short: "รายงาน", icon: ChartColumn, href: "/reports", description: "สรุปยอด ส่งออก Excel และพิมพ์ PDF" },
    ],
  },
  {
    label: "ระบบ",
    bottom: true,
    items: [
      {
        label: "จัดการผู้ใช้งาน",
        short: "ผู้ใช้งาน",
        icon: UserCog,
        href: "/users",
        needs: "admin",
        description: "เพิ่ม แก้ไข ระงับ และกำหนดบทบาทของเจ้าหน้าที่",
        noDate: true,
      },
      {
        label: "ตั้งค่าระบบ",
        short: "ตั้งค่า",
        icon: Settings,
        href: "/settings",
        needs: "admin",
        description: "ข้อมูลหน่วยงาน การลงทะเบียน และใบติดตัว",
        noDate: true,
      },
    ],
  },
];

/** Reached from the account menu, or the "more" sheet on phones */
export const ACCOUNT_ITEM: NavItem = {
  label: "บัญชีของฉัน",
  short: "บัญชี",
  icon: UserRound,
  href: "/account",
  description: "เปลี่ยนรหัสผ่านและออกจากระบบ",
  noDate: true,
};

const ALL_ITEMS = [...NAV_GROUPS.flatMap((g) => g.items), ACCOUNT_ITEM];

export const findNavItem = (pathname: string) => ALL_ITEMS.find((i) => i.href === pathname);

export const navItemsFor = (role: Role) => ALL_ITEMS.filter((i) => !i.needs || can(role, i.needs));

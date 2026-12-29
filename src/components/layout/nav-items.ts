import { Building2, ChartColumn, ClipboardList, FileChartColumn, House, Settings, UserCog, type LucideIcon } from "lucide-react";
import { can, type Permission, type Role } from "@/lib/users";

/** short: used where space is tight, i.e. the tab bar and the phone header */
export type NavItem = {
  label: string;
  short: string;
  icon: LucideIcon;
  href: string;
  description: string;
  /** Pages with figures of one day show the date picker in the header */
  dated?: boolean;
  needs?: Permission;
  /** Only for people who may see reports but no patients; staff work with the two main pages */
  viewerOnly?: boolean;
};

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "เมนูปฏิบัติงาน",
    items: [
      {
        label: "ลงทะเบียนและบาร์โค้ด",
        short: "ลงทะเบียน",
        icon: ClipboardList,
        href: "/register",
        needs: "register",
        description: "ลงทะเบียน พิมพ์บาร์โค้ด และติดตามจุดตรวจ",
      },
      {
        label: "รายงานและดึงข้อมูล",
        short: "รายงาน",
        icon: FileChartColumn,
        href: "/patients",
        needs: "patients",
        description: "ค้นหารายชื่อ ส่งออกข้อมูล และพิมพ์สติ๊กเกอร์ชุด",
      },
      {
        label: "รายชื่อบริษัท",
        short: "บริษัท",
        icon: Building2,
        href: "/companies",
        needs: "reports",
        description: "รายชื่อและรายงานแยกตามบริษัท",
      },
      { label: "หน้าหลัก", short: "หน้าหลัก", icon: House, href: "/", viewerOnly: true, dated: true, description: "ภาพรวมผู้รับบริการและรายการตรวจ" },
      { label: "รายการตรวจ", short: "รายการตรวจ", icon: ClipboardList, href: "/tests", viewerOnly: true, dated: true, description: "จำนวนการตรวจแต่ละรายการ" },
      { label: "รายงานและสถิติ", short: "สถิติ", icon: ChartColumn, href: "/reports", viewerOnly: true, dated: true, description: "สรุปยอด ส่งออก Excel และพิมพ์ PDF" },
    ],
  },
  {
    label: "ผู้ดูแลระบบ",
    items: [
      { label: "จัดการผู้ใช้งาน", short: "ผู้ใช้งาน", icon: UserCog, href: "/users", needs: "admin", description: "เพิ่มอีเมล กำหนดบทบาท และระงับเจ้าหน้าที่" },
      { label: "ตั้งค่าระบบ", short: "ตั้งค่า", icon: Settings, href: "/settings", needs: "admin", description: "ข้อมูลหน่วยงาน การลงทะเบียน และสติ๊กเกอร์" },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

/** Pages below a menu item, such as one person, belong to it */
export const isActive = ({ href }: NavItem, pathname: string) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

export const findNavItem = (pathname: string) => ALL_ITEMS.find((i) => isActive(i, pathname));

const allowed = (role: Role) => (i: NavItem) => (i.viewerOnly ? !can(role, "patients") : !i.needs || can(role, i.needs));

export const navGroupsFor = (role: Role) =>
  NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter(allowed(role)) })).filter((g) => g.items.length);

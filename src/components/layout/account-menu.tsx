"use client";

import Link from "next/link";
import { DropdownMenu } from "@radix-ui/themes";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { logout } from "@/lib/api";
import { ROLE_LABEL } from "@/lib/users";
import { useClinicStore } from "@/store/clinic-store";
import styles from "./layout.module.css";

export function AccountMenu() {
  const { me } = useClinicStore();
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>
        <button type="button" className={styles.user} aria-label={`บัญชี ${me.name}`}>
          <span className={styles.avatar}>
            <UserRound size={20} aria-hidden />
          </span>
          <span className={styles.userName}>
            {me.name}
            <small>{ROLE_LABEL[me.role]}</small>
          </span>
          <ChevronDown size={16} aria-hidden />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align="end">
        <DropdownMenu.Item asChild>
          <Link href="/account">
            <UserRound size={16} aria-hidden /> บัญชีของฉัน
          </Link>
        </DropdownMenu.Item>
        <DropdownMenu.Separator />
        <DropdownMenu.Item color="red" onSelect={logout}>
          <LogOut size={16} aria-hidden /> ออกจากระบบ
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  );
}

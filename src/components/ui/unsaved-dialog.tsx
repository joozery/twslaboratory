"use client";

import { AlertDialog, Button, Flex } from "@radix-ui/themes";

type Props = { open: boolean; name?: string; onStay: () => void; onLeave: () => void };

/** Asks before edits that are not saved are dropped */
export function UnsavedDialog({ open, name, onStay, onLeave }: Props) {
  return (
    <AlertDialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onStay()}>
      <AlertDialog.Content maxWidth="420px">
        <AlertDialog.Title>ยังไม่ได้บันทึกการแก้ไข</AlertDialog.Title>
        <AlertDialog.Description>ข้อมูลของ {name} ที่แก้ไว้จะหายไป หากออกจากรายการนี้ตอนนี้</AlertDialog.Description>
        <Flex gap="3" mt="4" justify="end">
          <AlertDialog.Cancel>
            <Button variant="soft" color="gray">
              กลับไปแก้ไขต่อ
            </Button>
          </AlertDialog.Cancel>
          <AlertDialog.Action>
            <Button color="red" onClick={onLeave}>
              ทิ้งการแก้ไข
            </Button>
          </AlertDialog.Action>
        </Flex>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}

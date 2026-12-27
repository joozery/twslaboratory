"use client";

import { useCallback, useState } from "react";
import { Button, Dialog, Flex, Text } from "@radix-ui/themes";
import { PersonFields } from "@/components/registration/person-fields";
import { TestPicker } from "@/components/registration/test-picker";
import formStyles from "@/components/registration/registration.module.css";
import { EMPTY_PERSON, fromDraft, toPersonDraft, validate } from "@/lib/records";
import type { TestId } from "@/lib/tests";
import type { PersonDraft } from "@/lib/types";
import { useSave } from "@/lib/use-save";
import { useClinicStore } from "@/store/clinic-store";
import styles from "./records.module.css";

export default function EditDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const store = useClinicStore();
  const [record] = useState(() => store.get().records.find((r) => r.id === id));
  const [person, setPerson] = useState<PersonDraft>(() => (record ? toPersonDraft(record) : EMPTY_PERSON));
  const [tests, setTests] = useState<TestId[]>(record?.tests ?? []);
  const { saving, error, save } = useSave();
  const update = useCallback((patch: Partial<PersonDraft>) => setPerson((p) => ({ ...p, ...patch })), []);
  if (!record) return null;

  const errors = validate(person, tests);
  const clash = store
    .get()
    .records.find((r) => r.id !== id && r.date === record.date && r.citizenId === person.citizenId);
  const canSave = Object.keys(errors).length === 0 && !clash;

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Content maxWidth="820px" aria-describedby={undefined}>
        <Dialog.Title mb="0">แก้ไขข้อมูล</Dialog.Title>
        <p className={styles.dialogId}>{id}</p>
        <form
          noValidate
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            if (!canSave) return;
            save(async () => {
              await store.update(id, fromDraft(person, tests));
              onClose();
            });
          }}
        >
          <div className={formStyles.fields}>
            <PersonFields idPrefix="edit" person={person} errors={errors} onChange={update} />
          </div>
          <TestPicker selected={tests} error={errors.tests} onChange={setTests} />
          {clash && (
            <Text as="p" size="2" color="red" mt="3" role="alert">
              เลขบัตรนี้ลงทะเบียนในวันเดียวกันแล้ว ({clash.id})
            </Text>
          )}
          {error && (
            <Text as="p" size="2" color="red" mt="3" role="alert">
              {error}
            </Text>
          )}
          <Flex gap="3" mt="5" justify="end">
            <Button type="button" variant="soft" color="gray" onClick={onClose}>
              ยกเลิก
            </Button>
            <Button type="submit" disabled={!canSave} loading={saving}>
              บันทึกการแก้ไข
            </Button>
          </Flex>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}

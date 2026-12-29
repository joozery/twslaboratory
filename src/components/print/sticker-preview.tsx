"use client";

import { stickersFor } from "@/lib/sticker";
import type { VisitRecord } from "@/lib/types";
import { useStickerFormat } from "@/lib/use-sticker-format";
import { useTests } from "@/store/clinic-store";
import styles from "./print.module.css";
import { AnySticker } from "./any-sticker";

type Props = {
  person: Pick<VisitRecord, "id" | "code" | "date" | "name" | "company" | "tests">;
};

/** Exactly what the printer will get, in the format of this computer */
export function StickerPreview({ person }: Props) {
  const [format] = useStickerFormat();
  const all = useTests();
  return (
    <div className={styles.preview}>
      {stickersFor(person, all, format.split).map((data) => (
        <AnySticker key={data.mark ?? ""} data={data} testCount={person.tests.length} format={format} />
      ))}
    </div>
  );
}

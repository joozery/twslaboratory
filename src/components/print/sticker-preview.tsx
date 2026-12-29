"use client";

import { barcodeOf } from "@/lib/records";
import { stickersFor } from "@/lib/sticker";
import type { VisitRecord } from "@/lib/types";
import { useStickerFormat } from "@/lib/use-sticker-format";
import { useTests } from "@/store/clinic-store";
import { Label } from "./label";
import styles from "./print.module.css";
import { Sticker } from "./sticker";

type Props = {
  person: Pick<VisitRecord, "id" | "code" | "date" | "name" | "company" | "tests">;
  split?: boolean;
};

/** Exactly what the printer will get, in the format of this computer */
export function StickerPreview({ person, split = false }: Props) {
  const [format] = useStickerFormat();
  const all = useTests();
  return (
    <div className={styles.preview}>
      {format.size === "80x50" ? (
        <Sticker {...person} id={barcodeOf(person)} testCount={person.tests.length} />
      ) : (
        stickersFor(person, all, split).map((data) => <Label key={data.tests} data={data} format={format} />)
      )}
    </div>
  );
}

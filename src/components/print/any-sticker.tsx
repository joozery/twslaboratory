import type { StickerData, StickerFormat } from "@/lib/sticker";
import { Label } from "./label";
import { Sticker } from "./sticker";

type Props = { data: StickerData; testCount: number; format: StickerFormat };

/** The 80 x 50 mm design is a different drawing from the small labels */
export function AnySticker({ data, testCount, format }: Props) {
  if (format.size !== "80x50") return <Label data={data} format={format} />;
  const { code, name, company, date, mark } = data;
  return <Sticker id={code} name={name} company={company} date={date} mark={mark} testCount={testCount} />;
}

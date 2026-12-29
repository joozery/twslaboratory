import { INK, STICKER_LOGO } from "@/components/print/label";
import { code128Path } from "./code128";
import { CANVAS, stickerShapes, type StickerData, type StickerFormat } from "./sticker";

const COLUMNS = 4;
const GAP = 2;
/** Larger sheets exceed what browsers can draw */
export const MAX_IMAGE_STICKERS = 200;

function loadLogo() {
  const image = new Image();
  image.src = STICKER_LOGO;
  return image.decode().then(() => image);
}

function draw(ctx: CanvasRenderingContext2D, data: StickerData, format: StickerFormat, logo: HTMLImageElement, font: string) {
  const ink = INK[format.color];
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  for (const s of stickerShapes(data, format)) {
    ctx.fillStyle = ink;
    if (s.kind === "logo") {
      const scale = Math.min(s.w / logo.naturalWidth, s.h / logo.naturalHeight);
      const [w, h] = [logo.naturalWidth * scale, logo.naturalHeight * scale];
      ctx.filter = format.color === "black" ? "grayscale(1) contrast(1.6)" : "none";
      ctx.drawImage(logo, s.x + (s.w - w) / 2, s.y + (s.h - h) / 2, w, h);
      ctx.filter = "none";
    } else if (s.kind === "line") ctx.fillRect(1.3, s.y, CANVAS.width - 2.6, 0.2);
    else if (s.kind === "bars") {
      const { d, width } = code128Path(data.code);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.scale(s.w / width, s.h);
      ctx.fillStyle = "#000";
      ctx.fill(new Path2D(d));
      ctx.restore();
    } else {
      // browsers round very small font sizes, so draw large and scale down
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.scale(0.01, 0.01);
      ctx.font = `${s.bold ? 700 : 500} ${s.size * 100}px ${font}`;
      ctx.textAlign = s.anchor === "middle" ? "center" : s.anchor;
      ctx.fillText(s.text, 0, 0);
      ctx.restore();
    }
  }
}

/** One sticker at 600 dpi, or a sheet of them at 300 dpi, saved as a PNG file */
export async function downloadStickers(stickers: StickerData[], format: StickerFormat, fileName: string) {
  const font = getComputedStyle(document.querySelector(".radix-themes") ?? document.body).fontFamily;
  const [logo] = await Promise.all([loadLogo(), document.fonts.load(`700 20px ${font}`, "กA1"), document.fonts.load(`500 20px ${font}`, "กA1")]);
  const single = stickers.length === 1;
  const scale = (single ? 600 : 300) / 25.4;
  const columns = Math.min(COLUMNS, stickers.length);
  const gap = single ? 0 : GAP;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((columns * (CANVAS.width + gap) + gap) * scale);
  canvas.height = Math.round((Math.ceil(stickers.length / columns) * (CANVAS.height + gap) + gap) * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("เบราว์เซอร์นี้สร้างรูปไม่ได้");
  ctx.fillStyle = single ? "#fff" : "#e2e8f0";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  stickers.forEach((sticker, i) => {
    ctx.setTransform(scale, 0, 0, scale, (gap + (i % columns) * (CANVAS.width + gap)) * scale, (gap + Math.floor(i / columns) * (CANVAS.height + gap)) * scale);
    draw(ctx, sticker, format, logo, font);
  });
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("สร้างรูปไม่สำเร็จ กรุณาลองใหม่");
  saveFile(blob, `${fileName}.png`);
}

export function saveFile(blob: Blob, fileName: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

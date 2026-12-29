import { memo } from "react";
import { code128Path } from "@/lib/code128";
import { CANVAS, stickerShapes, type StickerData, type StickerFormat } from "@/lib/sticker";

export const STICKER_LOGO = "/images/logo-clear.webp";
export const INK = { black: "#000", tws: "#0a2472" };

/** The 50 x 25 mm sticker as vectors, so bars stay sharp on any printer. lib/sticker-image.ts draws the same shapes. */
export const Label = memo(function Label({ data, format }: { data: StickerData; format: StickerFormat }) {
  const ink = INK[format.color];
  const { d, width } = code128Path(data.code);
  return (
    <svg
      viewBox={`0 0 ${CANVAS.width} ${CANVAS.height}`}
      width="100%"
      style={{ display: "block", background: "#fff" }}
      role="img"
      aria-label={`สติ๊กเกอร์ ${data.name} ${data.code}`}
    >
      {stickerShapes(data, format).map((s, i) => {
        if (s.kind === "logo")
          return (
            <image
              key={i} href={STICKER_LOGO} x={s.x} y={s.y} width={s.w} height={s.h}
              style={format.color === "black" ? { filter: "grayscale(1) contrast(1.6)" } : undefined}
            />
          );
        if (s.kind === "line") return <rect key={i} x="1.3" y={s.y} width={CANVAS.width - 2.6} height="0.2" fill={ink} />;
        if (s.kind === "bars")
          return (
            <svg key={i} x={s.x} y={s.y} width={s.w} height={s.h} viewBox={`0 0 ${width} 1`} preserveAspectRatio="none" shapeRendering="crispEdges">
              <path d={d} fill="#000" />
            </svg>
          );
        return (
          <text key={i} x={s.x} y={s.y} fontSize={s.size} fontWeight={s.bold ? 700 : 500} textAnchor={s.anchor} fill={ink}>
            {s.text}
          </text>
        );
      })}
    </svg>
  );
});

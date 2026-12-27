import { memo, useMemo } from "react";
import { code128Path } from "@/lib/code128";

type Props = { value: string; className?: string };

export const Barcode = memo(function Barcode({ value, className }: Props) {
  const { d, width } = useMemo(() => code128Path(value), [value]);
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} 1`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`บาร์โค้ด ${value}`}
    >
      <path d={d} fill="#000" />
    </svg>
  );
});

import { memo, useMemo } from "react";
import { encode } from "uqr";

export const QrCode = memo(function QrCode({ value, className }: { value: string; className?: string }) {
  const { d, size } = useMemo(() => {
    const qr = encode(value, { ecc: "M", border: 0 });
    let d = "";
    qr.data.forEach((row, y) => row.forEach((on, x) => on && (d += `M${x} ${y}h1v1h-1z`)));
    return { d, size: qr.size };
  }, [value]);
  return (
    <svg className={className} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" role="img" aria-label={`QR ${value}`}>
      <path d={d} fill="#000" />
    </svg>
  );
});

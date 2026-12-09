import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** Renders `value` as a QR code image. Generated in the browser; the value never leaves the page. */
export function QrCode({ value, size = 260, label }: { value: string; size?: number; label: string }) {
  const [src, setSrc] = useState<string>("");
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(value, { width: size, margin: 2, errorCorrectionLevel: "M" }).then((url) => { if (live) setSrc(url); }).catch(() => { if (live) setSrc(""); });
    return () => { live = false; };
  }, [value, size]);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} width={size} height={size} alt={label} className="rounded-lg border border-line bg-white" /> : <div style={{ width: size, height: size }} className="grid place-items-center rounded-lg border border-line text-muted" role="status">Membuat kode…</div>;
}

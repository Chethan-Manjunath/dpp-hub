import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function Passport({ id }: { id: string }) {
  const [p, setP] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    fetch(`/passport/${id}`).then((r) => r.json()).then(setP);
  }, [id]);

  if (!p) return <main>Loading…</main>;
  if (p.error) return <main>{p.error}</main>;
  return (
    <main>
      <h1>{p.product_name}</h1>
      <p>Batch #{p.batch_number}: {p.status}</p>
      <p style={{ wordBreak: "break-all" }}>Fingerprint: {p.passport_hash}</p>
    </main>
  );
}

export function PassportQR({ id }: { id: string }) {
  const [src, setSrc] = useState("");
  const url = `${location.origin}/?p=${id}`;
  useEffect(() => {
    QRCode.toDataURL(url).then(setSrc);
  }, [url]);
  return <a href={url} target="_blank"><img src={src} alt="QR code for product passport" /></a>;
}
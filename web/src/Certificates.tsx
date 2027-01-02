import { useCallback, useEffect, useState, type ChangeEvent } from "react";

type Doc = { id: string; status: string };

export function Certificates({ id, token }: { id: string; token: string }) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [error, setError] = useState("");
  const base = `/batches/${id}/documents`;

  const call = useCallback(async (url: string, init: RequestInit = {}) => {
    const res = await fetch(url, { ...init, headers: { Authorization: `Bearer ${token}` } });
    setError(res.ok ? "" : "That did not work. Check the file, or log in again.");
    return res.ok ? res : null;
  }, [token]);

  const load = useCallback(async () => {
    const res = await call(base);
    if (res) setDocs(await res.json());
  }, [base, call]);

  useEffect(() => {
    fetch(base, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then(setDocs);
  }, [base, token]);

  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    if (await call(base, { method: "POST", body })) await load();
    e.target.value = "";
  }

  async function view(docId: string) {
    const tab = window.open();
    const res = await call(`${base}/${docId}/file`);
    if (res && tab) tab.location.href = URL.createObjectURL(await res.blob());
    else tab?.close();
  }

  async function approve(docId: string) {
    if (await call(`${base}/${docId}/approve`, { method: "POST" })) await load();
  }

  return (
    <div>
      <label>Add certificate (PDF) <input type="file" accept="application/pdf" onChange={upload} /></label>
      {docs.map((d, i) => (
        <p key={d.id}>
          Certificate {i + 1}: {d.status}{" "}
          <button onClick={() => view(d.id)}>View</button>{" "}
          {d.status !== "APPROVED" && <button onClick={() => approve(d.id)}>Approve</button>}
        </p>
      ))}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
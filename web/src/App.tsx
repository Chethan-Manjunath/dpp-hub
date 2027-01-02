import { useState, type FormEvent } from "react";
import { PassportQR } from "./Passport";
import { Certificates } from "./Certificates";

type Batch = { id: string; product_name: string; batch_number: string; status: string };

export default function App() {
  const [token, setToken] = useState("");
  const [batches, setBatches] = useState<Batch[]>([]);
  const [error, setError] = useState("");

  async function send(url: string, body?: object, auth = token) {
    setError("");
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth}` },
      body: body && JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error);
      return null;
    }
    return data;
  }

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    const data = await send("/auth/login", fields);
    if (!data) return;
    setToken(data.token);
    setBatches((await send("/batches", undefined, data.token)) ?? []);
  }

  async function addBatch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const created = await send("/batches", Object.fromEntries(new FormData(form)));
    if (!created) return;
    setBatches([created, ...batches]);
    form.reset();
  }

  async function publish(id: string) {
    const updated = await send(`/batches/${id}/publish`, {});
    if (updated) setBatches(batches.map((b) => (b.id === id ? updated : b)));
  }

  return (
    <main>
      <h1>DPP Hub</h1>
      {!token ? (
        <form onSubmit={login}>
          <label>Email <input name="email" type="email" required /></label>
          <label>Password <input name="password" type="password" required /></label>
          <button>Log in</button>
        </form>
      ) : (
        <>
          <form onSubmit={addBatch}>
            <label>Product name <input name="productName" required /></label>
            <label>Batch number <input name="batchNumber" required /></label>
            <button>Add batch</button>
          </form>
          <h2>Your batches</h2>
          {batches.length === 0 && <p>No batches yet.</p>}
          <ul>
            {batches.map((b) => (
             <li key={b.id}>
  {b.product_name} (#{b.batch_number}): {b.status}
  {b.status === "PUBLISHED" ? (
    <div><PassportQR id={b.id} /></div>
  ) : (
    <>
      <Certificates id={b.id} token={token} />
      <button onClick={() => publish(b.id)}>Publish</button>
    </>
  )}
</li>
            ))}
          </ul>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
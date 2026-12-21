'use client';

import { useState } from 'react';
import type { DragEvent } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

type Verification = { ok: boolean | null; message: string; digest?: string };

export default function VerifyPage() {
  const [verification, setVerification] = useState<Verification>({ ok: null, message: 'Choose or drop a report file to check its SHA-256 hash.' });
  const [busy, setBusy] = useState(false);

  async function verify(file?: File) {
    if (!file) return;
    setBusy(true);
    setVerification({ ok: null, message: `Hashing ${file.name}…` });
    try {
      const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))]
        .map((byte) => byte.toString(16).padStart(2, '0')).join('');
      const response = await fetch(`${API}/chain/verify/${digest}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || `Verification failed (${response.status})`);
      if (data.found) {
        setVerification({
          ok: true,
          digest,
          message: `ANCHORED · Case ${data.caseId} · ${data.anchoredBy} · ${new Date(Number(data.anchoredAt) * 1000).toLocaleString()}`,
        });
      } else {
        setVerification({ ok: false, digest, message: 'NOT ANCHORED · No matching hash was found on the configured chain.' });
      }
    } catch (error) {
      setVerification({ ok: false, message: error instanceof Error ? error.message : 'Verification failed.' });
    } finally {
      setBusy(false);
    }
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    void verify(event.dataTransfer.files?.[0]);
  }

  return <main className="mx-auto max-w-xl space-y-6 px-6 py-16">
    <h1 className="text-2xl font-bold">Public evidence verification</h1>
    <p className="text-sm text-forensic-textMuted">The browser hashes the exact file bytes and compares the SHA-256 hash with CaseRegistry.</p>
    <label
      className="block cursor-pointer rounded-xl border border-dashed p-10 text-center"
      onDragOver={(event) => event.preventDefault()}
      onDrop={onDrop}
    >
      <span>{busy ? 'Checking…' : 'Choose or drop a report file'}</span>
      <input className="sr-only" type="file" onChange={(event) => verify(event.target.files?.[0])} />
    </label>
    <section
      role="status"
      aria-live="polite"
      className={`break-words rounded-lg border p-4 ${verification.ok === true ? 'border-emerald-500 bg-emerald-950/40 text-emerald-200' : verification.ok === false ? 'border-rose-500 bg-rose-950/40 text-rose-200' : 'border-slate-600'}`}
    >
      <p>{verification.message}</p>
      {verification.digest && <p className="mt-3 break-all font-mono text-xs">SHA-256: {verification.digest}</p>}
    </section>
    <p className="text-xs text-forensic-textMuted">A match proves the bytes match a recorded hash. It does not verify who authored the file or establish legal admissibility.</p>
  </main>;
}

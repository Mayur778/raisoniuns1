"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type FormField = { name: string; label: string; type?: string; autoComplete?: string };

type Props = {
  title: string;
  subtitle?: string;
  fields: FormField[];
  endpoint: string;
  submitLabel: string;
  hidden?: Record<string, string>;
  redirectTo?: string;
  successMessage?: string;
  footer?: React.ReactNode;
};

// One reusable form for login, forgot password, reset, and activation.
export default function PostForm({
  title, subtitle, fields, endpoint, submitLabel, hidden = {}, redirectTo, successMessage, footer,
}: Props) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");
    const fd = new FormData(e.currentTarget);
    const body: Record<string, string> = { ...hidden };
    for (const f of fields) body[f.name] = String(fd.get(f.name) ?? "");

    if (fields.some((f) => f.name === "confirm") && body.confirm !== body.password) {
      setError("Passwords do not match.");
      return;
    }
    delete body.confirm;

    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Something went wrong. Please try again.");
        return;
      }
      if (successMessage || json.message) setMessage(json.message ?? successMessage ?? "");
      if (redirectTo) {
        router.push(redirectTo);
        router.refresh();
      }
    } catch {
      setError("Network error. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-cyan-500/20 bg-slate-900/80 p-6 shadow-xl shadow-cyan-900/10 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">Raisoniuns</p>
        <h1 className="mt-2 text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-slate-400">{subtitle}</p>}

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          {fields.map((f) => (
            <label key={f.name} className="block">
              <span className="text-sm text-slate-300">{f.label}</span>
              <input
                name={f.name}
                type={f.type ?? "text"}
                autoComplete={f.autoComplete}
                required
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 outline-none focus:border-cyan-400"
              />
            </label>
          ))}
          {error && <p role="alert" className="rounded-lg bg-red-950/60 px-3 py-2 text-sm text-red-300">{error}</p>}
          {message && <p className="rounded-lg bg-cyan-950/60 px-3 py-2 text-sm text-cyan-300">{message}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-cyan-500 py-2.5 font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60"
          >
            {busy ? "Please wait..." : submitLabel}
          </button>
        </form>
        {footer && <div className="mt-6 text-center text-sm text-slate-400">{footer}</div>}
      </div>
    </div>
  );
}

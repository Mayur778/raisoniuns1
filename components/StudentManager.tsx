"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Student = {
  id: string;
  full_name: string;
  roll_number: string;
  email: string;
  status: "pending" | "active" | "deactivated";
  invitePending: boolean;
};

export default function StudentManager({ students, isAdmin }: { students: Student[]; isAdmin: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function call(url: string, method: string, body?: unknown) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const json = await res.json().catch(() => ({}));
      setMsg(res.ok ? { type: "ok", text: json.warning ?? json.message ?? "Done." } : { type: "err", text: json.error ?? "Failed." });
      if (res.ok) router.refresh();
    } catch {
      setMsg({ type: "err", text: "Network error. Try again." });
    } finally {
      setBusy(false);
    }
  }

  async function addStudent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await call("/api/students", "POST", {
      full_name: fd.get("full_name"),
      email: fd.get("email"),
      roll_number: fd.get("roll_number"),
    });
    if (!msg || msg.type === "ok") (e.target as HTMLFormElement).reset();
  }

  function editStudent(s: Student) {
    const name = window.prompt("Full name", s.full_name);
    if (name === null) return;
    const roll = window.prompt("Roll number", s.roll_number);
    if (roll === null) return;
    call("/api/students", "PATCH", { id: s.id, full_name: name, roll_number: roll });
  }

  const input = "mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-cyan-400";
  const btn = "rounded-lg bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700 disabled:opacity-50";

  return (
    <div className="space-y-8">
      <form onSubmit={addStudent} className="grid gap-4 rounded-2xl border border-cyan-500/20 bg-slate-900 p-5 sm:grid-cols-4">
        <h2 className="text-lg font-semibold sm:col-span-4">Add student</h2>
        <label><span className="text-sm text-slate-300">Full name</span><input name="full_name" required className={input} /></label>
        <label><span className="text-sm text-slate-300">Email</span><input name="email" type="email" required className={input} /></label>
        <label><span className="text-sm text-slate-300">Roll number</span><input name="roll_number" required className={input} /></label>
        <div className="flex items-end">
          <button disabled={busy} className="w-full rounded-lg bg-cyan-500 px-4 py-2 font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60">
            {busy ? "Working…" : "Add & send invite"}
          </button>
        </div>
      </form>

      {msg && <p className={`text-sm ${msg.type === "ok" ? "text-cyan-300" : "text-red-300"}`}>{msg.text}</p>}

      <div className="overflow-x-auto rounded-2xl border border-slate-800">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-900 text-left text-slate-400">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Roll no.</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Account</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">No students yet.</td></tr>
            )}
            {students.map((s) => (
              <tr key={s.id} className="border-t border-slate-800">
                <td className="px-4 py-3">{s.full_name}</td>
                <td className="px-4 py-3">{s.roll_number}</td>
                <td className="px-4 py-3 text-slate-300">{s.email}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${s.status === "active" ? "bg-emerald-950 text-emerald-300" : s.status === "deactivated" ? "bg-red-950 text-red-300" : "bg-amber-950 text-amber-300"}`}>
                    {s.status}
                  </span>
                  {s.invitePending && <span className="ml-2 text-xs text-cyan-400">invite pending</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    {s.status !== "active" && s.status !== "deactivated" && (
                      <>
                        <button disabled={busy} className={btn} onClick={() => call("/api/invitations", "POST", { profile_id: s.id, action: "send" })}>Resend invite</button>
                        {s.invitePending && (
                          <button disabled={busy} className={btn} onClick={() => call("/api/invitations", "POST", { profile_id: s.id, action: "revoke" })}>Revoke</button>
                        )}
                      </>
                    )}
                    <button disabled={busy} className={btn} onClick={() => editStudent(s)}>Edit</button>
                    {isAdmin && s.status !== "deactivated" && (
                      <button disabled={busy} className={btn} onClick={() => call("/api/students", "PATCH", { id: s.id, action: "deactivate" })}>Deactivate</button>
                    )}
                    {isAdmin && s.status === "deactivated" && (
                      <button disabled={busy} className={btn} onClick={() => call("/api/students", "PATCH", { id: s.id, action: "reactivate" })}>Reactivate</button>
                    )}
                    {isAdmin && (
                      <button
                        disabled={busy}
                        className="rounded-lg bg-red-950 px-3 py-1.5 text-sm text-red-300 hover:bg-red-900 disabled:opacity-50"
                        onClick={() => {
                          if (window.confirm(`Permanently delete ${s.full_name}'s account?`)) {
                            call(`/api/students?id=${s.id}`, "DELETE");
                          }
                        }}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Section } from "@/lib/sections";

type Row = Record<string, any>;

export default function SectionManager({ sectionKey, section, rows }: { sectionKey: string; section: Section; rows: Row[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const formFields = section.fields.filter((f) => f.type !== "file" || !editing);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const fd = new FormData(e.currentTarget);
    let res: Response;

    if (section.fileBased && !editing) {
      fd.append("kind", sectionKey);
      res = await fetch("/api/files/upload", { method: "POST", body: fd });
    } else {
      const data: Record<string, unknown> = {};
      for (const f of section.fields) {
        if (f.type === "file") continue;
        data[f.name] = f.type === "checkbox" ? fd.get(f.name) === "on" : fd.get(f.name);
      }
      res = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: sectionKey, action: editing ? "update" : "create", id: editing?.id, data }),
      });
    }

    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMsg({ type: "err", text: json.error ?? "Could not save." });
      return;
    }
    setMsg({ type: "ok", text: editing ? "Updated." : "Saved." });
    setEditing(null);
    (e.target as HTMLFormElement).reset();
    router.refresh();
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this item? This cannot be undone.")) return;
    setBusy(true);
    const res = await fetch("/api/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: sectionKey, action: "delete", id }),
    });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(res.ok ? { type: "ok", text: "Deleted." } : { type: "err", text: json.error ?? "Could not delete." });
    router.refresh();
  }

  const inputCls = "mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-cyan-400";

  return (
    <div className="space-y-8">
      <form key={editing?.id ?? "new"} onSubmit={submit} className="rounded-2xl border border-cyan-500/20 bg-slate-900 p-5">
        <h2 className="text-lg font-semibold">{editing ? "Edit item" : "Add new"}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {formFields.map((f) => {
            const def = editing?.[f.name];
            const wide = f.type === "textarea" || f.type === "file";
            return (
              <label key={f.name} className={wide ? "sm:col-span-2" : ""}>
                <span className="text-sm text-slate-300">
                  {f.label}
                  {f.required ? " *" : ""}
                </span>
                {f.type === "textarea" ? (
                  <textarea name={f.name} defaultValue={def ?? ""} rows={4} className={inputCls} />
                ) : f.type === "checkbox" ? (
                  <input name={f.name} type="checkbox" defaultChecked={!!def} className="ml-2 h-5 w-5 accent-cyan-500" />
                ) : f.type === "select" ? (
                  <select name={f.name} defaultValue={def ?? ""} className={inputCls}>
                    <option value="">Select…</option>
                    {f.options?.map((o) => <option key={o} value={o}>{o}</option>)}
                  </select>
                ) : f.type === "file" ? (
                  <input name="file" type="file" required className={`${inputCls} file:mr-3 file:rounded file:border-0 file:bg-cyan-600 file:px-3 file:py-1 file:text-slate-950`} />
                ) : (
                  <input
                    name={f.name}
                    type={f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "time" ? "time" : "text"}
                    min={f.min}
                    max={f.max}
                    required={!!f.required}
                    defaultValue={def ?? ""}
                    className={inputCls}
                  />
                )}
              </label>
            );
          })}
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button disabled={busy} className="rounded-lg bg-cyan-500 px-5 py-2 font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60">
            {busy ? "Saving…" : editing ? "Save changes" : "Save"}
          </button>
          {editing && (
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-600 px-5 py-2 hover:border-slate-400">
              Cancel
            </button>
          )}
        </div>
        {section.fileBased && editing && <p className="mt-3 text-xs text-slate-500">To change the file, delete this item and upload it again.</p>}
        {msg && <p className={`mt-3 text-sm ${msg.type === "ok" ? "text-cyan-300" : "text-red-300"}`}>{msg.text}</p>}
      </form>

      <ul className="space-y-3">
        {rows.length === 0 && <li className="text-slate-400">Nothing here yet.</li>}
        {rows.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-medium">{rowTitle(sectionKey, r)}</p>
              <p className="text-xs text-slate-500">{rowMeta(sectionKey, r)}</p>
            </div>
            <div className="flex gap-2">
              {section.fileBased && (
                <a href={`/api/files/signed-url?kind=${sectionKey}&id=${r.id}`} className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700">Download</a>
              )}
              {!section.fileBased && (
                <button onClick={() => { setEditing(r); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm hover:bg-slate-700">Edit</button>
              )}
              <button disabled={busy} onClick={() => remove(r.id)} className="rounded-lg bg-red-950 px-3 py-1.5 text-sm text-red-300 hover:bg-red-900 disabled:opacity-60">Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function rowTitle(key: string, r: Row) {
  if (key === "timetable") return `${dayName(r.day_of_week)} · ${r.subject}`;
  return r.title ?? "";
}

function rowMeta(key: string, r: Row) {
  if (key === "timetable") return `${String(r.start_time ?? "").slice(0, 5)}–${String(r.end_time ?? "").slice(0, 5)} · ${r.kind ?? ""} ${r.room ? "· " + r.room : ""}`;
  if (key === "activities") return `${r.kind ?? "Activity"} · ${r.event_date ?? ""}`;
  if (key === "notices") return `${r.important ? "Important · " : ""}${new Date(r.created_at).toLocaleDateString()}`;
  const parts = [r.subject, r.unit, new Date(r.created_at).toLocaleDateString()].filter(Boolean);
  return parts.join(" · ");
}

function dayName(n: number) {
  return ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][n] ?? String(n);
}

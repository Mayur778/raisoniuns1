import { notFound } from "next/navigation";
import Shell from "@/components/Shell";
import SectionManager from "@/components/SectionManager";
import { requireRole, isStaff } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SECTIONS } from "@/lib/sections";

export default async function SectionPage({ params }: { params: { section: string } }) {
  const cfg = SECTIONS[params.section];
  if (!cfg) notFound();

  const p = await requireRole(["admin", "cr", "student"]);
  const { data: rows } = await supabaseAdmin()
    .from(cfg.table)
    .select("*")
    .order(cfg.orderBy, { ascending: cfg.ascending });

  const staff = isStaff(p.role);

  return (
    <Shell name={p.full_name} role={p.role}>
      <h1 className="text-2xl font-bold">{cfg.title}</h1>
      <p className="mb-6 text-sm text-slate-400">{staff ? "You can publish, edit and remove items here." : "Browse and download what your CR and faculty have shared."}</p>

      {staff ? (
        <SectionManager sectionKey={params.section} section={cfg} rows={rows ?? []} />
      ) : (
        <StudentList sectionKey={params.section} rows={rows ?? []} fileBased={cfg.fileBased} />
      )}
    </Shell>
  );
}

function StudentList({ sectionKey, rows, fileBased }: { sectionKey: string; rows: any[]; fileBased: boolean }) {
  if (rows.length === 0) return <p className="text-slate-400">Nothing has been posted yet.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.id} className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-medium">{sectionKey === "timetable" ? `${dayName(r.day_of_week)} · ${r.subject}` : r.title}</p>
            <p className="text-sm text-slate-400">{describe(sectionKey, r)}</p>
            {r.description && <p className="mt-2 whitespace-pre-line text-sm text-slate-300">{r.description}</p>}
            {r.body && <p className="mt-2 whitespace-pre-line text-sm text-slate-300">{r.body}</p>}
          </div>
          {fileBased && (
            <a href={`/api/files/signed-url?kind=${sectionKey}&id=${r.id}`} className="shrink-0 rounded-lg bg-cyan-500 px-4 py-2 text-center text-sm font-semibold text-slate-950 hover:bg-cyan-400">
              Download
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

function describe(key: string, r: any) {
  if (key === "timetable") return `${String(r.start_time).slice(0, 5)}–${String(r.end_time).slice(0, 5)} · ${r.kind ?? ""}${r.room ? " · " + r.room : ""}`;
  if (key === "activities") return `${r.kind ?? "Activity"}${r.event_date ? " · " + r.event_date : ""}`;
  if (key === "notices") return `${r.important ? "Important · " : ""}${new Date(r.created_at).toLocaleDateString()}`;
  return [r.subject, r.unit, new Date(r.created_at).toLocaleDateString()].filter(Boolean).join(" · ");
}

function dayName(n: number) {
  return ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][n] ?? String(n);
}

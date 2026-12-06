import Link from "next/link";
import Shell from "@/components/Shell";
import { requireRole } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase/admin";

export default async function DashboardPage() {
  const p = await requireRole(["admin", "cr", "student"]);
  const db = supabaseAdmin();

  const { data: notices } = await db
    .from("notices")
    .select("id, title, important, created_at")
    .order("created_at", { ascending: false })
    .limit(5);

  let stats: { label: string; value: number }[] = [];
  if (p.role !== "student") {
    const nowIso = new Date().toISOString();
    const [total, active, pending] = await Promise.all([
      db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
      db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student").eq("status", "active"),
      db.from("invitations").select("id", { count: "exact", head: true }).is("used_at", null).is("revoked_at", null).gt("expires_at", nowIso),
    ]);
    stats = [
      { label: "Total students", value: total.count ?? 0 },
      { label: "Active accounts", value: active.count ?? 0 },
      { label: "Pending invitations", value: pending.count ?? 0 },
    ];
  }

  return (
    <Shell name={p.full_name} role={p.role}>
      <h1 className="text-2xl font-bold">Welcome, {p.full_name}</h1>
      <p className="text-slate-400">FY B.Sc. AIML · Roll no. {p.roll_number} · {p.email}</p>

      {stats.length > 0 && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-cyan-500/20 bg-slate-900 p-5">
              <p className="text-sm text-slate-400">{s.label}</p>
              <p className="mt-2 text-3xl font-bold text-cyan-300">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3">
        {[
          { href: "/sections/materials", label: "Study materials" },
          { href: "/sections/diagrams", label: "Diagrams" },
          { href: "/sections/timetable", label: "Timetable" },
          { href: "/sections/notices", label: "Notices" },
          { href: "/sections/activities", label: "Academic activities" },
          ...(p.role !== "student" ? [{ href: "/manage/students", label: "Manage students" }] : []),
        ].map((c) => (
          <Link key={c.href} href={c.href} className="rounded-2xl border border-slate-800 bg-slate-900 p-5 font-medium hover:border-cyan-400">
            {c.label}
          </Link>
        ))}
      </div>

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Latest notices</h2>
        <ul className="mt-3 space-y-2">
          {(notices ?? []).length === 0 && <li className="text-slate-400">No notices yet.</li>}
          {(notices ?? []).map((n) => (
            <li key={n.id} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
              <p className="font-medium">
                {n.important && <span className="mr-2 text-amber-300">●</span>}
                {n.title}
              </p>
              <p className="text-xs text-slate-500">{new Date(n.created_at).toLocaleDateString()}</p>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}

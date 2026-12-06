import Shell from "@/components/Shell";
import StudentManager from "@/components/StudentManager";
import { requireRole } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase/admin";

export default async function ManageStudentsPage() {
  const p = await requireRole(["admin", "cr"]);
  const db = supabaseAdmin();

  const [{ data: profiles }, { data: invites }, { data: log }] = await Promise.all([
    db.from("profiles").select("id, full_name, roll_number, email, status").eq("role", "student").order("roll_number"),
    db.from("invitations").select("profile_id").is("used_at", null).is("revoked_at", null).gt("expires_at", new Date().toISOString()),
    db.from("email_log").select("to_email, kind, status, error, created_at").order("created_at", { ascending: false }).limit(10),
  ]);

  const pending = new Set((invites ?? []).map((i) => i.profile_id));
  const students = (profiles ?? []).map((s) => ({ ...s, invitePending: pending.has(s.id) }));

  return (
    <Shell name={p.full_name} role={p.role}>
      <h1 className="text-2xl font-bold">Student management</h1>
      <p className="mb-6 text-sm text-slate-400">
        Students cannot register themselves. Add them here and an invitation email is sent to their address.
      </p>
      <StudentManager students={students} isAdmin={p.role === "admin"} />

      <section className="mt-10">
        <h2 className="text-lg font-semibold">Recent emails</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {(log ?? []).length === 0 && <li className="text-slate-400">No emails sent yet.</li>}
          {(log ?? []).map((l, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2">
              <span>{l.kind} → {l.to_email}</span>
              <span className={l.status === "sent" ? "text-emerald-300" : "text-red-300"}>
                {l.status}{l.error ? `: ${l.error}` : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}

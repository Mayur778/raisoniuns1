import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { upsertStudentRow } from "@/lib/sheets";

// Called by Vercel Cron with "Authorization: Bearer $CRON_SECRET".
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = supabaseAdmin();
  const { data: jobs } = await db
    .from("sheets_sync_queue")
    .select("id, attempts, profiles(full_name, roll_number, email, status, created_at)")
    .lt("attempts", 5)
    .order("id")
    .limit(50);

  let synced = 0;
  let failed = 0;
  for (const job of jobs ?? []) {
    const pr: any = (job as any).profiles;
    if (!pr) {
      await db.from("sheets_sync_queue").delete().eq("id", job.id);
      continue;
    }
    try {
      await upsertStudentRow({
        name: pr.full_name,
        roll: pr.roll_number,
        email: pr.email,
        account: pr.status,
        invitation: pr.status === "active" ? "accepted" : "pending",
        registered: String(pr.created_at).slice(0, 10),
      });
      await db.from("sheets_sync_queue").delete().eq("id", job.id);
      synced++;
    } catch (e: any) {
      failed++;
      await db
        .from("sheets_sync_queue")
        .update({ attempts: job.attempts + 1, last_error: String(e?.message ?? e).slice(0, 500) })
        .eq("id", job.id);
    }
  }
  return NextResponse.json({ synced, failed });
}

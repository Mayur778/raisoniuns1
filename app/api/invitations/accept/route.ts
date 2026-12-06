import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/tokens";
import { enqueueSheetSync } from "@/lib/sheets";

// GET never changes anything (link scanners fetch GET). Only this POST activates the account.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const token = String(body?.token ?? "");
  const password = String(body?.password ?? "");
  if (!token || password.length < 10 || password.length > 128) {
    return NextResponse.json({ error: "Password must be between 10 and 128 characters." }, { status: 400 });
  }

  const db = supabaseAdmin();
  const { data: inv } = await db
    .from("invitations")
    .select("id, profile_id, expires_at, used_at, revoked_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();

  if (!inv) {
    return NextResponse.json(
      { error: "This invitation link is not valid. Ask your CR or Admin to resend it." },
      { status: 404 }
    );
  }
  if (inv.revoked_at) return NextResponse.json({ error: "This invitation was cancelled. Ask for a new one." }, { status: 410 });
  if (inv.used_at) return NextResponse.json({ error: "This invitation was already used. Try logging in." }, { status: 410 });
  if (new Date(inv.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "This invitation has expired. Ask for a new one." }, { status: 410 });
  }

  // Claim the invitation before changing anything, so it can only be used once.
  const now = new Date().toISOString();
  const { data: claimed } = await db
    .from("invitations")
    .update({ used_at: now })
    .eq("id", inv.id)
    .is("used_at", null)
    .select("id");
  if (!claimed?.length) return NextResponse.json({ error: "This invitation was already used." }, { status: 410 });

  const { data: profile } = await db.from("profiles").select("id, status").eq("id", inv.profile_id).maybeSingle();
  if (!profile || profile.status === "deactivated") {
    return NextResponse.json({ error: "This account is not available. Contact your Admin." }, { status: 403 });
  }

  // profiles.id equals the auth user id, so this sets the password on the invited account.
  const { error: authErr } = await db.auth.admin.updateUserById(profile.id, {
    password,
    email_confirm: true,
  });
  if (authErr) {
    await db.from("invitations").update({ used_at: null }).eq("id", inv.id); // allow a retry
    return NextResponse.json({ error: "Could not create your password. Please try again." }, { status: 500 });
  }

  await db.from("profiles").update({ status: "active", activated_at: now }).eq("id", profile.id);
  await enqueueSheetSync(profile.id);
  return NextResponse.json({ ok: true });
}

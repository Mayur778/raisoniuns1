import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/tokens";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const token = String(body?.token ?? "");
  const password = String(body?.password ?? "");
  if (!token || password.length < 10 || password.length > 128) {
    return NextResponse.json({ error: "Password must be between 10 and 128 characters." }, { status: 400 });
  }

  const db = supabaseAdmin();
  const { data: row } = await db
    .from("password_resets")
    .select("id, user_id, expires_at, used_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();

  if (!row) return NextResponse.json({ error: "This reset link is not valid." }, { status: 404 });
  if (row.used_at) return NextResponse.json({ error: "This reset link was already used." }, { status: 410 });
  if (new Date(row.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "This reset link has expired. Request a new one." }, { status: 410 });
  }

  // Claim the token atomically so two requests cannot both use it.
  const { data: claimed } = await db
    .from("password_resets")
    .update({ used_at: new Date().toISOString() })
    .eq("id", row.id)
    .is("used_at", null)
    .select("id");
  if (!claimed?.length) return NextResponse.json({ error: "This reset link was already used." }, { status: 410 });

  const { error } = await db.auth.admin.updateUserById(row.user_id, { password });
  if (error) return NextResponse.json({ error: "Could not update the password. Request a new link." }, { status: 500 });

  // Invalidate any other outstanding reset links for this user.
  await db
    .from("password_resets")
    .update({ used_at: new Date().toISOString() })
    .eq("user_id", row.user_id)
    .is("used_at", null);

  return NextResponse.json({ ok: true });
}

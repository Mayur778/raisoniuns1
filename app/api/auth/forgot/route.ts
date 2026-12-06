import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { generateToken, normalizeEmail } from "@/lib/tokens";
import { sendEmail } from "@/lib/email";

const GENERIC =
  "If an account exists for that email, a reset link has been sent. Check your inbox and spam folder.";
const RESET_MINUTES = 30;
const MAX_PER_15_MIN = 3;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = normalizeEmail(String(body?.email ?? ""));
  if (!email.includes("@")) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const db = supabaseAdmin();
  const { data: profile } = await db
    .from("profiles")
    .select("id, email, status")
    .eq("email", email)
    .maybeSingle();

  // Unknown or inactive accounts get the same response, so emails cannot be enumerated.
  if (!profile || profile.status !== "active") {
    return NextResponse.json({ ok: true, message: GENERIC });
  }

  const since = new Date(Date.now() - 15 * 60000).toISOString();
  const { count } = await db
    .from("password_resets")
    .select("id", { count: "exact", head: true })
    .eq("user_id", profile.id)
    .gte("created_at", since);
  if ((count ?? 0) >= MAX_PER_15_MIN) {
    return NextResponse.json({ ok: true, message: GENERIC });
  }

  const { raw, hash } = generateToken();
  const { error } = await db.from("password_resets").insert({
    user_id: profile.id,
    token_hash: hash,
    expires_at: new Date(Date.now() + RESET_MINUTES * 60000).toISOString(),
  });
  if (error) {
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }

  try {
    const link = `${process.env.APP_URL}/reset-password?token=${raw}`;
    await sendEmail(
      "reset",
      profile.email,
      "Reset your Raisoniuns password",
      `<p>We received a request to reset your password.</p>
       <p><a href="${link}">Reset my password</a></p>
       <p>This link expires in ${RESET_MINUTES} minutes and can be used once. If you did not request this, ignore this email.</p>`
    );
  } catch {
    return NextResponse.json(
      { error: "We could not send the reset email right now. Please try again in a few minutes." },
      { status: 503 }
    );
  }
  return NextResponse.json({ ok: true, message: GENERIC });
}

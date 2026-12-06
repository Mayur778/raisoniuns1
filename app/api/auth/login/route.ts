import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { normalizeEmail } from "@/lib/tokens";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body?.email || !body?.password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

  const sb = supabaseServer();
  const { data, error } = await sb.auth.signInWithPassword({
    email: normalizeEmail(String(body.email)),
    password: String(body.password),
  });
  if (error || !data.user) {
    return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  }

  const { data: profile } = await supabaseAdmin()
    .from("profiles")
    .select("status")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profile?.status !== "active") {
    await sb.auth.signOut();
    const msg =
      profile?.status === "pending"
        ? "Your account is not activated yet. Open your invitation email to create a password."
        : "This account is inactive. Contact your Admin.";
    return NextResponse.json({ error: msg }, { status: 403 });
  }
  return NextResponse.json({ ok: true });
}

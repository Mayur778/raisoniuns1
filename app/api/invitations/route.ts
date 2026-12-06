import { NextResponse } from "next/server";
import { getProfile, isStaff } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { issueInvitation, revokeInvitations } from "@/lib/invitations";

// Sends a new invitation (covers "send", "resend", and "regenerate") or revokes pending ones.
export async function POST(req: Request) {
  const staff = await getProfile();
  if (!staff || !isStaff(staff.role)) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const body = await req.json().catch(() => null);
  const profileId = String(body?.profile_id ?? "");
  const action = body?.action;
  if (!profileId || !["send", "revoke"].includes(action)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { data: target } = await supabaseAdmin()
    .from("profiles")
    .select("role")
    .eq("id", profileId)
    .maybeSingle();
  // CR can only manage students. Admin can manage anyone.
  if (!target || (staff.role === "cr" && target.role !== "student")) {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }

  try {
    if (action === "revoke") {
      await revokeInvitations(profileId);
      return NextResponse.json({ ok: true, message: "Pending invitations were cancelled." });
    }
    await issueInvitation(profileId, staff.id);
    return NextResponse.json({ ok: true, message: "A new invitation was emailed." });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Could not send the invitation." }, { status: 500 });
  }
}

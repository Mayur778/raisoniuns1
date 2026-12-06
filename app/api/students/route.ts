import { NextResponse } from "next/server";
import { z } from "zod";
import { getProfile, isStaff } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { normalizeEmail } from "@/lib/tokens";
import { issueInvitation } from "@/lib/invitations";
import { enqueueSheetSync } from "@/lib/sheets";

const NewStudent = z.object({
  full_name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  roll_number: z.string().trim().min(1).max(20),
});

// Students cannot self-register. Only Admin and CR create accounts here.
export async function POST(req: Request) {
  const staff = await getProfile();
  if (!staff || !isStaff(staff.role)) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const parsed = NewStudent.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the name, email and roll number." }, { status: 400 });
  const data = { ...parsed.data, email: normalizeEmail(parsed.data.email) };

  const db = supabaseAdmin();
  // Creates the auth user without a password. The account stays unusable until the invitation is accepted.
  const { data: created, error: authErr } = await db.auth.admin.createUser({
    email: data.email,
    email_confirm: false,
  });
  if (authErr || !created.user) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const { error: profErr } = await db.from("profiles").insert({
    id: created.user.id,
    full_name: data.full_name,
    roll_number: data.roll_number,
    email: data.email,
    role: "student",
    status: "pending",
  });
  if (profErr) {
    await db.auth.admin.deleteUser(created.user.id);
    return NextResponse.json({ error: "That roll number is already in use." }, { status: 409 });
  }

  await enqueueSheetSync(created.user.id);
  try {
    await issueInvitation(created.user.id, staff.id);
  } catch {
    return NextResponse.json(
      {
        ok: true,
        warning: "Student added, but the invitation email could not be sent. Use Resend invitation in the list.",
      },
      { status: 201 }
    );
  }
  return NextResponse.json({ ok: true, message: "Student added and invitation sent." }, { status: 201 });
}

// Edit details, or Admin-only deactivate/reactivate.
export async function PATCH(req: Request) {
  const staff = await getProfile();
  if (!staff || !isStaff(staff.role)) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const body = await req.json().catch(() => null);
  const id = String(body?.id ?? "");
  if (!id) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const db = supabaseAdmin();
  const { data: target } = await db.from("profiles").select("role, activated_at").eq("id", id).maybeSingle();
  if (!target || target.role !== "student") return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  if (body.action === "deactivate" || body.action === "reactivate") {
    if (staff.role !== "admin") return NextResponse.json({ error: "Only the Admin can do this." }, { status: 403 });
    const deactivate = body.action === "deactivate";
    await db.auth.admin.updateUserById(id, { ban_duration: deactivate ? "876000h" : "none" });
    const status = deactivate ? "deactivated" : target.activated_at ? "active" : "pending";
    await db.from("profiles").update({ status }).eq("id", id);
    await enqueueSheetSync(id);
    return NextResponse.json({ ok: true, message: deactivate ? "Account deactivated." : "Account reactivated." });
  }

  const parsed = NewStudent.pick({ full_name: true, roll_number: true }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Check the name and roll number." }, { status: 400 });
  const { error } = await db.from("profiles").update(parsed.data).eq("id", id);
  if (error) return NextResponse.json({ error: "That roll number is already in use." }, { status: 409 });
  await enqueueSheetSync(id);
  return NextResponse.json({ ok: true, message: "Student updated." });
}

// Admin only. Deletes the auth user, which cascades to the profile and invitations.
export async function DELETE(req: Request) {
  const staff = await getProfile();
  if (!staff || staff.role !== "admin") return NextResponse.json({ error: "Only the Admin can delete accounts." }, { status: 403 });

  const id = new URL(req.url).searchParams.get("id") ?? "";
  const db = supabaseAdmin();
  const { data: target } = await db.from("profiles").select("role").eq("id", id).maybeSingle();
  if (!target || target.role !== "student") return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const { error } = await db.auth.admin.deleteUser(id);
  if (error) return NextResponse.json({ error: "Could not delete the account." }, { status: 500 });
  return NextResponse.json({ ok: true, message: "Account deleted." });
}

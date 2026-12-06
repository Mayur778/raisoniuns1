import { generateToken } from "./tokens";
import { supabaseAdmin } from "./supabase/admin";
import { sendEmail, escapeHtml } from "./email";

const INVITE_DAYS = 7;

export async function revokeInvitations(profileId: string) {
  await supabaseAdmin()
    .from("invitations")
    .update({ revoked_at: new Date().toISOString() })
    .eq("profile_id", profileId)
    .is("used_at", null)
    .is("revoked_at", null);
}

// Revokes older unused links, creates a new hashed token, and emails the raw token.
export async function issueInvitation(profileId: string, createdBy: string) {
  const db = supabaseAdmin();
  const { data: profile } = await db
    .from("profiles")
    .select("id, email, full_name, status")
    .eq("id", profileId)
    .maybeSingle();

  if (!profile) throw new Error("Student not found");
  if (profile.status === "active") throw new Error("This account is already active");

  await revokeInvitations(profileId);

  const { raw, hash } = generateToken();
  const expiresAt = new Date(Date.now() + INVITE_DAYS * 86400000).toISOString();

  const { error } = await db.from("invitations").insert({
    profile_id: profileId,
    email: profile.email,
    token_hash: hash,
    expires_at: expiresAt,
    created_by: createdBy,
  });
  if (error) throw new Error("Could not create the invitation");

  const link = `${process.env.APP_URL}/activate?token=${raw}`;
  await sendEmail(
    "invite",
    profile.email,
    "You're invited to Raisoniuns",
    `<p>Hi ${escapeHtml(profile.full_name)},</p>
     <p>Your Raisoniuns account for FY B.Sc. AIML is ready. Create your password using the link below. The link expires in ${INVITE_DAYS} days.</p>
     <p><a href="${link}">Activate my account</a></p>
     <p>If you did not expect this email, you can ignore it.</p>`
  );
  return { expiresAt };
}

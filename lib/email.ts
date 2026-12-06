import { Resend } from "resend";
import { supabaseAdmin } from "./supabase/admin";

export function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" } as Record<string, string>)[c]
  );
}

// Every send is logged. A failed send throws, so callers never report success falsely.
export async function sendEmail(kind: "invite" | "reset", to: string, subject: string, html: string) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { data, error } = await resend.emails.send({
    from: process.env.EMAIL_FROM!,
    to,
    subject,
    html,
  });

  await supabaseAdmin().from("email_log").insert({
    to_email: to,
    kind,
    provider_id: data?.id ?? null,
    status: error ? "failed" : "sent",
    error: error?.message ?? null,
  });

  if (error) throw new Error("The email could not be sent.");
  return data?.id;
}

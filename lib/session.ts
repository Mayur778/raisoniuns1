import { redirect } from "next/navigation";
import { supabaseServer } from "./supabase/server";
import { supabaseAdmin } from "./supabase/admin";

export type Role = "admin" | "cr" | "student";
export type Profile = {
  id: string;
  full_name: string;
  roll_number: string;
  email: string;
  role: Role;
  status: string;
};

// Returns the signed-in, ACTIVE profile or null. Pending and deactivated accounts get null.
export async function getProfile(): Promise<Profile | null> {
  const {
    data: { user },
  } = await supabaseServer().auth.getUser();
  if (!user) return null;

  const { data } = await supabaseAdmin()
    .from("profiles")
    .select("id, full_name, roll_number, email, role, status")
    .eq("id", user.id)
    .maybeSingle();

  if (!data || data.status !== "active") return null;
  return data as Profile;
}

export async function requireRole(roles: Role[]): Promise<Profile> {
  const p = await getProfile();
  if (!p) redirect("/login");
  if (!roles.includes(p.role)) redirect("/dashboard");
  return p;
}

export const isStaff = (role: Role) => role === "admin" || role === "cr";

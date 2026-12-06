import { NextResponse } from "next/server";
import { getProfile } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SECTIONS } from "@/lib/sections";
import { BUCKET } from "@/lib/storage";

// Any active portal user can download. Links expire after 5 minutes.
export async function GET(req: Request) {
  const p = await getProfile();
  if (!p) return NextResponse.json({ error: "Please log in." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind") ?? "";
  const id = searchParams.get("id") ?? "";
  const section = SECTIONS[kind];
  if (!section?.fileBased || !/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const db = supabaseAdmin();
  const { data: row } = await db.from(section.table).select("file_path").eq("id", id).maybeSingle();
  if (!row?.file_path) return NextResponse.json({ error: "File not found." }, { status: 404 });

  const { data, error } = await db.storage.from(BUCKET).createSignedUrl(row.file_path, 300, { download: true });
  if (error || !data) return NextResponse.json({ error: "Could not open the file." }, { status: 500 });
  return NextResponse.redirect(data.signedUrl);
}

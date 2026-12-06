import { NextResponse } from "next/server";
import { getProfile, isStaff } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SECTIONS } from "@/lib/sections";
import { ALLOWED_MIME, BUCKET, MAX_UPLOAD_BYTES } from "@/lib/storage";

export async function POST(req: Request) {
  const p = await getProfile();
  if (!p || !isStaff(p.role)) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const form = await req.formData();
  const kind = String(form.get("kind") ?? "");
  const section = SECTIONS[kind];
  if (!section || !section.fileBased) return NextResponse.json({ error: "Unknown upload type." }, { status: 400 });

  const title = String(form.get("title") ?? "").trim();
  if (!title) return NextResponse.json({ error: "Title is required." }, { status: 400 });

  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  }
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: "File is larger than 15 MB." }, { status: 413 });
  const mime = file.type;
  if (!ALLOWED_MIME[mime]) return NextResponse.json({ error: "This file type is not allowed." }, { status: 415 });

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
  const path = `${kind}/${crypto.randomUUID()}-${safeName}`;
  const db = supabaseAdmin();

  const { error: upErr } = await db.storage
    .from(BUCKET)
    .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: mime, upsert: false });
  if (upErr) return NextResponse.json({ error: "Upload failed. Try again." }, { status: 500 });

  const row: Record<string, unknown> = {
    title,
    subject: String(form.get("subject") ?? "").trim() || null,
    unit: String(form.get("unit") ?? "").trim() || null,
    file_path: path,
    file_type: mime,
    [section.authorColumn!]: p.id,
  };
  if (kind === "materials") row.description = String(form.get("description") ?? "").trim() || null;

  const { error } = await db.from(section.table).insert(row);
  if (error) {
    await db.storage.from(BUCKET).remove([path]); // roll back the orphaned file
    return NextResponse.json({ error: "Could not save the item." }, { status: 500 });
  }
  return NextResponse.json({ ok: true }, { status: 201 });
}

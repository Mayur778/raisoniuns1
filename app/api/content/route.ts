import { NextResponse } from "next/server";
import { getProfile, isStaff } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { SECTIONS, type Section } from "@/lib/sections";
import { BUCKET } from "@/lib/storage";

// Keeps only whitelisted fields and checks their types. Rejects anything else.
function clean(section: Section, data: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const f of section.fields) {
    if (f.type === "file") continue;
    const v = data[f.name];
    if (f.type === "checkbox") {
      out[f.name] = Boolean(v);
      continue;
    }
    if (f.type === "number") {
      const n = Number(v);
      if (!Number.isInteger(n) || (f.min !== undefined && n < f.min) || (f.max !== undefined && n > f.max)) {
        throw new Error(`${f.label} is invalid`);
      }
      out[f.name] = n;
      continue;
    }
    if (f.type === "select") {
      if (v != null && v !== "" && !f.options?.includes(String(v))) throw new Error(`${f.label} is invalid`);
      out[f.name] = v ? String(v) : null;
      continue;
    }
    const s = v == null ? "" : String(v).trim();
    if (f.required && !s) throw new Error(`${f.label} is required`);
    if (s.length > 5000) throw new Error(`${f.label} is too long`);
    out[f.name] = s || null;
  }
  return out;
}

export async function POST(req: Request) {
  const p = await getProfile();
  if (!p || !isStaff(p.role)) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const body: any = await req.json().catch(() => null);
  const section = SECTIONS[body?.section];
  if (!section) return NextResponse.json({ error: "Unknown section." }, { status: 404 });

  const db = supabaseAdmin();
  try {
    if (body.action === "create") {
      if (section.fileBased) {
        return NextResponse.json({ error: "Upload files with the upload form." }, { status: 400 });
      }
      const row = clean(section, body.data ?? {});
      if (section.authorColumn) row[section.authorColumn] = p.id;
      const { error } = await db.from(section.table).insert(row);
      if (error) throw new Error("Could not save.");
    } else if (body.action === "update") {
      if (!body.id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
      const row = clean(section, body.data ?? {});
      const { error } = await db.from(section.table).update(row).eq("id", body.id);
      if (error) throw new Error("Could not save.");
    } else if (body.action === "delete") {
      if (!body.id) return NextResponse.json({ error: "Missing id." }, { status: 400 });
      const { data: row } = await db.from(section.table).select("file_path").eq("id", body.id).maybeSingle();
      if (section.fileBased && row?.file_path) {
        await db.storage.from(BUCKET).remove([row.file_path]);
      }
      const { error } = await db.from(section.table).delete().eq("id", body.id);
      if (error) throw new Error("Could not delete.");
    } else {
      return NextResponse.json({ error: "Invalid action." }, { status: 400 });
    }
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Request failed." }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

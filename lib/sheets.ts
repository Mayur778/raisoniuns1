import { google } from "googleapis";
import { supabaseAdmin } from "./supabase/admin";

// Sheets is a mirror. The database is the source of truth. Failures are queued and retried.
export async function enqueueSheetSync(profileId: string) {
  await supabaseAdmin().from("sheets_sync_queue").insert({ profile_id: profileId });
}

function sheetsClient() {
  const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: (process.env.GOOGLE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}

// Sheet tab "Students": A Name | B Roll No | C Email | D Account | E Invitation | F Registered
export async function upsertStudentRow(row: {
  name: string;
  roll: string;
  email: string;
  account: string;
  invitation: string;
  registered: string;
}) {
  const sheets = sheetsClient();
  const spreadsheetId = process.env.GOOGLE_SHEET_ID!;
  const values = [[row.name, row.roll, row.email, row.account, row.invitation, row.registered]];

  const { data } = await sheets.spreadsheets.values.get({ spreadsheetId, range: "Students!A:F" });
  const rows = data.values ?? [];
  const idx = rows.findIndex((r, i) => i > 0 && (r[2] ?? "").toString().toLowerCase() === row.email);

  if (idx > 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `Students!A${idx + 1}:F${idx + 1}`,
      valueInputOption: "RAW",
      requestBody: { values },
    });
  } else {
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Students!A:F",
      valueInputOption: "RAW",
      requestBody: { values },
    });
  }
}

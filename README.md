# Raisoniuns: GH Raisoni FY B.Sc. AIML Division Portal

A division portal with invitation-only student accounts, role-based dashboards for
Students, CRs and Admins, study materials, diagrams, timetable, notices, academic
activities, password reset by email, and Google Sheets mirroring.

## Features
- Students cannot self-register. Admin or CR adds a student, and an invitation email is sent.
- Invitations: hashed single-use tokens, 7-day expiry, resend, revoke, and regenerate.
- Activation: the student sets a password. The account becomes active only after that.
- Login, logout, and protected routes by role (Admin, CR, Student).
- Forgot password: hashed single-use tokens, 30-minute expiry, rate limited, and a delivery log.
- Materials and diagrams: private storage, signed download links that expire after 5 minutes.
- Timetable, notices, and activities: staff create, edit and delete. Students read.
- Google Sheets mirror with a retry queue. The site keeps working if Sheets is down.

## Setup

### 1. Supabase
1. Create a project at supabase.com.
2. Authentication → Providers → Email: keep enabled. Authentication → Sign In / Providers settings:
   turn OFF "Allow new users to sign up" so the public cannot create accounts.
3. SQL Editor: run `supabase/migrations/001_schema.sql`, then `supabase/migrations/002_rls.sql`.
4. Create the first Admin. Add a user in Authentication → Users (Add user → Create new user,
   tick "Auto Confirm User", set an email and password). Then run this in SQL Editor, replacing the values:

   ```sql
   insert into profiles (id, full_name, roll_number, email, role, status, activated_at)
   values ('<auth user id from Authentication → Users>', 'Your Name', 'ADMIN-01',
           'you@example.com', 'admin', 'active', now());
   ```
5. To make a CR, create a student through the portal, then run:
   `update profiles set role = 'cr' where email = 'cr@example.com';`

### 2. Email (Resend)
1. Create an account at resend.com and verify your sending domain by adding the SPF, DKIM
   and DMARC DNS records Resend shows you.
2. Create an API key. Put it in `RESEND_API_KEY`. Set `EMAIL_FROM` to an address on your verified domain.

### 3. Google Sheets (optional, the site works without it)
1. In Google Cloud, create a project and enable the Google Sheets API.
2. Create a service account and generate a JSON key. Copy `client_email` into
   `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `private_key` into `GOOGLE_PRIVATE_KEY`
   (keep the \n characters).
3. Create a Google Sheet with a tab named `Students` and the header row:
   `Name | Roll No | Email | Account | Invitation | Registered`.
4. Share the sheet with the service account email (Editor). Put the sheet ID from its URL in `GOOGLE_SHEET_ID`.

### 4. Environment variables
Copy `.env.example` to `.env.local` locally, or add the same variables in Vercel → Project → Settings → Environment Variables.
Generate `CRON_SECRET` with `openssl rand -hex 32`. Set `APP_URL` to your live domain.

### 5. Run locally
```
npm install
npm run dev
```
Open http://localhost:3000.

### 6. Deploy
Import the GitHub repository into Vercel, add the environment variables, and deploy.
`vercel.json` schedules the Sheets sync every 10 minutes using `CRON_SECRET`.
Update the Supabase Auth redirect URLs if you use them, and set `APP_URL` to the deployed URL.

## Testing checklist
Run these by hand against real services. The code has not been executed end to end yet.
- [ ] Admin adds a student → invitation email arrives → link opens the activate page → password saved → student logs in.
- [ ] Opening the same invitation link again shows "already used". An expired or revoked link shows its own message.
- [ ] Resend invite and revoke invite work from the student list.
- [ ] Forgot password sends an email to a student and an admin. The link works once and expires after 30 minutes.
- [ ] A student opening /manage/students or posting to /api/content is refused.
- [ ] A CR can add students and publish content, but cannot deactivate or delete students.
- [ ] Upload a PDF to materials and download it through the link. Upload a file over 15 MB and confirm it is refused.
- [ ] Layout checked at phone width. The nav scrolls horizontally, and the page has no sideways scroll.

## Known gaps (to complete before launch)
- PWA icons and splash screens: `public/icons/` needs your artwork. The manifest is set up but has no icon entries yet.
- Rate limiting on forgot-password is per email in the database. It does not limit by IP.
- Sessions are not force-logged-out after a password reset.
- Sheets sync is a one-way mirror (database → sheet). Edits made directly in the sheet are not pulled back.
- No automated test suite. Only the manual checklist above.

## Security notes
- `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `GOOGLE_PRIVATE_KEY` and `CRON_SECRET` must never be committed or prefixed with `NEXT_PUBLIC_`.
- Only SHA-256 hashes of invitation and reset tokens are stored.
- The forgot-password endpoint returns the same message for known and unknown emails. If the email send fails, it returns an error, which can reveal that an account exists. Accept this trade-off or change the endpoint.

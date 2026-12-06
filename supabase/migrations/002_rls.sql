-- Defense in depth. The app's server routes use the service role, which bypasses RLS.
-- Browser clients using the anon key can only read the content tables and their own profile.

create policy "read own profile" on profiles
  for select to authenticated using (id = auth.uid());

create policy "read notices" on notices for select to authenticated using (true);
create policy "read activities" on activities for select to authenticated using (true);
create policy "read timetable" on timetable_entries for select to authenticated using (true);
create policy "read materials" on materials for select to authenticated using (true);
create policy "read diagrams" on diagrams for select to authenticated using (true);

-- invitations, password_resets, email_log, sheets_sync_queue: no policies,
-- so only the service role can touch them.

-- Private storage bucket for PDFs, PPTs, documents and diagram images.
insert into storage.buckets (id, name, public)
values ('raisoniuns-files', 'raisoniuns-files', false)
on conflict (id) do nothing;

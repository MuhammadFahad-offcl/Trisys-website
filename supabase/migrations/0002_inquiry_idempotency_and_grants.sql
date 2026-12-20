-- 1. Idempotency (owner decision Q14). The form sends one UUID per submission, so a
--    double click or a network retry never creates a second row or second emails.
--    Nullable: rows entered by hand in Studio have no key.
-- 2. Explicit table privileges. Supabase is removing the automatic grants on new
--    tables, so the service role needs its own. The anon and authenticated roles
--    lose theirs: they are refused outright, not only filtered by RLS.
--
-- To reverse:
--   alter table public.inquiries drop column idempotency_key;
--   grant all on table public.inquiries to anon, authenticated;

alter table public.inquiries
  add column idempotency_key uuid unique;

revoke all on table public.inquiries from anon, authenticated;
grant select, insert, update, delete on table public.inquiries to service_role;

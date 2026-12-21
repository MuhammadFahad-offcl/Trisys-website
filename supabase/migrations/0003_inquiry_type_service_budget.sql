-- Inquiry form matches the one on intelliov.com (owner request, 21 December 2026):
--   1. inquiry_type: "What can we help with?" (general question, quotation, consultation)
--   2. service: optional, which TRISYS service the visitor is interested in
--   3. budget_timeline now holds a plain budget range. The column keeps its name so nothing
--      else has to change. Rows saved before this migration keep their old values, so the
--      new check accepts both the old and the new ones.
--
-- Run it in the Supabase SQL Editor BEFORE the new form goes live (docs/DEPLOYMENT.md, step 2 of the Supabase setup).
-- The old site keeps working while this runs: both new columns are nullable.
--
-- To reverse (only while no row uses a new value):
--   alter table public.inquiries drop column inquiry_type, drop column service;
--   alter table public.inquiries drop constraint inquiries_budget_timeline_check;
--   alter table public.inquiries add constraint inquiries_budget_timeline_check
--     check (budget_timeline in ('15k-30k-4w','30k-60k-6w','60k-plus-8w','unsure'));

alter table public.inquiries
  add column inquiry_type text
    check (inquiry_type in ('general','quotation','consultation')),
  add column service text
    check (service in ('rag-chatbots','llm-applications','ai-agents','other'));

alter table public.inquiries
  drop constraint inquiries_budget_timeline_check;

alter table public.inquiries
  add constraint inquiries_budget_timeline_check
  check (budget_timeline in (
    'under-5k','5k-15k','15k-50k','50k-plus','unsure',
    '15k-30k-4w','30k-60k-6w','60k-plus-8w'
  ));

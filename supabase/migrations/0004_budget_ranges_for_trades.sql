-- New budget ranges in the inquiry form (owner request, 24 December 2026):
--   under-1500, 1500-5000, 5000-15000, 15000-plus, unsure
-- Rows saved before this migration keep their old values, so the new check accepts the
-- values of the first form (0001), of the second (0003) and the new ones.
--
-- Run it in the Supabase SQL Editor BEFORE the new form goes live, that is before the pull
-- request is merged (docs/DEPLOYMENT.md, step 2 of the Supabase setup). Without it the
-- database refuses every inquiry that has one of the new ranges.
-- The old site keeps working after this has run: all of its values are still accepted.
--
-- To reverse (only while no row uses a new value):
--   alter table public.inquiries drop constraint inquiries_budget_timeline_check;
--   alter table public.inquiries add constraint inquiries_budget_timeline_check
--     check (budget_timeline in (
--       'under-5k','5k-15k','15k-50k','50k-plus','unsure',
--       '15k-30k-4w','30k-60k-6w','60k-plus-8w'
--     ));

-- One statement, so that the table is never without the check.
alter table public.inquiries
  drop constraint inquiries_budget_timeline_check,
  add constraint inquiries_budget_timeline_check
  check (budget_timeline in (
    'under-1500','1500-5000','5000-15000','15000-plus','unsure',
    'under-5k','5k-15k','15k-50k','50k-plus',
    '15k-30k-4w','30k-60k-6w','60k-plus-8w'
  ));

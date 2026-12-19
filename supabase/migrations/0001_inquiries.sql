-- TRISYS website: inbound inquiries table
-- Only the server (service role) may read or write. RLS is on with no policies.

create type public.inquiry_status as enum
  ('new','contacted','qualified','meeting_booked','proposal_sent','won','lost','spam');

create table public.inquiries (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  full_name        text not null check (char_length(full_name) between 2 and 120),
  work_email       text not null check (char_length(work_email) <= 254),
  company          text check (char_length(company) <= 200),
  budget_timeline  text check (budget_timeline in ('15k-30k-4w','30k-60k-6w','60k-plus-8w','unsure')),
  problem          text not null check (char_length(problem) between 20 and 4000),
  consent          boolean not null check (consent = true),
  consent_at       timestamptz not null default now(),
  utm_source       text,
  utm_medium       text,
  utm_campaign     text,
  utm_content      text,
  referrer         text,
  landing_path     text,
  country          text,
  ip_hash          text,
  user_agent       text,
  status           public.inquiry_status not null default 'new',
  assigned_to      text,
  notes            text,
  updated_at       timestamptz not null default now()
);

create index inquiries_created_at_idx on public.inquiries (created_at desc);
create index inquiries_status_idx     on public.inquiries (status);
create index inquiries_ip_recent_idx  on public.inquiries (ip_hash, created_at desc);

alter table public.inquiries enable row level security;
-- Intentionally no policies: anon and authenticated roles get no access.

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger inquiries_touch_updated_at
before update on public.inquiries
for each row execute function public.touch_updated_at();

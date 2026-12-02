-- Storage for the website content ("cms") and admin logins ("auth"), one JSON document per row.
-- Created by `npm run db:import`; kept here for reference.
create table if not exists app_documents (
  key        text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

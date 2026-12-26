-- Abonnements aux rappels. Aucun objectif, aucun nom : seulement l'adresse de notification et les heures.
create table public.rappels_abonnes (
  endpoint text primary key,
  heures text[] not null,
  zone text not null,
  dernier timestamptz,
  essai timestamptz,
  cree timestamptz not null default now()
);
-- Clé qui signe les notifications, créée par la fonction à son premier appel.
create table public.rappels_cle (
  id int primary key check (id = 1),
  publique text not null,
  privee jsonb not null
);
-- Lecture et écriture réservées à la fonction.
alter table public.rappels_abonnes enable row level security;
alter table public.rappels_cle enable row level security;
revoke all on public.rappels_abonnes, public.rappels_cle from anon, authenticated;
grant select, insert, update, delete on public.rappels_abonnes, public.rappels_cle to service_role;

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- 22.12.2026: some places have only an approximate OpenStreetMap point (street, mall or park centre).
-- The point is used for the "קרוב אליי" distance, and navigation uses nav_address.
alter table public.places add column if not exists nav_by_address boolean not null default false;
comment on column public.places.nav_by_address is 'true = lat/lng is only an approximate OpenStreetMap point used for distance; navigation uses nav_address (22.12.2026)';

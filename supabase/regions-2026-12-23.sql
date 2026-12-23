-- אזורים (Milestone 14, 23.12.2026). כרטיס יומי אחד לכל אזור, במקום אחד לכל הארץ.
-- להריץ פעם אחת, לפני שהקוד החדש עולה לאוויר. הקוד הישן ממשיך לעבוד: ברירת המחדל היא 'south'.
begin;

alter table public.daily_cards add column region text not null default 'south'
  constraint daily_cards_region_check check (region in ('north', 'haifa', 'center', 'jerusalem', 'south', 'desert'));
alter table public.daily_cards drop constraint daily_cards_pkey;
alter table public.daily_cards add constraint daily_cards_pkey primary key (card_date, region);

alter table public.places drop constraint places_area_check;
alter table public.places add constraint places_area_check check (area in (
  'ashdod', 'nitzanim', 'ashkelon', 'beer_sheva', 'latrun', 'gedera', 'negev',
  'kinneret_golan', 'upper_galilee', 'valleys'));

commit;

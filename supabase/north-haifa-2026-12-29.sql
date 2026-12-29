-- 43 מקומות חדשים בצפון ובחיפה (29.12.2026, F63). שלב 2: אזור חדש, הגליל המערבי, ותג חדש, טייק אוויי.
-- את המקומות עצמם מוסיפים בשלב 3, מוסתרים (is_blocked = true), אחרי אישור של Max.
begin;

alter table public.places drop constraint places_area_check;
alter table public.places add constraint places_area_check check (area in ('ashdod','nitzanim','ashkelon','beer_sheva','latrun','gedera','negev','kinneret_golan','upper_galilee','valleys','tel_aviv','sharon','rehovot','jerusalem','judean_hills','shfela','dead_sea','negev_highlands','eilat_arava','haifa_city','carmel','carmel_coast','western_galilee'));

alter table public.places drop constraint places_tags_check;
alter table public.places add constraint places_tags_check
  check (tags <@ array['family','free','accessible',
    'food_meat','food_fish','food_cafe','food_world','food_special','kosher','takeaway']::text[]);

commit;

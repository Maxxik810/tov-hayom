-- 17.12.2026: the Negev area for 6 new nature places (Besor, Be'eri badlands, Yatir; Lahav dropped 17.12: main road closed).
-- Run once, in the Supabase SQL editor, only after Max approves step 2.
-- Rows approved by Max on 17.12.2026 (step 2 table). Coordinates checked against OpenStreetMap; forests use an entry point.
begin;

alter table places drop constraint places_area_check;
alter table places add constraint places_area_check
  check (area in ('ashdod','nitzanim','ashkelon','beer_sheva','latrun','gedera','negev'));

-- 6 nature places, checked on 17.12.2026. Inserted BLOCKED (Max 17.12); unblock in step 4 after images + merge. Open areas have no hours (product-10 open-area rule).
insert into places (name, category, area, nav_address, lat, lng, verification_level, last_verified_at, verification_source, source_url, is_blocked, opening_hours, image_file, tags, open_days)
select * from (values
  ('גן לאומי הבשור', 'nature_parks', 'negev', 'גן לאומי הבשור', 31.308390, 34.489593, 'verified', '2026-12-17'::date, 'אתר רשות הטבע והגנים', 'https://www.parks.org.il/reserve-park/%D7%92%D7%9F-%D7%9C%D7%90%D7%95%D7%9E%D7%99-%D7%94%D7%91%D7%A9%D7%95%D7%A8-%D7%A4%D7%90%D7%A8%D7%A7-%D7%90%D7%A9%D7%9B%D7%95%D7%9C/', true, 'שעון חורף: א''-ה'' ושבת 08:00-16:00, ו'' וערבי חג 08:00-15:00. הכניסה נסגרת שעה לפני. מבוגר 24 ש"ח, ילד 10 ש"ח. מומלץ להירשם מראש', 'besor-national-park-nature.jpg', '{}'::text[], array[0,1,2,3,4,5,6]::smallint[]),
  ('שמורת הבתרונות ביער בארי', 'nature_parks', 'negev', 'מצפור הבתרונות, יער בארי', 31.440527, 34.469776, 'verified', '2026-12-17'::date, 'אתר קק"ל', 'https://www.kkl.org.il/travel/beeri_forest/', true, 'שטח פתוח, בלי שעות', 'beeri-badlands-nature.jpg', array['free']::text[], array[0,1,2,3,4,5,6]::smallint[]),
  ('יער יתיר', 'nature_parks', 'negev', 'בית היערן, יער יתיר', 31.337546, 35.034093, 'verified', '2026-12-17'::date, 'אתר קק"ל', 'https://kkl-jnf.org/tourism-and-recreation/camping-picnic-sites/recreation_areas_barbecue_2022/south/parking_lot_yatir/', true, 'שטח פתוח, בלי שעות', 'yatir-forest-nature.jpg', '{}'::text[], array[0,1,2,3,4,5,6]::smallint[]),
  ('גבעה 69 ביער חסה', 'nature_parks', 'ashdod', 'חניון גבעה 69', 31.725685, 34.650042, 'verified', '2026-12-17'::date, 'אתר קק"ל', 'https://www.kkl.org.il/travel/parking_lot_69/', true, 'שטח פתוח, בלי שעות', 'givat-69-hasa-forest-nature.jpg', array['free']::text[], array[0,1,2,3,4,5,6]::smallint[]),
  ('פארק לכיש, טיילת חי-לכיש', 'nature_parks', 'ashdod', 'פינת החי פארק לכיש', 31.816471, 34.649570, 'verified', '2026-12-17'::date, 'אתר התיירות של עיריית אשדוד', 'https://visit.ashdod.muni.il/events/%d7%9e%d7%94-%d7%a2%d7%95%d7%a9%d7%99%d7%9d-%d7%91%d7%90%d7%a9%d7%93%d7%95%d7%93-%d7%a9%d7%90%d7%9c%d7%95%d7%aa-%d7%95%d7%aa%d7%a9%d7%95%d7%91%d7%95%d7%aa/', true, 'כל יום 06:00-23:00, כניסה חופשית', 'lachish-park-nature.jpg', array['free','family','accessible']::text[], array[0,1,2,3,4,5,6]::smallint[]),
  ('גבעת יונה', 'nature_parks', 'ashdod', 'גבעת יונה, אשדוד', 31.813906, 34.646934, 'verified', '2026-12-17'::date, 'אתר התיירות של עיריית אשדוד', 'https://visit.ashdod.muni.il/sites-and-beaches/%d7%92%d7%91%d7%a2%d7%aa-%d7%99%d7%95%d7%a0%d7%94/', true, 'שטח פתוח, בלי שעות', 'givat-yona-ashdod-nature.jpg', '{}'::text[], array[0,1,2,3,4,5,6]::smallint[])
) as v(name, category, area, nav_address, lat, lng, verification_level, last_verified_at, verification_source, source_url, is_blocked, opening_hours, image_file, tags, open_days)
where not exists (select 1 from places p where p.name = v.name);

commit;

-- 17.12.2026 step 3: photos for 5 places (Azrikam stays without a photo for now).
-- Safe to re-run: sets the file only where it is still empty.
update places set image_file = v.f from (values
  ('גן לאומי הבשור', 'besor-national-park-nature.jpg'),
  ('שמורת הבתרונות ביער בארי', 'beeri-badlands-nature.jpg'),
  ('יער יתיר', 'yatir-forest-nature.jpg'),
  ('גבעה 69 ביער חסה', 'givat-69-hasa-forest-nature.jpg'),
  ('גבעת יונה', 'givat-yona-ashdod-nature.jpg')
) as v(n, f) where places.name = v.n and places.image_file is null;

-- 17.12.2026 later: Azrikam forest replaced by Lachish Park (Max). Official hours 06:00-23:00 on visit.ashdod, so no exception needed.
-- Safe to re-run.
delete from places where name = 'יער עזריקם' and is_blocked = true;
-- 18.12.2026: Lachish Park point from Max's Waze link "פינת החי פארק לכיש" (about 24 m from the old point).
update places set nav_address = 'פינת החי פארק לכיש', lat = 31.816471, lng = 34.649570 where name = 'פארק לכיש, טיילת חי-לכיש';

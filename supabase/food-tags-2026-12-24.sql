-- Food type and kosher tags (24.12.2026, F52). The table was approved by Max on 24.12.2026.
-- A tag is written only from the official site or menu. No information, no tag.
begin;
alter table public.places drop constraint places_tags_check;
alter table public.places add constraint places_tags_check
  check (tags <@ array['family','free','accessible',
    'food_meat','food_fish','food_cafe','food_world','food_special','kosher']::text[]);
-- אווז הזהב instead of בוצ'רי: the site of בוצ'רי does not open since 24.12.2026. It is blocked, not deleted.
insert into public.places (name, category, area, nav_address, nav_by_address, lat, lng, verification_level, last_verified_at, verification_source, source_url, is_blocked, opening_hours, image_file, tags, open_days)
select 'אווז הזהב', 'food', 'beer_sheva', 'אליהו נאוי 24, מרכז ביג, באר שבע', true, 31.24336, 34.81178, 'verified', date '2026-12-24',
  'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://www.avaz-hazahav.co.il/', false,
  'א''-ה'' 11:00-23:00, ו'' 11:00-14:30. מוצאי שבת: חצי שעה אחרי צאת השבת עד 24:00. כשר', 'avaz-hazahav-food.jpg', '{}', '{0,1,2,3,4,5}'
where not exists (select 1 from public.places where name = 'אווז הזהב');
update public.places set is_blocked = true where name = 'בוצ''רי' and category = 'food';
update public.places p set tags = v.tags
from (values
  ('גליתא, חוות השוקולד', array['food_cafe','food_special','kosher']::text[]),
  ('גרקו ביץ'' אילת', array['food_world']::text[]),
  ('טאיזו', array['food_world']::text[]),
  ('מינאטו קיסריה', array['food_world']::text[]),
  ('בלקאאוט, מסעדת החושך', array['food_special','kosher']::text[]),
  ('בנדיקט שרונה', array['food_cafe']::text[]),
  ('ג''וזף רימון', array['food_meat','kosher']::text[]),
  ('ג''ירף חיפה', array['food_world']::text[]),
  ('גוז'' ודניאל', array['food_meat']::text[]),
  ('גשן', array['food_meat','kosher']::text[]),
  ('דה קרינה, בית שוקולד', array['food_cafe','food_special','kosher']::text[]),
  ('דוניה רוסה', array['food_meat','food_world']::text[]),
  ('הזקן והים, נמל יפו', array['food_fish']::text[]),
  ('החבית', array['food_meat','food_cafe']::text[]),
  ('הלנה בנמל', array['food_fish']::text[]),
  ('המפלט האחרון', array['food_meat','food_fish']::text[]),
  ('טנדורי תל אביב', array['food_world']::text[]),
  ('כרמא, עין כרם', array['food_world']::text[]),
  ('מגדלנה', array['food_meat','food_fish']::text[]),
  ('מסעדת הבוקרים', array['food_meat','kosher']::text[]),
  ('מסעדת היקב, יקב תשבי', array['food_special','kosher']::text[]),
  ('פונדק נאות סמדר', array['food_cafe']::text[]),
  ('שיאן', array['food_world','food_special','kosher']::text[]),
  ('אברטו', array['food_meat','food_fish']::text[]),
  ('ארומה ביג גדרה', array['food_cafe','kosher']::text[]),
  ('אווז הזהב', array['food_meat','kosher']::text[]),
  ('ג''פניקה סטאר סנטר', array['food_world']::text[]),
  ('גומבה יס פלאנט', array['food_world']::text[]),
  ('לינדה', array['food_meat','food_fish']::text[]),
  ('ניסו הדייג', array['food_fish','kosher']::text[]),
  ('פסקדו', array['food_fish','kosher']::text[]),
  ('קו תאי', array['food_world','kosher']::text[]),
  ('קפה ליון גן העיר', array['food_cafe']::text[]),
  ('קפה ליון מרינה אשקלון', array['food_cafe']::text[]),
  ('קפה קפה גדרה', array['food_cafe','kosher']::text[])
) as v(name, tags)
where p.name = v.name and p.category = 'food';
-- Stops everything when not exactly 35 open food places have a type
do $$ begin
  if (select count(*) from public.places where category = 'food' and not is_blocked and tags && array['food_meat','food_fish','food_cafe','food_world','food_special']) <> 35
  then raise exception 'expected 35 food places with a type'; end if;
end $$;
commit;
-- Minato Caesarea: the word "kosher" was taken off its hours on 24.12.2026. Its site says so only for Herzliya.

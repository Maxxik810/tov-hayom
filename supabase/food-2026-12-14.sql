-- Milestone 8 (14.12.2026): the food category, the Gedera area and 12 verified food places.
-- Run once, in the Supabase SQL editor, only after Max approves the merge.
-- Food places show in the chat and in the shelf filter, never as the daily card (lib/daily.js).
begin;

alter table places drop constraint places_category_check;
alter table places add constraint places_category_check
  check (category in ('museums','nature_parks','theaters','heritage_sites','leisure','food'));

alter table places drop constraint places_area_check;
alter table places add constraint places_area_check
  check (area in ('ashdod','nitzanim','ashkelon','beer_sheva','latrun','gedera'));

-- Hours and addresses checked on 14.12.2026 against each official site
insert into places (name, category, area, nav_address, verification_level, last_verified_at, verification_source, source_url, is_blocked, opening_hours, image_file)
select * from (values
  ('פסקדו', 'food', 'ashdod', 'מרטין בובר 1, אשדוד', 'verified', '2026-12-14'::date, 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://pescado.co.il/', false, 'א''-ה'' 12:00-16:00 ו-18:00-22:30. מוצאי שבת: שעה וחצי אחרי צאת השבת עד 23:00. כשר', 'pescado-ashdod-food.jpg'),
  ('קפה ליון גן העיר', 'food', 'ashdod', 'הגדוד העברי, גן העיר, אשדוד', 'verified', '2026-12-14'::date, 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://www.lyon.co.il/', false, 'א''-ה'' 08:00-23:30, ו'' 08:00-14:00. מוצאי שבת: שעה אחרי צאת השבת עד 24:00', 'cafe-lyon-ashdod-food.jpg'),
  ('ג''פניקה סטאר סנטר', 'food', 'ashdod', 'ז''בוטינסקי 43, אשדוד', 'verified', '2026-12-14'::date, 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://japanika.net/branches', false, 'א''-שבת 11:30-00:00', 'japanika-ashdod-food.jpg'),
  ('קפה ליון מרינה אשקלון', 'food', 'ashkelon', 'הנמל 2, אשקלון', 'verified', '2026-12-14'::date, 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://www.lyon.co.il/', false, 'א''-ה'' 08:00-23:30, ו'' 08:00-14:00. מוצאי שבת: שעה אחרי צאת השבת עד 24:00', 'cafe-lyon-ashkelon-food.jpg'),
  ('לינדה', 'food', 'ashkelon', 'אבא אחימאיר 5, אשקלון', 'verified', '2026-12-14'::date, 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://lindarest.co.il/', false, 'א'' סגור, ב''-ד'' 17:00-22:30, ה'' 17:00-23:30, ו''-שבת 12:00-22:30', 'linda-ashkelon-food.jpg'),
  ('ניסו הדייג', 'food', 'ashkelon', 'בת גלים 3, מרינה אשקלון', 'verified', '2026-12-14'::date, 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://nissorest.co.il/', false, 'א''-ה'' 11:45-00:00, ו'' 11:45 עד שעה לפני כניסת השבת. מוצאי שבת: שעה אחרי צאת השבת עד 00:00. כשר', 'nisso-ashkelon-food.jpg'),
  ('בוצ''רי', 'food', 'beer_sheva', 'ההסתדרות 22, באר שבע', 'verified', '2026-12-14'::date, 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://butcheryb7.co.il/', false, 'א''-ה'' 12:00-23:30, ו'' 12:00-15:30, שבת 19:00-24:00. כשר', 'butchery-beer-sheva-food.jpg'),
  ('קו תאי', 'food', 'beer_sheva', 'סמילנסקי 23, באר שבע', 'verified', '2026-12-14'::date, 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://koh-thai.co.il/', false, 'א''-ה'' 17:00-00:00, ו'' סגור. מוצאי שבת: שעה אחרי צאת השבת עד 00:00. כשר', 'koh-thai-beer-sheva-food.jpg'),
  ('גומבה יס פלאנט', 'food', 'beer_sheva', 'ברוך קטינקא 2, באר שבע', 'verified', '2026-12-14'::date, 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://goomba.co.il/beershva', false, 'א''-ד'' 11:00-22:00, ה''-שבת 11:00-23:00', 'goomba-beer-sheva-food.jpg'),
  ('אברטו', 'food', 'gedera', 'שקביץ 5, גדרה', 'verified', '2026-12-14'::date, 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://aberto.co.il/', false, 'א''-ה'' 08:00-11:00, 12:00-23:00. ו'' 08:00-12:00, 13:00-22:30. שבת 08:00-11:00, 12:00-23:00', 'aberto-gedera-food.jpg'),
  ('קפה קפה גדרה', 'food', 'gedera', 'הבילויים 5, גדרה', 'verified', '2026-12-14'::date, 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://www.cafecafe.co.il/he/company/snifim/view/?ContentID=821', false, 'א''-ה'' 08:00-21:00, ו'' 08:00-13:30, שבת סגור. כשר', 'cafe-cafe-gedera-food.jpg'),
  ('ארומה ביג גדרה', 'food', 'gedera', 'שדרות בן גוריון 105, גדרה', 'verified', '2026-12-14'::date, 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', 'https://www.aroma.co.il/store/%D7%91%D7%99%D7%92-%D7%92%D7%93%D7%A8%D7%94/', false, 'א''-ה'' 07:00-22:00, ו'' 07:00-14:00, שבת סגור. כשר', 'aroma-gedera-food.jpg')
) as v(name, category, area, nav_address, verification_level, last_verified_at, verification_source, source_url, is_blocked, opening_hours, image_file)
where not exists (select 1 from places p where p.name = v.name);

commit;

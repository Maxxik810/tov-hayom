-- 4 מקומות אוכל מיוחדים (Milestone 14). אושרו על ידי Max ב-23.12.2026. דג על הדן ונעורה נחסמים, כי הנגישות שלהם לא כתובה באתר הרשמי.
insert into public.places (name, category, area, nav_address, nav_by_address, lat, lng, verification_level, last_verified_at, verification_source, source_url, is_blocked, opening_hours, image_file, tags, open_days)
select v.n, 'food', v.a, v.nav, v.ba, v.lat, v.lng, 'verified', date '2026-12-23', 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', v.url, true, v.h, v.img, '{}', string_to_array(v.d, ',')::smallint[] from (values
('דה קרינה, בית שוקולד','kinneret_golan','קיבוץ עין זיוון, רמת הגולן',true,33.0969,35.79905,'https://de-karina.co.il/pages/צור-קשר','ב''-ה'' 10:00-17:00, ו'' וערב חג 09:00-15:00, א'' ושבת סגור. כשר למהדרין','de-karina-food.jpg','1,2,3,4,5'),
('שיאן','jerusalem','רמב"ן 8, ירושלים',false,31.77496,35.2167,'https://www.sheyan.co.il/','א''-ה'' 12:00-23:00, ו'' סגור. מוצאי שבת: חצי שעה אחרי צאת השבת עד 23:00. כשר למהדרין','sheyan-food.jpg','0,1,2,3,4'),
('טנדורי תל אביב','tel_aviv','הרברט סמואל 76, תל אביב',false,32.07572,34.76609,'https://www.tandoori.co.il/','א''-ה'' 11:30-15:15 ו-18:00-23:00, ו'' ושבת 11:30-23:00','tandoori-food.jpg','0,1,2,3,4,5,6'),
('בלקאאוט, מסעדת החושך','tel_aviv','רציף העלייה השנייה, נמל יפו',false,32.05295,34.75035,'https://nalagaat.org.il/blackoutrestaurant/','ג'' ו-ה'' בערב, סבבים ב-18:30 וב-21:00. רק בהזמנה מראש. כשר','blackout-food.jpg','2,4')
) as v(n, a, nav, ba, lat, lng, url, h, img, d)
where not exists (select 1 from public.places p where p.name = v.n);
update public.places set is_blocked = true where category = 'food' and name in ('דג על הדן', 'נעורה');

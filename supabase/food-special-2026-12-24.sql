-- עוד 4 מקומות אוכל מיוחדים (Milestone 14). אושרו על ידי Max ב-24.12.2026. השעות, החנייה והנגישות כתובות באתרים הרשמיים.
insert into public.places (name, category, area, nav_address, nav_by_address, lat, lng, verification_level, last_verified_at, verification_source, source_url, is_blocked, opening_hours, image_file, tags, open_days)
select v.n, 'food', v.a, v.nav, v.ba, v.lat, v.lng, 'verified', date '2026-12-24', 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', v.url, true, v.h, v.img, '{}', string_to_array(v.d, ',')::smallint[] from (values
('גליתא, חוות השוקולד','kinneret_golan','קיבוץ דגניה ב''',true,32.69992,35.57471,'https://galita.co.il/contact/','א''-ה'' 10:00-16:30, ו'' וערב חג 10:00-15:30, שבת סגור. כשר למהדרין','galita-food.jpg','0,1,2,3,4,5'),
('מינאטו קיסריה','carmel_coast','תחנת דלק פז, מחלף קיסריה',false,32.47607,34.89391,'https://www.minato.co.il/contact','א''-ה'' 12:00-23:00, ו'' סגור. מוצאי שבת: שעה וחצי אחרי צאת השבת עד 23:00. כשר','minato-food.jpg','0,1,2,3,4'),
('טאיזו','tel_aviv','מנחם בגין 23, תל אביב',false,32.06385,34.77978,'https://www.taizu.co.il/מתי-ואיפה/','א''-ד'' 12:00-22:00, ה'' 12:00-15:00 ו-18:30-22:30, ו'' 12:00-15:00 ו-17:30-22:30, שבת 12:00-15:00 ו-18:30-22:00','taizu-food.jpg','0,1,2,3,4,5,6'),
('גרקו ביץ'' אילת','eilat_arava','טיילת רויאל ביץ'', אילת',true,29.5494,34.96323,'https://www.greco.co.il/restaurants/GrecoEilat','א'' סגור, ב''-שבת 12:00-23:00','greco-eilat-food.jpg','1,2,3,4,5,6')
) as v(n, a, nav, ba, lat, lng, url, h, img, d)
where not exists (select 1 from public.places p where p.name = v.n);

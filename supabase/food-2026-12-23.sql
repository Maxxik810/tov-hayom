-- 17 מקומות אוכל ב-5 אזורים (Milestone 14). אושרו על ידי Max ב-23.12.2026, אחרי בדיקת חנייה ונגישות. נכנסים חסומים, ונפתחים אחרי המיזוג.
insert into public.places (name, category, area, nav_address, nav_by_address, lat, lng, verification_level, last_verified_at, verification_source, source_url, is_blocked, opening_hours, image_file, tags, open_days)
select v.n, 'food', v.a, v.nav, v.ba, v.lat, v.lng, 'verified', date '2026-12-23', 'האתר הרשמי של המסעדה או עמוד הסניף באתר הרשת', v.url, true, v.h, v.img, '{}', string_to_array(v.d, ',')::smallint[] from (values
('מגדלנה','kinneret_golan','מתחם צומת מגדל, כביש 90, מגדל',true,32.82745,35.5117,'https://magdalena.co.il/','כל יום 12:30-16:30 ו-18:00-21:30, שעות הכניסה האחרונה','magdalena-food.jpg','0,1,2,3,4,5,6'),
('דג על הדן','upper_galilee','דג על הדן, מול קיבוץ הגושרים',false,33.23042,35.62133,'https://www.dagaldan.co.il/contact','א''-ד'' 12:00-17:00, ה'' 12:00-20:00, ו'' 12:00-21:00, שבת 12:00-18:00','dag-al-hadan-food.jpg','0,1,2,3,4,5,6'),
('מסעדת הבוקרים','kinneret_golan','מלון מרום גולן, קיבוץ מרום גולן',true,33.13162,35.77856,'https://www.meromgolantourism.co.il/habokrim-restaurant','א''-ה'' 12:30-21:00, ו'' ושבת סגור. כשר','habokrim-food.jpg','0,1,2,3,4'),
('דוניה רוסה','carmel','כפר האמנים עין הוד',false,32.70157,34.9806,'https://donarosa.co.il/','א'' סגור, ב''-ה'' 12:00-21:30, ו'' 12:00-22:00, שבת 12:00-20:30','dona-rosa-food.jpg','1,2,3,4,5,6'),
('הלנה בנמל','carmel_coast','נמל קיסריה',false,32.50172,34.89062,'https://www.hellena.co.il/','כל יום 12:00-23:00. בשעות היום הכניסה לנמל בתשלום','helena-food.jpg','0,1,2,3,4,5,6'),
('מסעדת היקב, יקב תשבי','carmel_coast','יקב תשבי, כביש 652, בנימינה',false,32.54863,34.95744,'https://www.tishbi.com/מסעדות-היקב/','א''-ה'' 08:00-15:30, ו'' 09:00-15:00, שבת סגור. כשר','tishbi-food.jpg','0,1,2,3,4,5'),
('הזקן והים, נמל יפו','tel_aviv','רציף העלייה השנייה 101, תל אביב יפו',false,32.05282,34.74983,'https://hazakenvehayam.rol.co.il/','כל יום 11:00-23:00','hazaken-vehayam-food.jpg','0,1,2,3,4,5,6'),
('בנדיקט שרונה','tel_aviv','קלמן מגן 3, תל אביב',false,32.0715,34.78653,'https://www.benedict.co.il/pages/בנדיקט-מרקט-תא','כל יום 08:00-22:00','benedict-food.jpg','0,1,2,3,4,5,6'),
('גשן','tel_aviv','נחלת בנימין 30, תל אביב',false,32.0656,34.77062,'https://goshentlv.co.il/','א''-ה'' 12:00-22:30, ו'' סגור. מוצאי שבת: שעה אחרי צאת השבת עד הלקוח האחרון. כשר','goshen-food.jpg','0,1,2,3,4'),
('גוז'' ודניאל','sharon','אנשי בראשית, מושב בני ציון',false,32.22311,34.86692,'https://goujeanddaniel.co.il/','א''-ד'' 12:00-22:30, ה'' 12:00-23:00, ו'' 12:00-16:00 ו-17:30-22:30, שבת סגור','gouje-daniel-food.jpg','0,1,2,3,4,5'),
('ג''וזף רימון','jerusalem','לונץ 4, ירושלים',false,31.78198,35.21864,'https://josef-rimon.co.il/','א''-ה'' 12:00-23:00, ו'' ושבת סגור. כשר למהדרין','josef-rimon-food.jpg','0,1,2,3,4'),
('כרמא, עין כרם','jerusalem','עין כרם 74, ירושלים',false,31.76713,35.16251,'https://www.karma-rest.co.il/','א''-ו'' 12:00-23:00, שבת 11:00-23:00','karma-food.jpg','0,1,2,3,4,5,6'),
('פונדק נאות סמדר','eilat_arava','פונדק נאות סמדר, צומת שיזפון',false,30.04783,35.01422,'https://neot-semadar.com/hapundak/','א'' ו-ה'' 07:30-17:00, ב''-ד'' 07:30-16:00, ו'' 07:30-15:00, שבת 11:00-17:00. המטבח נסגר שעה לפני','pundak-neot-semadar-food.jpg','0,1,2,3,4,5,6'),
('המפלט האחרון','eilat_arava','חוף אלמוג, אילת',false,29.51491,34.92609,'https://www.hamiflat-eilat.co.il/contact-us','כל יום 12:30-22:00','hamiflat-food.jpg','0,1,2,3,4,5,6'),
('החבית','negev_highlands','נחל ציחור 10, מצפה רמון',false,30.60963,34.80275,'https://www.hahavit.com/','א''-ה'' 13:00-22:00, ו'' ושבת סגור','hahavit-food.jpg','0,1,2,3,4'),
('ג''ירף חיפה','haifa_city','שדרות הנשיא 131, חיפה',false,32.80325,34.98693,'https://www.giraffe.co.il/restaurant','א''-ב'' 12:00-22:30, ג''-שבת 12:00-23:00','giraffe-haifa-food.jpg','0,1,2,3,4,5,6'),
('נעורה','judean_hills','הוואדי 9, אבו גוש',false,31.80061,35.1181,'https://naurah.rol.co.il/צור-קשר/','כל יום מ-09:30 עד הלקוח האחרון','naura-food.jpg','0,1,2,3,4,5,6')
) as v(n, a, nav, ba, lat, lng, url, h, img, d)
where not exists (select 1 from public.places p where p.name = v.n);

-- 30.12.2026: קישורים לעמודי התערוכות עצמן, במקום העמוד הראשי של המוזיאון. הורץ על מסד הנתונים.
-- עדות מקומית: העמוד העברי אומר 23.1.27, הרשימה והעמוד האנגלי אומרים 6.2.27. נלקח התאריך המוקדם, כדי לא להציג תערוכה שנסגרה.
-- אלכס פרפורי: העמוד העברי אומר פתיחה 7.1.27, האנגלי והרשימה 8.1.27. נלקח המאוחר.
update public.places set source_url = v.url, ends_on = coalesce(v.e, ends_on), starts_on = coalesce(v.s, starts_on), updated_at = now()
from (values
 ('29239cd7-b83d-5a75-9048-ab212361b9c7'::uuid, 'https://www.hma.org.il/%D7%AA%D7%A2%D7%A8%D7%95%D7%9B%D7%95%D7%AA/12309/', null::date, null::date),
 ('caefef72-1d0d-5815-94f8-e41ec01bffb5'::uuid, 'https://www.hma.org.il/%D7%AA%D7%A2%D7%A8%D7%95%D7%9B%D7%95%D7%AA/12317/', null, null),
 ('e4928132-7d0d-5f94-8967-5491a5ed35f3'::uuid, 'https://www.petachtikvamuseum.com/exhibitions/%D7%90%D7%91%D7%99%D7%91%D7%94-%D7%90%D7%95%D7%A8%D7%99-%D7%94%D7%90%D7%9E%D7%AA-%D7%9B%D7%95%D7%9C%D7%94', null, null),
 ('ef230cac-41ef-5f10-a003-cf0ad720d34e'::uuid, 'https://www.eretzmuseum.org.il/exhibitions/%D7%A2%D7%93%D7%95%D7%AA-%D7%9E%D7%A7%D7%95%D7%9E%D7%99%D7%AA-2026', null, '2027-01-23'::date),
 ('f77b3d19-6717-5ab5-bc5f-f9dfec60fa04'::uuid, 'https://www.eretzmuseum.org.il/exhibitions/%D7%90%D7%9C%D7%9B%D7%A1-%D7%A4%D7%A8%D7%A4%D7%95%D7%A8%D7%99', '2027-01-08'::date, null),
 ('ab7c95f2-37ea-5acf-9a18-5490ee9183cc'::uuid, 'https://www.tamuseum.org.il/he/exhibition/moment-birth-120-years-bezalel-arts-craft-school', null, null)
) as v(id, url, s, e)
where places.id = v.id;

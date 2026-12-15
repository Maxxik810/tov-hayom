-- "פתוח היום / סגור היום" (15.12.2026). 0 = Sunday ... 6 = Saturday. null = unknown.
-- Copied from opening_hours (checked on the official sites). Saturday night only = closed on Saturday (Max).
-- Undo: alter table public.places drop column open_days;
alter table public.places add column if not exists open_days smallint[];
alter table public.places drop constraint if exists places_open_days_check;
alter table public.places add constraint places_open_days_check
  check (open_days is null or (cardinality(open_days) between 1 and 7 and open_days <@ array[0,1,2,3,4,5,6]::smallint[]));

-- Open every day
update public.places set open_days = '{0,1,2,3,4,5,6}' where name in (
  'המוזיאון לאמנות אשדוד', 'מוזיאון קורין ממן', 'גן לאומי אשקלון', 'פארק אשדוד ים', 'פארק נחל באר שבע',
  'לטרון (יד לשריון)', 'מצודת אשדוד ים', 'תל באר שבע', 'נינג''ה סטאר אשדוד', 'סינמה סיטי אשדוד', 'דילנד אשקלון',
  'אברטו', 'ג''פניקה סטאר סנטר', 'גומבה יס פלאנט');
-- Closed on Sunday
update public.places set open_days = '{1,2,3,4,5,6}' where name in ('מוזיאון הנגב לאמנות', 'לינדה');
-- Closed on Friday and Saturday
update public.places set open_days = '{0,1,2,3,4}' where name in ('תיאטרון באר שבע', 'פסקדו', 'קו תאי');
-- Closed on Saturday
update public.places set open_days = '{0,1,2,3,4,5}' where name in (
  'המשכן לאמנויות הבמה אשדוד', 'היכל התרבות אשקלון', 'ניסו הדייג', 'קפה ליון גן העיר',
  'קפה ליון מרינה אשקלון', 'בוצ''רי', 'ארומה ביג גדרה', 'קפה קפה גדרה');

-- "מתאים ל" (15.12.2026): tags column + data checked on the official sites on 15.12.2026.
-- Only 3 values. Empty = we did not find it on the official site (not "no").
-- Undo: alter table public.places drop column tags;
alter table public.places
  add column if not exists tags text[] not null default '{}';
alter table public.places
  drop constraint if exists places_tags_check;
alter table public.places
  add constraint places_tags_check
  check (tags <@ array['family','free','accessible']::text[]);

update public.places set tags = '{family}' where name in (
  'המוזיאון לאמנות אשדוד', 'תל באר שבע', 'גן לאומי אשקלון', 'פארק נחל באר שבע', 'נינג''ה סטאר אשדוד');
update public.places set tags = '{family,accessible}' where name in (
  'לטרון (יד לשריון)', 'פארק אשדוד ים', 'המשכן לאמנויות הבמה אשדוד', 'היכל התרבות אשקלון', 'דילנד אשקלון');
update public.places set tags = '{family,free}' where name = 'מצודת אשדוד ים';
update public.places set tags = '{accessible}' where name in (
  'מוזיאון קורין ממן', 'מוזיאון הנגב לאמנות', 'תיאטרון באר שבע');

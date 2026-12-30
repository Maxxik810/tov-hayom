-- אירועים זמניים (F64, אבן דרך 18). 30.12.2026.
-- מריצים לפני העלאת הקוד החדש: הקוד בוחר את שתי העמודות האלה.
-- במקום רגיל שתי העמודות ריקות. באירוע שתיהן מלאות, והסיום לא לפני ההתחלה.
begin;
alter table public.places add column if not exists starts_on date;
alter table public.places add column if not exists ends_on date;
alter table public.places drop constraint if exists places_event_dates_check;
alter table public.places add constraint places_event_dates_check
  check ((starts_on is null and ends_on is null)
      or (starts_on is not null and ends_on is not null and ends_on >= starts_on));
commit;

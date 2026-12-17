-- 17.12.2026: the Negev area for 6 new nature places (Besor, Lahav, Yatir).
-- Run once, in the Supabase SQL editor, only after Max approves step 2.
-- The 6 places are added to this file in step 2, after Max approves their rows.
begin;

alter table places drop constraint places_area_check;
alter table places add constraint places_area_check
  check (area in ('ashdod','nitzanim','ashkelon','beer_sheva','latrun','gedera','negev'));

commit;

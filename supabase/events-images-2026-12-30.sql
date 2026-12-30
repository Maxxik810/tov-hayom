-- 30.12.2026: תמונות לשלושת האירועים בחיפה ובפתח תקווה (Max אישר). הורץ על מסד הנתונים.
update public.places set image_file = 'haifa-museum-of-art.jpg', updated_at = now()
 where id in ('29239cd7-b83d-5a75-9048-ab212361b9c7', 'caefef72-1d0d-5815-94f8-e41ec01bffb5');
update public.places set image_file = 'petah-tikva-museum-of-art.jpg', updated_at = now()
 where id = 'e4928132-7d0d-5f94-8967-5491a5ed35f3';

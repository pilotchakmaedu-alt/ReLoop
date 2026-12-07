-- ReLoop demo listings (owner_id is NULL = owned by ReLoop). Run AFTER schema.sql.
-- Re-running is safe.

delete from public.products where id in ('prd-1', 'prd-2', 'prd-3', 'prd-4', 'prd-5', 'prd-6', 'prd-7', 'prd-8');

insert into public.products (id, passport_id, name, category, emoji, rent_price, rent_unit, resale_price, deposit, owner_id, owner_name, rating, reviews_count, rentals_count, condition, listed_since, last_service, verified, featured, mode, description)
values ('prd-1', 'RL-2026-CAM-00847', 'Canon EOS M50 Mark II', 'Cameras', '📷', 300, 'day', 34000, 1500, null, 'Riya S.', 4.9, 12, 12, 'Excellent', 'March 2026', 'Oct 2026 — Sensor cleaned', true, true, 'both', 'Mirrorless 4K camera with 15-45mm kit lens. Ideal for college events, short films, and weekend shoots.');
insert into public.reviews (product_id, user_id, user_name, rating, text) values ('prd-1', null, 'Kabir M.', 5, 'Clean lens and battery lasted all day for our fest shoot!');
insert into public.reviews (product_id, user_id, user_name, rating, text) values ('prd-1', null, 'Ananya P.', 5, 'Super smooth pickup and quick deposit refund.');

insert into public.products (id, passport_id, name, category, emoji, rent_price, rent_unit, resale_price, deposit, owner_id, owner_name, rating, reviews_count, rentals_count, condition, listed_since, last_service, verified, featured, mode, description)
values ('prd-2', 'RL-2026-LAP-01293', 'MacBook Air M2 (16GB)', 'Laptops', '💻', 500, 'week', 68000, 3000, null, 'Arjun K.', 4.7, 8, 8, 'Excellent', 'April 2026', 'Sep 2026 — Battery health 94%', true, false, 'both', 'Fast M2 chip with 16GB RAM, great for exam projects, coding hackathons, and design sprints.');
insert into public.reviews (product_id, user_id, user_name, rating, text) values ('prd-2', null, 'Vikram D.', 5, 'Saved me during my internship when my laptop went for repair.');

insert into public.products (id, passport_id, name, category, emoji, rent_price, rent_unit, resale_price, deposit, owner_id, owner_name, rating, reviews_count, rentals_count, condition, listed_since, last_service, verified, featured, mode, description)
values ('prd-3', 'RL-2026-BIK-00419', 'Firefox Road Runner Pro', 'Bicycles', '🚲', 600, 'month', 8500, 1000, null, 'Kabir M.', 4.8, 6, 6, 'Good', 'May 2026', 'Oct 2026 — Brake & chain tune-up', true, false, 'both', 'Lightweight campus commuter bike with lock and helmet included. Great for daily lectures.');
insert into public.reviews (product_id, user_id, user_name, rating, text) values ('prd-3', null, 'Sneha R.', 5, 'Rides smoothly across campus, great monthly value.');

insert into public.products (id, passport_id, name, category, emoji, rent_price, rent_unit, resale_price, deposit, owner_id, owner_name, rating, reviews_count, rentals_count, condition, listed_since, last_service, verified, featured, mode, description)
values ('prd-4', 'RL-2026-ACC-00612', 'Sony WH-1000XM5 Headphones', 'Accessories', '🎧', 150, 'day', 17500, 800, null, 'Ananya P.', 4.9, 9, 9, 'Like New', 'June 2026', 'Oct 2026 — Ear pads sanitized', true, true, 'both', 'Active noise cancelling headphones for quiet library study sessions and focus sprints.');
insert into public.reviews (product_id, user_id, user_name, rating, text) values ('prd-4', null, 'Rohan V.', 5, 'Noise cancellation is amazing during exam prep.');

insert into public.products (id, passport_id, name, category, emoji, rent_price, rent_unit, resale_price, deposit, owner_id, owner_name, rating, reviews_count, rentals_count, condition, listed_since, last_service, verified, featured, mode, description)
values ('prd-5', 'RL-2026-ACC-00305', 'TI-84 Plus Graphing Calculator', 'Accessories', '🧮', 80, 'day', 5200, 400, null, 'Riya S.', 4.6, 15, 15, 'Good', 'February 2026', 'Aug 2026 — Fresh AAA cells', true, false, 'both', 'Exam-approved graphing calculator for engineering, statistics, and economics finals.');
insert into public.reviews (product_id, user_id, user_name, rating, text) values ('prd-5', null, 'Meera T.', 5, 'Essential for my econometrics exam, super affordable.');

insert into public.products (id, passport_id, name, category, emoji, rent_price, rent_unit, resale_price, deposit, owner_id, owner_name, rating, reviews_count, rentals_count, condition, listed_since, last_service, verified, featured, mode, description)
values ('prd-6', 'RL-2026-LAP-00984', 'Dell XPS 13 (512GB SSD)', 'Laptops', '💻', 550, 'week', 54000, 2500, null, 'Vikram D.', 4.8, 5, 5, 'Excellent', 'July 2026', 'Oct 2026 — Thermal paste & clean', false, true, 'both', 'Ultra-portable Windows ultrabook for presentations, MATLAB, and software development.');

insert into public.products (id, passport_id, name, category, emoji, rent_price, rent_unit, resale_price, deposit, owner_id, owner_name, rating, reviews_count, rentals_count, condition, listed_since, last_service, verified, featured, mode, description)
values ('prd-7', 'RL-2026-CAM-01102', 'GoPro HERO12 Black Kit', 'Cameras', '🎥', 350, 'day', 26000, 1500, null, 'Arjun K.', 4.9, 7, 7, 'Like New', 'August 2026', 'Nov 2026 — Waterproof seal tested', true, false, 'rent', 'Includes tripod grip and 128GB SD card. Great for college trips, sports, and vlogs.');

insert into public.products (id, passport_id, name, category, emoji, rent_price, rent_unit, resale_price, deposit, owner_id, owner_name, rating, reviews_count, rentals_count, condition, listed_since, last_service, verified, featured, mode, description)
values ('prd-8', 'RL-2026-BIK-00521', 'Hero Sprint Pro 21-Speed', 'Bicycles', '🚲', 550, 'month', 7200, 900, null, 'Sneha R.', 4.5, 4, 4, 'Good', 'September 2026', 'Oct 2026 — Gear tuning complete', false, false, 'both', '21-speed geared bike ready for hostel-to-department rides and weekend trails.');


-- TasteBite, the first restaurant, and its three dishes. scripts/setup-db.mjs then adds
-- the ordering details, the demo restaurants, their labelled sample reviews and the coupons.

insert into restaurants (id, name, cuisine, area, hero_image_url, hero_image_note)
values (1, 'TasteBite', 'Indian', 'Ludhiana', '/images/hero-wraps.jpg', 'Stock photo')
on conflict (id) do nothing;

insert into dishes (id, restaurant_id, name, image_url, image_note)
values
  (1, 1, 'Paneer Burrito', '/images/paneer-burrito.jpg', 'Stock photo'),
  (2, 1, 'Loaded Nachos', '/images/loaded-nachos.jpg', 'Stock photo'),
  (3, 1, 'Mexican Rice Bowl', '/images/mexican-rice-bowl.jpg', 'Stock photo')
on conflict (id) do nothing;

select setval(pg_get_serial_sequence('restaurants', 'id'), greatest((select max(id) from restaurants), 1));

select setval(pg_get_serial_sequence('dishes', 'id'), greatest((select max(id) from dishes), 1));

-- PassKaro seed data
insert into public.categories (name, icon, description) values
  ('Cameras',         'camera',          'DSLRs, mirrorless, gimbals, drones, accessories'),
  ('Tools',           'construct',       'Power tools, mechanical tools, ladders'),
  ('Gaming',          'game-controller', 'Consoles, controllers, VR headsets'),
  ('Fashion',         'shirt',           'Blazers, sherwanis, sarees, lehengas'),
  ('Study Items',     'book',            'Calculators, textbooks, lab equipment'),
  ('Electronics',     'hardware-chip',   'Projectors, speakers, chargers, monitors'),
  ('Home Essentials', 'home',            'Mattresses, vacuum cleaners, kitchen appliances'),
  ('Sports',          'football',        'Bicycles, gym gear, sports kit'),
  ('Event Gear',      'sparkles',        'Lights, decor, sound systems, photo backdrops')
on conflict (name) do nothing;

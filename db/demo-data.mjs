// The first city, Ludhiana: TasteBite and twelve demo restaurants, plus offers that work in every city. The other cities are in db/restaurants.mjs.
// Every restaurant except TasteBite is fictional, and the app labels it so.
// Coordinates are approximate points in Ludhiana, chosen for the demo. Prices are whole rupees.

const single = (id, name, choices) => ({ id, name, type: 'single', choices: choices.map(([cid, label, price = 0]) => ({ id: cid, name: label, price })) });
const multi = (id, name, choices) => ({ ...single(id, name, choices), type: 'multi' });
export const SPICE = single('spice', 'Spice level', [['mild', 'Mild'], ['medium', 'Medium'], ['hot', 'Hot']]);
const SIZE = single('size', 'Size', [['small', 'Small'], ['regular', 'Regular', 80], ['large', 'Large', 180]]);
export const PORTION = single('portion', 'Portion', [['regular', 'Regular'], ['large', 'Large', 90]]);
export const CUP = single('cup', 'Size', [['regular', 'Regular'], ['large', 'Large', 40]]);
export const PIZZA = [SIZE, multi('extras', 'Add toppings', [['cheese', 'Extra cheese', 50], ['olives', 'Olives', 30], ['jalapeno', 'Jalapeños', 30], ['mushroom', 'Mushrooms', 40]])];
export const BURGER = [multi('extras', 'Add-ons', [['cheese', 'Extra cheese', 25], ['fries', 'Side of fries', 69]])];
export const CURRY = [SPICE, multi('extras', 'Add-ons', [['naan', 'Butter naan', 45], ['rice', 'Steamed rice', 79]])];
export const BIRYANI = [PORTION, SPICE, multi('extras', 'Add-ons', [['raita', 'Boondi raita', 39], ['salan', 'Mirchi salan', 35]])];
export const TACO = [SPICE, multi('extras', 'Add-ons', [['cheese', 'Extra cheese', 30], ['guac', 'Guacamole', 49]])];
export const BOWL = [multi('extras', 'Add-ons', [['seeds', 'Toasted seeds', 25], ['avocado', 'Extra avocado', 69], ['hummus', 'Hummus', 49]])];
export const PASTA = [PORTION, multi('extras', 'Add-ons', [['cheese', 'Extra cheese', 40], ['garlic', 'Garlic bread', 69]])];
export const CAKE = [single('weight', 'Weight', [['half', '500 g'], ['one', '1 kg', 450]])];

/** Photo names map to Unsplash ids in scripts/fetch-photos.mjs. */
// [slug, name, description, price, diet (v = veg, vg = vegan, n = non-veg), section, category, options, flags (b = bestseller, r = recommended)]
export const restaurants = [
  {
    id: 101, slug: 'urban-biryani', name: 'Urban Biryani', tagline: 'Slow-cooked, city style', cuisine: 'Biryani, North Indian', area: 'Model Town', address: 'Demo address, Model Town Market',
    lat: 30.8885, lng: 75.8462, opens: '10:00', closes: '01:00', fee: 29, min: 149, prep: 22, forTwo: 500, veg: 'mixed', joined: '2026-10-02',
    dishes: [
      ['hyderabadi-chicken-biryani', 'Hyderabadi Chicken Biryani', 'Long-grain rice layered with marinated chicken, saffron and fried onions.', 279, 'n', 'Rice and Biryani', 'biryani', BIRYANI, 'br'],
      ['veg-dum-biryani', 'Veg Dum Biryani', 'Garden vegetables and basmati, sealed and slow-cooked in the pot.', 219, 'v', 'Rice and Biryani', 'biryani', BIRYANI, 'r'],
      ['paneer-biryani', 'Paneer Biryani', 'Spiced paneer folded through fragrant yellow rice.', 249, 'v', 'Rice and Biryani', 'biryani', BIRYANI, ''],
      ['chicken-skewers', 'Smoky Chicken Skewers', 'Charred over coals and finished with lemon.', 239, 'n', 'Starters', 'north-indian', [SPICE], 'b'],
      ['tandoori-chicken', 'Tandoori Chicken (half)', 'Yoghurt-marinated, straight from the tandoor, with mint chutney.', 299, 'n', 'Starters', 'north-indian', [SPICE], ''],
      ['mutton-keema', 'Mutton Keema', 'Minced mutton cooked down with peas and warm spices. Served with naan.', 319, 'n', 'Main Course', 'north-indian', [SPICE], ''],
      ['mango-ice-cream', 'Mango Ice Cream', 'Three scoops, made with ripe mango.', 99, 'v', 'Desserts', 'desserts', [], ''],
      ['mango-lassi', 'Mango Lassi', 'Thick, chilled and lightly sweet.', 89, 'v', 'Beverages', 'beverages', [CUP], 'b'],
    ],
    reviews: [['Gurleen P.', 5, 'Rice grains were separate and the chicken fell off the bone. Best biryani I’ve had delivered.', { 'hyderabadi-chicken-biryani': 5 }], ['Manav S.', 4, 'Good masala, generous portion. The raita add-on is worth it.', { 'hyderabadi-chicken-biryani': 4 }], ['Tanvi R.', 4, 'Veg biryani had real flavour, not just plain rice with peas.', { 'veg-dum-biryani': 4 }], ['Ishaan D.', 3, 'Tasty, but the skewers were a little dry.', { 'chicken-skewers': 3 }], ['Pooja N.', 5, 'The mango lassi alone is reason enough to order.', { 'mango-lassi': 5 }]],
  },
  {
    id: 102, slug: 'pizza-planet', name: 'Pizza Planet', tagline: 'Out-of-this-world slices', cuisine: 'Pizza, Italian', area: 'Sarabha Nagar', address: 'Demo address, Sarabha Nagar Main Market',
    lat: 30.8952, lng: 75.8168, opens: '11:00', closes: '23:30', fee: 39, min: 199, prep: 20, forTwo: 600, veg: 'mixed', joined: '2026-10-05',
    dishes: [
      ['margherita', 'Classic Margherita', 'Tomato, mozzarella and basil on a blistered crust.', 229, 'v', 'Main Course', 'pizza', PIZZA, 'br'],
      ['garden-veggie-pizza', 'Garden Veggie Pizza', 'Peppers, cherry tomatoes, herbs and plenty of cheese.', 279, 'v', 'Main Course', 'pizza', PIZZA, 'r'],
      ['spinach-feta-pizza', 'Spinach & Feta Pizza', 'Wilted spinach and crumbled feta over tomato sauce.', 309, 'v', 'Main Course', 'pizza', PIZZA, ''],
      ['chicken-pepperoni-pizza', 'Chicken Pepperoni Pizza', 'Crisp-edged chicken pepperoni, edge to edge.', 349, 'n', 'Main Course', 'pizza', PIZZA, 'b'],
      ['bbq-chicken-pizza', 'BBQ Chicken Pizza', 'Smoky chicken, onions and coriander.', 359, 'n', 'Main Course', 'pizza', PIZZA, ''],
      ['garlic-bread', 'Cheesy Garlic Bread', 'Toasted, buttery and covered in herbs.', 129, 'v', 'Starters', null, [], 'b'],
      ['choc-chip-cookies', 'Choc-Chip Cookies (4)', 'Baked with dark chocolate chunks.', 109, 'v', 'Desserts', 'desserts', [], ''],
      ['iced-lemon-tea', 'Iced Lemon Tea', 'Brewed black tea over ice with lime.', 79, 'vg', 'Beverages', 'beverages', [CUP], ''],
    ],
    reviews: [['Devika M.', 5, 'Crust had proper char and the basil was fresh.', { margherita: 5 }], ['Arjun B.', 4, 'Arrived hot. Loved the crisp pepperoni.', { 'chicken-pepperoni-pizza': 4 }], ['Sana Q.', 4, 'Garlic bread disappeared before the pizza was opened.', { 'garlic-bread': 5 }], ['Yuvraj T.', 3, 'Nice toppings, but the small is quite small.', { 'garden-veggie-pizza': 3 }], ['Ritika J.', 5, 'Spinach and feta is a brilliant combination.', { 'spinach-feta-pizza': 5 }]],
  },
  {
    id: 103, slug: 'burger-junction', name: 'Burger Junction', tagline: 'Where good buns meet', cuisine: 'Burgers, Fast Food', area: 'BRS Nagar', address: 'Demo address, BRS Nagar Block D',
    lat: 30.8991, lng: 75.8012, opens: '00:00', closes: '00:00', fee: 25, min: 99, prep: 14, forTwo: 400, veg: 'mixed', joined: '2026-10-09',
    dishes: [
      ['classic-chicken-burger', 'Classic Chicken Burger', 'Juicy patty, cheese, lettuce and house sauce.', 179, 'n', 'Main Course', 'burgers', BURGER, 'br'],
      ['garden-veg-burger', 'Garden Veg Burger', 'Spiced vegetable patty, tomato, lettuce and mayo.', 139, 'v', 'Main Course', 'burgers', BURGER, 'r'],
      ['double-chicken-stack', 'Double Chicken Stack', 'Two patties, two slices of cheese, pickled onion.', 259, 'n', 'Main Course', 'burgers', BURGER, 'b'],
      ['pulled-chicken-burger', 'Smoky Pulled Chicken Burger', 'Slow-cooked chicken in barbecue sauce.', 229, 'n', 'Main Course', 'burgers', BURGER, ''],
      ['fried-chicken', 'Crispy Fried Chicken (4 pc)', 'Double-dredged and properly crunchy.', 249, 'n', 'Starters', null, [SPICE], ''],
      ['herb-fries', 'Parmesan Herb Fries', 'Skin-on fries with cheese and parsley.', 119, 'v', 'Starters', 'street-food', [CUP], 'b'],
      ['oreo-shake', 'Cookies & Cream Shake', 'Blended with chocolate cookies and topped with cream.', 149, 'v', 'Beverages', 'beverages', [CUP], ''],
    ],
    reviews: [['Karanveer G.', 5, 'The double stack is a proper meal. Bun held up well.', { 'double-chicken-stack': 5 }], ['Meher K.', 4, 'Veg burger actually tastes of something. Fries were still crisp.', { 'garden-veg-burger': 4, 'herb-fries': 5 }], ['Rahul V.', 4, 'Quick delivery and good value.', { 'classic-chicken-burger': 4 }], ['Anya L.', 3, 'Shake had melted a bit, burger was great.', { 'oreo-shake': 2, 'classic-chicken-burger': 4 }]],
  },
  {
    id: 104, slug: 'green-leaf-kitchen', name: 'Green Leaf Kitchen', tagline: 'Honest vegetarian cooking', cuisine: 'North Indian, Vegetarian', area: 'Civil Lines', address: 'Demo address, Civil Lines, near Rose Garden',
    lat: 30.9072, lng: 75.8334, opens: '08:00', closes: '23:00', fee: 0, min: 149, prep: 18, forTwo: 450, veg: 'pure_veg', joined: '2026-10-14',
    dishes: [
      ['paneer-butter-masala', 'Paneer Butter Masala', 'Soft paneer in a silky tomato and cashew gravy.', 239, 'v', 'Main Course', 'north-indian', CURRY, 'br'],
      ['palak-paneer', 'Palak Paneer', 'Fresh spinach, garlic and seared paneer.', 229, 'v', 'Main Course', 'north-indian', CURRY, 'r'],
      ['dal-soup', 'Lemon Dal Shorba', 'A light, peppery lentil soup.', 119, 'vg', 'Starters', 'healthy', [], ''],
      ['paneer-tikka-sizzler', 'Paneer Tikka Sizzler', 'Turmeric-marinated paneer and peppers on a hot plate.', 259, 'v', 'Starters', 'north-indian', [SPICE], 'b'],
      ['green-leaf-thali', 'Green Leaf Thali', 'A round of curries, dal, curd, bread and something sweet.', 279, 'v', 'Main Course', 'north-indian', [], 'r'],
      ['jeera-pulao', 'Jeera Pulao', 'Basmati tossed with cumin and fresh herbs.', 149, 'vg', 'Rice and Biryani', 'north-indian', [], ''],
      ['butter-naan', 'Butter Naan (2 pc)', 'Hand-stretched and brushed with butter.', 79, 'v', 'Breads', 'north-indian', [], ''],
      ['mint-lemonade', 'Fresh Mint Lemonade', 'Lemon, mint and soda.', 69, 'vg', 'Beverages', 'beverages', [CUP], ''],
    ],
    reviews: [['Navneet H.', 5, 'Feels like food from home. Paneer was very soft.', { 'paneer-butter-masala': 5 }], ['Shreya A.', 5, 'The thali is a full lunch and nothing in it is an afterthought.', { 'green-leaf-thali': 5 }], ['Vikram C.', 4, 'Palak paneer had a good garlic kick.', { 'palak-paneer': 4 }], ['Bhavna S.', 4, 'Naan stayed soft all the way home.', { 'butter-naan': 4 }], ['Aditya W.', 5, 'Sizzler was excellent. Will order again.', { 'paneer-tikka-sizzler': 5 }]],
  },
  {
    id: 105, slug: 'wok-and-roll', name: 'Wok & Roll', tagline: 'Fast flames, big flavour', cuisine: 'Chinese, Asian', area: 'Dugri', address: 'Demo address, Dugri Phase 2',
    lat: 30.8668, lng: 75.8402, opens: '11:00', closes: '23:30', fee: 35, min: 149, prep: 16, forTwo: 450, veg: 'mixed', joined: '2026-10-20',
    dishes: [
      ['hakka-noodles', 'Veg Hakka Noodles', 'Wok-tossed with carrots, beans and spring onion.', 179, 'v', 'Main Course', 'chinese', [PORTION, SPICE], 'br'],
      ['veg-fried-rice', 'Veg Fried Rice', 'High-heat rice with crunchy vegetables.', 179, 'v', 'Rice and Biryani', 'chinese', [PORTION], 'r'],
      ['veg-momos', 'Steamed Veg Momos (6)', 'Thin wrappers, cabbage and ginger filling.', 129, 'v', 'Starters', 'street-food', [SPICE], 'b'],
      ['chicken-dim-sum', 'Chicken Dim Sum (8)', 'Steamed in bamboo, with chilli dip.', 189, 'n', 'Starters', 'chinese', [], ''],
      ['orange-chicken', 'Orange Chicken', 'Crisp chicken in a sticky orange glaze with broccoli.', 259, 'n', 'Main Course', 'chinese', [SPICE], ''],
      ['chilli-chicken', 'Chilli Chicken', 'Peppers, onions and a glossy chilli sauce.', 249, 'n', 'Starters', 'chinese', [SPICE], 'b'],
      ['prawn-ramen', 'Prawn & Egg Ramen', 'Springy noodles, prawns, soft egg and greens.', 299, 'n', 'Main Course', 'chinese', [SPICE], ''],
      ['strawberry-cooler', 'Strawberry Cooler', 'Strawberry, lime and mint over ice.', 99, 'vg', 'Beverages', 'beverages', [CUP], ''],
    ],
    reviews: [['Jasmine O.', 4, 'Noodles had that smoky wok taste.', { 'hakka-noodles': 5 }], ['Sahil U.', 4, 'Chilli chicken is spicy in a good way.', { 'chilli-chicken': 4 }], ['Kirti E.', 3, 'Momos were good but I wanted more chutney.', { 'veg-momos': 3 }], ['Dhruv F.', 5, 'Ramen travelled well, broth packed separately.', { 'prawn-ramen': 5 }]],
  },
  {
    id: 106, slug: 'sweet-cravings', name: 'Sweet Cravings', tagline: 'Eggless cakes and happy endings', cuisine: 'Desserts, Bakery', area: 'Sarabha Nagar', address: 'Demo address, Sarabha Nagar Block I',
    lat: 30.8901, lng: 75.8231, opens: '09:00', closes: '00:30', fee: 20, min: 99, prep: 12, forTwo: 350, veg: 'pure_veg', joined: '2026-11-01',
    dishes: [
      ['chocolate-truffle-cake', 'Chocolate Truffle Cake', 'Eggless sponge under dripping dark ganache.', 549, 'v', 'Desserts', 'cakes', CAKE, 'br'],
      ['rainbow-cake', 'Rainbow Celebration Cake', 'Bright eggless layers and sprinkles.', 649, 'v', 'Desserts', 'cakes', CAKE, ''],
      ['raspberry-cream-cake', 'Raspberry Cream Slice', 'Light sponge, whipped cream and raspberries.', 179, 'v', 'Desserts', 'cakes', [], 'r'],
      ['mint-cupcake', 'Mint Chocolate Cupcake', 'Cocoa cupcake with cool mint frosting.', 89, 'v', 'Desserts', 'cakes', [], 'b'],
      ['fudge-brownie', 'Fudge Brownie', 'Dense, dark and best eaten warm.', 119, 'v', 'Desserts', 'desserts', [multi('extras', 'Add-ons', [['scoop', 'Vanilla scoop', 49], ['sauce', 'Hot fudge', 25]])], 'b'],
      ['strawberry-crepes', 'Strawberry Crêpes', 'Rolled eggless crêpes with cream and strawberries.', 179, 'v', 'Desserts', 'desserts', [], ''],
      ['ice-cream-cones', 'Ice Cream Cone', 'One scoop in a crisp waffle cone.', 79, 'v', 'Desserts', 'desserts', [single('flavour', 'Flavour', [['strawberry', 'Strawberry'], ['mango', 'Mango'], ['berry', 'Mixed berry']])], ''],
      ['cappuccino', 'Cappuccino', 'Double shot with silky milk foam.', 109, 'v', 'Beverages', 'beverages', [CUP], ''],
    ],
    reviews: [['Aanchal D.', 5, 'Ordered the truffle cake for a birthday and everyone asked where it was from.', { 'chocolate-truffle-cake': 5 }], ['Rohit K.', 5, 'Brownie with the extra scoop. Trust me.', { 'fudge-brownie': 5 }], ['Simar J.', 4, 'Cupcake frosting was not too sweet, which I liked.', { 'mint-cupcake': 4 }], ['Leena V.', 4, 'Lovely crêpes, neatly packed.', { 'strawberry-crepes': 4 }], ['Om P.', 5, 'Hard to believe it’s all eggless.', { 'raspberry-cream-cake': 5 }]],
  },
  {
    id: 107, slug: 'dosa-delight', name: 'Dosa Delight', tagline: 'Crisp mornings, all day', cuisine: 'South Indian, Vegetarian', area: 'Haibowal', address: 'Demo address, Haibowal Road',
    lat: 30.9148, lng: 75.8155, opens: '07:00', closes: '22:30', fee: 19, min: 99, prep: 15, forTwo: 300, veg: 'pure_veg', joined: '2026-11-08',
    dishes: [
      ['masala-dosa', 'Masala Dosa', 'Golden and crisp, with spiced potato, sambar and chutneys.', 129, 'vg', 'Main Course', 'south-indian', [SPICE], 'br'],
      ['paper-dosa', 'Ghee Roast Dosa', 'Folded thin and roasted in ghee, with chutney.', 149, 'v', 'Main Course', 'south-indian', [], 'b'],
      ['steamed-idli', 'Steamed Idli (4 pc)', 'Cloud-soft rice cakes with coconut chutney.', 89, 'vg', 'Starters', 'south-indian', [], 'r'],
      ['idli-vada-combo', 'Idli Vada Combo', 'Two idlis, one crisp vada, sambar and three chutneys.', 119, 'vg', 'Main Course', 'south-indian', [], 'b'],
      ['curry-rice', 'Vegetable Curry Rice', 'Coconut-tempered curry poured around steamed rice.', 159, 'vg', 'Rice and Biryani', 'south-indian', [SPICE], ''],
      ['masala-tea', 'Spiced Black Tea', 'Cardamom and ginger, no milk.', 39, 'vg', 'Beverages', 'beverages', [], ''],
    ],
    reviews: [['Lakshmi I.', 5, 'Dosa was still crisp when it arrived, which is rare.', { 'masala-dosa': 5 }], ['Harman B.', 4, 'Good sambar. I’d take an extra chutney next time.', { 'idli-vada-combo': 4 }], ['Nidhi Y.', 5, 'The softest idlis I’ve found here.', { 'steamed-idli': 5 }], ['Kunal Z.', 4, 'Ghee roast is rich and worth it.', { 'paper-dosa': 4 }]],
  },
  {
    id: 108, slug: 'the-healthy-bowl', name: 'The Healthy Bowl', tagline: 'Good food, bright colours', cuisine: 'Healthy, Salads', area: 'Sarabha Nagar', address: 'Demo address, Sarabha Nagar Block K',
    lat: 30.8871, lng: 75.8109, opens: '00:00', closes: '00:00', fee: 0, min: 199, prep: 13, forTwo: 550, veg: 'veg_friendly', joined: '2026-11-15',
    dishes: [
      ['rainbow-buddha-bowl', 'Rainbow Buddha Bowl', 'Avocado, chickpeas, sweet potato, greens and radish.', 269, 'vg', 'Main Course', 'healthy', BOWL, 'br'],
      ['avocado-grain-bowl', 'Avocado Grain Bowl', 'Warm grains, avocado, tomato, beans and yoghurt dressing.', 279, 'v', 'Main Course', 'healthy', BOWL, 'r'],
      ['salmon-bowl', 'Grilled Salmon Bowl', 'Salmon, rice, cucumber, cabbage and egg.', 389, 'n', 'Main Course', 'healthy', BOWL, 'b'],
      ['pomegranate-salad', 'Green Pomegranate Salad', 'Leaves, avocado, seeds and pomegranate.', 219, 'vg', 'Starters', 'healthy', [], ''],
      ['quinoa-tabbouleh', 'Quinoa Tabbouleh', 'Quinoa, tomatoes, herbs and lemon.', 229, 'vg', 'Starters', 'healthy', [], ''],
      ['grilled-chicken-plate', 'Lemon Grilled Chicken', 'Chicken breast with roasted vegetables.', 299, 'n', 'Main Course', 'healthy', [], ''],
      ['green-smoothie', 'Green Glow Smoothie', 'Spinach, apple, kiwi and ginger.', 139, 'vg', 'Beverages', 'beverages', [CUP], 'b'],
      ['berry-smoothie', 'Berry Smoothie', 'Mixed berries and yoghurt.', 149, 'v', 'Beverages', 'beverages', [CUP], ''],
    ],
    reviews: [['Tara N.', 5, 'Fresh, filling and not a boring salad.', { 'rainbow-buddha-bowl': 5 }], ['Abhinav R.', 4, 'Salmon was cooked right. Pricey but good quality.', { 'salmon-bowl': 4 }], ['Zoya M.', 4, 'My regular lunch. The smoothie isn’t too sweet.', { 'green-smoothie': 4 }], ['Parth S.', 4, 'Liked the dressing on the grain bowl.', { 'avocado-grain-bowl': 4 }]],
  },
  {
    id: 109, slug: 'taco-town', name: 'Taco Town', tagline: 'Fold it. Bite it. Smile.', cuisine: 'Mexican, Street Food', area: 'Model Town', address: 'Demo address, Model Town Extension',
    lat: 30.8829, lng: 75.8391, opens: '12:00', closes: '00:00', fee: 30, min: 149, prep: 15, forTwo: 450, veg: 'mixed', joined: '2026-11-22',
    dishes: [
      ['veggie-crunch-tacos', 'Veggie Crunch Tacos (3)', 'Roasted vegetables, salsa and coriander in warm shells.', 189, 'v', 'Main Course', 'street-food', TACO, 'br'],
      ['chicken-street-tacos', 'Chicken Street Tacos (3)', 'Grilled chicken, herbs, radish and lime.', 219, 'n', 'Main Course', 'street-food', TACO, 'b'],
      ['taco-platter', 'Fiesta Taco Platter', 'Four chicken tacos with avocado and two salsas.', 349, 'n', 'Main Course', 'street-food', TACO, ''],
      ['veg-quesadilla', 'Veg Cheese Quesadilla', 'Griddled tortilla with peppers and melted cheese.', 199, 'v', 'Main Course', null, TACO, 'r'],
      ['chicken-nachos', 'Loaded Chicken Nachos', 'Chicken, jalapeños, salsa and a cream drizzle.', 229, 'n', 'Starters', 'street-food', [SPICE], ''],
      ['churros', 'Cinnamon Churros', 'Crisp, sugar-dusted, with chocolate dip.', 139, 'v', 'Desserts', 'desserts', [], 'b'],
      ['mint-lime-soda', 'Mint Lime Soda', 'Sparkling, sharp and cold.', 79, 'vg', 'Beverages', 'beverages', [CUP], ''],
    ],
    reviews: [['Ranveer L.', 4, 'Street tacos were great. Add the guacamole.', { 'chicken-street-tacos': 5 }], ['Ishita G.', 5, 'Churros were still warm!', { churros: 5 }], ['Mohit A.', 3, 'Quesadilla was tasty but a bit oily.', { 'veg-quesadilla': 3 }], ['Falak C.', 4, 'Fun food, neatly packed, sauces on the side.', { 'veggie-crunch-tacos': 4 }]],
  },
  {
    id: 110, slug: 'spice-route', name: 'Spice Route', tagline: 'Curries with a story', cuisine: 'North Indian, Mughlai', area: 'Ferozepur Road', address: 'Demo address, Ferozepur Road',
    lat: 30.8886, lng: 75.7897, opens: '11:30', closes: '23:30', fee: 45, min: 199, prep: 24, forTwo: 700, veg: 'mixed', joined: '2026-12-01',
    dishes: [
      ['butter-chicken', 'Butter Chicken', 'Tandoori chicken in a rich tomato, butter and cream gravy.', 319, 'n', 'Main Course', 'north-indian', CURRY, 'br'],
      ['chicken-karahi', 'Chicken Karahi', 'Cooked fast with tomatoes, green chilli and coriander.', 299, 'n', 'Main Course', 'north-indian', CURRY, 'b'],
      ['kadai-paneer', 'Kadai Paneer', 'Paneer and peppers in a coarse-ground masala.', 259, 'v', 'Main Course', 'north-indian', CURRY, 'r'],
      ['chicken-tikka', 'Tandoori Chicken Tikka', 'Fiery marinade, charred edges.', 279, 'n', 'Starters', 'north-indian', [SPICE], ''],
      ['chicken-korma-rice', 'Chicken Korma with Rice', 'Mild and creamy, served over basmati.', 289, 'n', 'Rice and Biryani', 'north-indian', [], ''],
      ['tandoori-roti', 'Tandoori Roti (2 pc)', 'Whole-wheat and freshly charred.', 49, 'vg', 'Breads', 'north-indian', [], ''],
      ['gulab-jamun', 'Gulab Jamun (4 pc)', 'Fried fresh and soaked in cardamom syrup.', 99, 'v', 'Desserts', 'desserts', [], 'b'],
    ],
    reviews: [['Prabhjot M.', 5, 'Butter chicken is smoky, not sugary. Exactly right.', { 'butter-chicken': 5 }], ['Sneha I.', 4, 'Karahi had good heat. Order extra roti.', { 'chicken-karahi': 4, 'tandoori-roti': 4 }], ['Farhan E.', 5, 'Everything tasted freshly made.', { 'chicken-tikka': 5 }], ['Diya O.', 4, 'Kadai paneer was lovely, delivery took a while.', { 'kadai-paneer': 4 }]],
  },
  {
    id: 111, slug: 'pasta-street', name: 'Pasta Street', tagline: 'Twirl after twirl', cuisine: 'Italian, Pasta', area: 'Civil Lines', address: 'Demo address, Mall Road, Civil Lines',
    lat: 30.9115, lng: 75.8461, opens: '11:00', closes: '23:00', fee: 35, min: 199, prep: 18, forTwo: 650, veg: 'veg_friendly', joined: '2026-12-10',
    dishes: [
      ['penne-arrabbiata', 'Penne Arrabbiata', 'Tomato, garlic and a slow burn of chilli.', 239, 'v', 'Main Course', null, PASTA, 'br'],
      ['pesto-farfalle', 'Pesto Farfalle', 'Bow-ties in basil pesto with cherry tomatoes.', 269, 'v', 'Main Course', null, PASTA, 'r'],
      ['mushroom-fettuccine', 'Creamy Mushroom Fettuccine', 'Mushrooms, cream and black pepper.', 289, 'v', 'Main Course', null, PASTA, 'b'],
      ['fusilli-pomodoro', 'Fusilli Pomodoro', 'Simple tomato sauce and fresh basil.', 229, 'v', 'Main Course', null, PASTA, ''],
      ['chicken-bolognese', 'Chicken Bolognese', 'Slow-simmered chicken ragù over spaghetti.', 299, 'n', 'Main Course', null, PASTA, ''],
      ['bruschetta', 'Tomato Bruschetta', 'Toasted bread, tomato and herbs.', 149, 'v', 'Starters', null, [], ''],
      ['tiramisu', 'Tiramisu', 'Coffee, cocoa and mascarpone.', 199, 'v', 'Desserts', 'desserts', [], 'b'],
      ['iced-coffee', 'Iced Coffee', 'Cold espresso with milk.', 129, 'v', 'Beverages', 'beverages', [CUP], ''],
    ],
    reviews: [['Kiara T.', 5, 'The arrabbiata has real heat and the pasta was al dente.', { 'penne-arrabbiata': 5 }], ['Nikhil J.', 4, 'Pesto tasted fresh. Portion is right for one.', { 'pesto-farfalle': 4 }], ['Esha B.', 5, 'Tiramisu is dangerous.', { tiramisu: 5 }], ['Veer H.', 3, 'Fettuccine was good but had cooled down by the time it came.', { 'mushroom-fettuccine': 3 }]],
  },
  {
    id: 112, slug: 'pure-veg-palace', name: 'Pure Veg Palace', tagline: 'A feast without compromise', cuisine: 'Vegetarian, Street Food', area: 'Clock Tower', address: 'Demo address, Clock Tower Chowk',
    lat: 30.9126, lng: 75.8549, opens: '00:00', closes: '00:00', fee: 0, min: 99, prep: 16, forTwo: 300, veg: 'pure_veg', joined: '2026-12-18',
    dishes: [
      ['pav-bhaji', 'Butter Pav Bhaji', 'Mashed vegetable curry with soft toasted buns.', 139, 'v', 'Main Course', 'street-food', [SPICE, multi('extras', 'Add-ons', [['pav', 'Extra pav (2)', 30], ['cheese', 'Extra cheese', 30]])], 'br'],
      ['palace-thali', 'Palace Thali', 'Five curries, rice, bread, salad and a sweet.', 299, 'v', 'Main Course', 'north-indian', [], 'r'],
      ['samosa', 'Punjabi Samosa (2 pc)', 'Flaky pastry, spiced potato and green chilli.', 59, 'vg', 'Starters', 'street-food', [], 'b'],
      ['papdi-chaat', 'Papdi Chaat', 'Crisp wafers, curd, tamarind and mint.', 99, 'v', 'Starters', 'street-food', [SPICE], 'b'],
      ['grilled-sandwich', 'Grilled Cheese Sandwich', 'Vegetables and cheese in crisp, buttered bread.', 129, 'v', 'Starters', 'street-food', [], ''],
      ['tomato-shorba', 'Creamy Tomato Soup', 'Roasted tomatoes with a swirl of cream.', 109, 'v', 'Starters', null, [], ''],
      ['sundae', 'Chocolate Brownie Sundae', 'Eggless brownie, cream and chocolate sauce.', 159, 'v', 'Desserts', 'desserts', [], ''],
      ['orange-juice', 'Fresh Orange Juice', 'Squeezed when you order.', 89, 'vg', 'Beverages', 'beverages', [CUP], ''],
    ],
    reviews: [['Jaspreet D.', 5, 'Pav bhaji with extra butter, just as it should be.', { 'pav-bhaji': 5 }], ['Kavya R.', 4, 'Thali has a lot of variety for the price.', { 'palace-thali': 4 }], ['Aman Q.', 4, 'Samosas were hot and not greasy.', { samosa: 4 }], ['Reema F.', 5, 'Chaat was packed so nothing went soggy. Clever.', { 'papdi-chaat': 5 }]],
  },
];

// TasteBite is the original restaurant: its dish ids, and the reviews people really left, are kept.
export const tasteBite = {
  id: 1, slug: 'tastebite', tagline: 'Where it all began', cuisine: 'Mexican, Indian', area: 'Sarabha Nagar', address: 'Sarabha Nagar, Ludhiana (demo location)',
  lat: 30.8937, lng: 75.8259, opens: '00:00', closes: '00:00', fee: 25, min: 99, prep: 15, forTwo: 400, veg: 'veg_friendly', joined: '2026-10-01',
  dishes: {
    1: ['Paneer Burrito', 'Spiced paneer, rice, beans and slaw in a soft tortilla.', 189, 'v', 'Main Course', 'street-food', TACO, 'br', '/images/paneer-burrito.jpg'],
    2: ['Loaded Nachos', 'Tortilla chips, melted cheese, salsa and herbs.', 169, 'v', 'Starters', 'street-food', [SPICE, multi('extras', 'Add-ons', [['cheese', 'Extra cheese', 30], ['guac', 'Guacamole', 49]])], 'b', '/images/loaded-nachos.jpg'],
    // The first photo showed prawns, which would mislead on a vegetarian dish.
    3: ['Mexican Rice Bowl', 'Tomato rice, beans, tomatoes and fresh coriander.', 199, 'v', 'Rice and Biryani', 'healthy', BOWL, 'r', '/images/food/mexican-rice-bowl.webp'],
  },
  reviews: [
    ['Aarav M.', 5, 'Fresh, flavourful and nicely packed.', { 1: 5 }],
    ['Priya S.', 4, 'Good taste. Portion could be larger.', { 2: 4 }],
    ['Harpreet K.', 5, 'The paneer was soft and properly spiced, not just buried in sauce. The wrap held together till the last bite, which almost never happens with delivery.', { 1: 5, 3: 4 }],
    ['Rohan G.', 3, 'Rice bowl was filling and had plenty of veggies. The nachos had gone a bit soft by the time they reached me. Keep the salsa separate, please.', { 2: 2, 3: 4 }],
    ['Simran B.', 5, 'Ordered for a movie night and the nachos were gone in ten minutes.\n\nGenerous with the cheese, and just enough heat.', { 2: 5 }],
    ['Neha T.', 4, 'Rice bowl tasted home-cooked and wasn’t oily. A little more lime would make it perfect.', { 3: 4 }],
    ['Kabir A.', 4, 'Solid burrito for a quick office lunch. A bit mild for me, so I’d ask for extra chilli next time.', { 1: 4 }],
  ],
};

export const categories = [
  ['pizza', 'Pizza'], ['burgers', 'Burgers'], ['biryani', 'Biryani'], ['chinese', 'Chinese'], ['south-indian', 'South Indian'], ['north-indian', 'North Indian'],
  ['desserts', 'Desserts'], ['cakes', 'Cakes'], ['healthy', 'Healthy Food'], ['beverages', 'Beverages'], ['street-food', 'Street Food'], ['pure-veg', 'Pure Vegetarian'],
];

// kind: percent | flat | free_delivery. Dates are inclusive, in India time.
export const coupons = [
  { code: 'WELCOME30', title: '30% off your first order', kind: 'percent', value: 30, min: 199, max: 120, first: true, until: '2027-03-31', terms: 'First BiteBee order only. One use per customer.' },
  { code: 'FIRST50', title: '₹50 off your first order', kind: 'flat', value: 50, min: 149, first: true, until: '2027-03-31', terms: 'First BiteBee order only. One use per customer.' },
  { code: 'BITE20', title: '20% off, up to ₹100', kind: 'percent', value: 20, min: 249, max: 100, until: '2027-03-31', terms: 'Valid at every restaurant on BiteBee.' },
  { code: 'FREEDEL', title: 'Free delivery', kind: 'free_delivery', value: 0, min: 299, until: '2027-03-31', terms: 'Removes the restaurant’s delivery charge.' },
  { code: 'WEEKEND15', title: '15% off on weekends', kind: 'percent', value: 15, min: 199, max: 90, weekend: true, until: '2027-03-31', terms: 'Orders placed on Saturday or Sunday, India time.' },
  { code: 'NEWYEAR25', title: '25% off for the New Year', kind: 'percent', value: 25, min: 399, max: 150, until: '2027-01-05', terms: 'Limited-time offer at every restaurant.' },
  { code: 'GREEN20', title: 'Flat 20% off', kind: 'percent', value: 20, min: 199, max: 150, restaurant: 104, until: '2027-03-31', terms: 'Green Leaf Kitchen only.' },
  { code: 'ORBIT75', title: '₹75 off pizzas', kind: 'flat', value: 75, min: 349, restaurant: 102, until: '2027-03-31', terms: 'Pizza Planet only.' },
  { code: 'BIRYANI60', title: '₹60 off', kind: 'flat', value: 60, min: 299, restaurant: 101, until: '2027-03-31', terms: 'Urban Biryani only.' },
  { code: 'SWEET10', title: '10% off anything sweet', kind: 'percent', value: 10, min: 149, max: 80, restaurant: 106, until: '2027-03-31', terms: 'Sweet Cravings only.' },
  { code: 'BOWL40', title: '₹40 off', kind: 'flat', value: 40, min: 249, restaurant: 108, until: '2027-03-31', terms: 'The Healthy Bowl only.' },
  { code: 'FESTIVE40', title: '40% off for the festive week', kind: 'percent', value: 40, min: 299, max: 200, until: '2026-11-15', terms: 'Ended after the festive week.' },
];

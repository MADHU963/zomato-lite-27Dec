// The demo restaurants outside Ludhiana. All of them are fictional; the app labels each one, its ratings and its reviews as samples.
// Hours, fees, delivery areas and prices are worked out from the id, so running the setup again always gives the same answer.
import { cities } from './cities.mjs';
import { dishes, kinds } from './menus.mjs';

// City slug: prefix for coupon codes, price level, the city's own coupon, then its restaurants as [name, kitchen, locality, extra dishes].
// A name used more than once is a chain, and every line is a separate outlet with its own area, hours and menu prices.
// Add new restaurants at the end of a list: a restaurant's id is its city's id and its place in the list.
const list = {
  mumbai: ['MUM', 1.15, ['MUMBAI20', 'percent', 20, 249, 120], [
    ['Mumbai Tiffin Co.', 'tiffin', 'Dadar'], ['Bandra Burger House', 'burger', 'Bandra West'], ['Marine Drive Pizza', 'pizza', 'Marine Drive'], ['Bombay Biryani Kitchen', 'biryani', 'Colaba'],
    ['Andheri Food Studio', 'north', 'Andheri West'], ['Powai Bowl Company', 'healthy', 'Powai'], ['Malad Street Eats', 'mumbaistreet', 'Malad West'], ['South Mumbai Dosa House', 'south', 'Colaba'],
    ['Juhu Sweet Corner', 'mithai', 'Juhu'], ['Thane Spice Kitchen', 'tandoor', 'Thane West'], ['Urban Biryani', 'biryani', 'Andheri East'], ['Pizza Planet', 'pizza', 'Borivali West'],
    ['Burger Junction', 'burger', 'Lower Parel'], ['Dosa Delight', 'south', 'Chembur'], ['Green Leaf Kitchen', 'pureveg', 'Borivali West'], ['Pizza Planet', 'pizza', 'Andheri West'], ['Worli Wok House', 'chinese', 'Lower Parel'],
    ['Thane Lake Dosa Co.', 'south', 'Thane West'], ['Hiranandani Pav House', 'mumbaistreet', 'Powai'], ['Urban Biryani', 'biryani', 'Thane West'], ['Colaba Coffee Room', 'cafe', 'Colaba']]],
  delhi: ['DEL', 1.1, ['DELHI15', 'percent', 15, 249, 100], [
    ['Dilli Chole Junction', 'chaat', 'Karol Bagh'], ['Chandni Chowk Paratha Co.', 'chaat', 'Chandni Chowk'], ['Connaught Curry House', 'tandoor', 'Connaught Place'], ['Lajpat Kebab Yard', 'mughlai', 'Lajpat Nagar'],
    ['Hauz Khas Slice Works', 'pizza', 'Hauz Khas'], ['Dwarka Dawat', 'north', 'Dwarka'], ['Saket Salad Bar', 'healthy', 'Saket'], ['Rohini Wok Story', 'chinese', 'Rohini'], ['Rajouri Mithai Ghar', 'mithai', 'Rajouri Garden'],
    ['Purani Dilli Biryani', 'awadhi', 'Chandni Chowk'], ['Burger Junction', 'burger', 'Connaught Place'], ['Dosa Delight', 'south', 'Mayur Vihar'], ['Green Leaf Kitchen', 'pureveg', 'Greater Kailash'], ['Vasant Coffee Room', 'cafe', 'Vasant Kunj'], ['Burger Junction', 'burger', 'Dwarka'], ['Rohini Tandoor Lane', 'tandoor', 'Rohini'], ['Dosa Delight', 'south', 'Rohini'], ['Dwarka Dosa Corner', 'south', 'Dwarka'], ['Dwarka Slice', 'pizza', 'Dwarka']]],
  kolkata: ['KOL', 0.95, ['KOLKATA50', 'flat', 50, 249], [
    ['Kolkata Spice Kitchen', 'north', 'Esplanade'], ['Park Street Pizza Co.', 'pizza', 'Park Street'], ['Bengali Bowl', 'bengali', 'Ballygunge'], ['Salt Lake Biryani House', 'biryani', 'Salt Lake', ['kolkata-biryani']], ['Howrah Food Junction', 'rolls', 'Howrah'],
    ['The Kolkata Kitchen', 'bengali', 'Salt Lake', ['kathi-roll']], ['Sweet Bengal Desserts', 'mithai', 'Gariahat'], ['Lake Town Tandoor', 'tandoor', 'Lake Town'], ['Dum Dum Dosa House', 'south', 'Dum Dum'], ['New Town Burger Studio', 'burger', 'New Town'],
    ['Tangra Tales', 'chinese', 'Park Street'], ['Green Leaf Kitchen', 'pureveg', 'Jadavpur'], ['Behala Roll Corner', 'rolls', 'Behala'], ['Green Leaf Kitchen', 'pureveg', 'Salt Lake']]],
  bengaluru: ['BLR', 1.1, ['BITEBLR', 'free_delivery', 0, 199], [
    ['Indiranagar Dosa Club', 'south', 'Indiranagar'], ['Koramangala Biryani Bhavan', 'biryani', 'Koramangala'], ['Whitefield Wood Fire', 'pizza', 'Whitefield'], ['Namma Idli House', 'meals', 'Basavanagudi'], ['HSR Fresh Bowls', 'healthy', 'HSR Layout'],
    ['Church Street Coffee Lab', 'cafe', 'MG Road'], ['Malleshwaram Tiffin Room', 'south', 'Malleshwaram'], ['Jayanagar Sweet Box', 'dessert', 'Jayanagar'], ['Marathahalli Tandoor', 'tandoor', 'Marathahalli'], ['Electronic City Eats', 'chinese', 'Electronic City'],
    ['Burger Junction', 'burger', 'Koramangala'], ['The Healthy Bowl', 'healthy', 'Whitefield'], ['Urban Biryani', 'biryani', 'Hebbal'], ['Green Leaf Kitchen', 'pureveg', 'JP Nagar'], ['Whitefield Veg Rasoi', 'pureveg', 'Whitefield']]],
  chennai: ['CHN', 1, ['CHENNAI15', 'percent', 15, 249, 90], [
    ['Mylapore Meals House', 'meals', 'Mylapore'], ['Chettinad Pepper Room', 'chettinad', 'T. Nagar'], ['Marina Catch', 'seafood', 'Besant Nagar'], ['Anna Nagar Idli Co.', 'south', 'Anna Nagar'], ['Adyar Green Table', 'healthy', 'Adyar'],
    ['Velachery Biryani Point', 'biryani', 'Velachery'], ['Nungambakkam Slice', 'pizza', 'Nungambakkam'], ['Porur Parotta Stop', 'chettinad', 'Porur'], ['Egmore Kaapi Kadai', 'cafe', 'Egmore', ['filter-coffee']], ['Tambaram Tiffins', 'south', 'Tambaram'],
    ['Burger Junction', 'burger', 'Velachery'], ['Sweet Cravings', 'bakery', 'T. Nagar'], ['OMR Wok Station', 'chinese', 'Sholinganallur'], ['Green Leaf Kitchen', 'pureveg', 'Tambaram']]],
  pune: ['PUN', 1, ['PUNE50', 'flat', 50, 249], [
    ['Kothrud Misal Mandal', 'maharashtrian', 'Kothrud'], ['Koregaon Coffee Garden', 'cafe', 'Koregaon Park'], ['Hinjewadi Hunger Stop', 'north', 'Hinjewadi'], ['Deccan Vada Pav Co.', 'mumbaistreet', 'Deccan Gymkhana'], ['Viman Slice House', 'pizza', 'Viman Nagar'],
    ['Baner Bowl Bar', 'healthy', 'Baner'], ['Camp Kebab Corner', 'mughlai', 'Camp'], ['Shivaji Thali Ghar', 'maharashtrian', 'Shivajinagar'], ['Hadapsar Biryani Hub', 'biryani', 'Hadapsar'], ['Aundh Bake Studio', 'bakery', 'Aundh'],
    ['Pizza Planet', 'pizza', 'Wakad'], ['Dosa Delight', 'south', 'Shivajinagar'], ['Burger Junction', 'burger', 'Hinjewadi']]],
  hyderabad: ['HYD', 1, ['HYDBITE60', 'flat', 60, 299], [
    ['Charminar Dum House', 'hyderabadi', 'Charminar'], ['Banjara Biryani Rooms', 'hyderabadi', 'Banjara Hills'], ['Jubilee Kebab Lounge', 'mughlai', 'Jubilee Hills'], ['Irani Chai Adda', 'irani', 'Secunderabad'], ['Gachibowli Grills', 'tandoor', 'Gachibowli'],
    ['Cyber Bowl', 'healthy', 'HITEC City'], ['Kukatpally Dosa Point', 'south', 'Kukatpally'], ['Ameerpet Meals', 'meals', 'Ameerpet'], ['Dilsukh Wok', 'chinese', 'Dilsukhnagar'], ['Begumpet Bakehouse', 'bakery', 'Begumpet'],
    ['Pizza Planet', 'pizza', 'Kondapur'], ['Burger Junction', 'burger', 'Banjara Hills'], ['Gachibowli Shawarma Co.', 'rolls', 'Gachibowli']]],
  lucknow: ['LKO', 0.9, ['LUCKNOW20', 'percent', 20, 249, 100], [
    ['Chowk Galouti House', 'mughlai', 'Chowk', ['galouti-kebab']], ['Gomti Awadhi Rasoi', 'awadhi', 'Gomti Nagar'], ['Hazratganj Dum Pukht', 'awadhi', 'Hazratganj'], ['Aminabad Kulcha Co.', 'north', 'Aminabad', ['kulcha']], ['Aliganj Mithai Bhandar', 'mithai', 'Aliganj'],
    ['Indira Nagar Slice', 'pizza', 'Indira Nagar'], ['Alambagh Chaat Lane', 'chaat', 'Alambagh'], ['Ashiyana Pure Veg', 'pureveg', 'Ashiyana'], ['Mahanagar Wok', 'chinese', 'Mahanagar'], ['Janki Dosa Corner', 'south', 'Jankipuram'], ['Burger Junction', 'burger', 'Gomti Nagar'], ['Urban Biryani', 'biryani', 'Hazratganj']]],
  gurugram: ['GGN', 1.2, ['GURUGRAM75', 'flat', 75, 399], [
    ['Golf Course Grill', 'tandoor', 'Golf Course Road'], ['Cyber Hub Coffee Lab', 'cafe', 'Cyber City'], ['Sector 29 Sushi Bar', 'asian', 'Sector 29'], ['Sohna Road Dhaba', 'north', 'Sohna Road'], ['Millennium Bowl Co.', 'healthy', 'MG Road'],
    ['Pasta Street', 'italian', 'Golf Course Road'], ['Burger Junction', 'burger', 'Sector 29'], ['Palam Vihar Veg Rasoi', 'pureveg', 'Palam Vihar'], ['Udyog Wok Express', 'chinese', 'Udyog Vihar'], ['Pizza Planet', 'pizza', 'Sector 14'], ['Sweet Cravings', 'bakery', 'Sector 56'], ['Phase 3 Taco Bar', 'mexican', 'DLF Phase 3']]],
  noida: ['NOI', 1, ['NOIDA50', 'flat', 50, 249], [
    ['Atta Market Chaat House', 'chaat', 'Sector 18'], ['Sector 18 Tandoori Nights', 'tandoor', 'Sector 18'], ['Sector 62 Office Lunch Co.', 'pureveg', 'Sector 62'], ['Expressway Pizza Works', 'pizza', 'Sector 137'], ['Noida Momo Yard', 'chinese', 'Sector 15'],
    ['Sector 50 Coffee Company', 'cafe', 'Sector 50'], ['The Healthy Bowl', 'healthy', 'Sector 62'], ['Gaur City Biryani', 'biryani', 'Greater Noida West'], ['Sector 104 Taco Stop', 'mexican', 'Sector 104'], ['Dosa Delight', 'south', 'Sector 76'], ['Burger Junction', 'burger', 'Sector 18'], ['Sector 44 Bakehouse', 'bakery', 'Sector 44']]],
  panaji: ['PNJ', 1.05, ['PANJIM15', 'percent', 15, 249, 90], [
    ['Fontainhas Fish House', 'goan', 'Panaji City'], ['Mandovi Prawn Company', 'seafood', 'Panaji City'], ['Miramar Beach Cafe', 'cafe', 'Miramar'], ['Panjim Bakehouse', 'bakery', 'Panaji City'], ['Porvorim Veg Table', 'goanveg', 'Porvorim'],
    ['Calangute Curry Shack', 'goan', 'Calangute'], ['Anjuna Green Bowls', 'healthy', 'Anjuna'], ['Baga Burger Bay', 'burger', 'Baga'], ['Mapusa Tandoor', 'tandoor', 'Mapusa'], ['Candolim Wood Fire', 'pizza', 'Candolim'], ['Old Goa Udupi', 'south', 'Old Goa'], ['Mapusa Pure Veg Bhavan', 'pureveg', 'Mapusa']]],
  margao: ['MGO', 1, ['MARGAO40', 'flat', 40, 199], [
    ['Margao Fish Curry Rice', 'goan', 'Margao City'], ['Colva Catch', 'seafood', 'Colva'], ['Fatorda Veg Bhavan', 'goanveg', 'Fatorda'], ['Benaulim Beach Cafe', 'cafe', 'Benaulim'], ['Madgaon Bakers', 'bakery', 'Margao City'],
    ['Navelim Tandoor', 'tandoor', 'Navelim'], ['Majorda Pizza Garden', 'pizza', 'Majorda'], ['Verna Lunch Room', 'north', 'Verna'], ['Margao Dosa Camp', 'south', 'Margao City'], ['South Goa Wok', 'chinese', 'Fatorda'], ['Colva Burger Shack', 'burger', 'Colva']]],
  indore: ['IDR', 0.85, ['INDORE40', 'flat', 40, 199], [
    ['Rajwada Poha Jalebi', 'malwa', 'Rajwada'], ['Palasia Chaat Bazaar', 'malwa', 'Palasia'], ['Vijay Nagar Curry Co.', 'north', 'Vijay Nagar'], ['Malwa Thali House', 'pureveg', 'Bhawarkua'], ['Sudama Sweets and Bakes', 'bakery', 'Sudama Nagar'], ['Khajrana Biryani', 'biryani', 'Khajrana'],
    ['Bengali Square Pizza', 'pizza', 'Bengali Square'], ['Super Corridor Bowls', 'healthy', 'Super Corridor'], ['Rau Dhaba', 'tandoor', 'Rau'], ['Dosa Delight', 'south', 'Vijay Nagar'], ['Burger Junction', 'burger', 'Palasia'], ['Sarafa Night Snacks', 'chaat', 'Rajwada']]],
  ahmedabad: ['AMD', 0.95, ['AMDAVAD20', 'percent', 20, 249, 100], [
    ['Navrangpura Thali Ghar', 'gujarati', 'Navrangpura'], ['Satellite Farsan House', 'farsan', 'Satellite'], ['Bodakdev Slice', 'pizza', 'Bodakdev'], ['Vastrapur Coffee Yard', 'cafe', 'Vastrapur'], ['Maninagar Kathiyawad', 'kathiyawadi', 'Maninagar'], ['Law Garden Pav Bhaji', 'mumbaistreet', 'Ellisbridge'],
    ['Chandkheda Veg Rasoi', 'pureveg', 'Chandkheda'], ['Bopal Bowl Kitchen', 'healthy', 'Bopal'], ['Gota Tandoor', 'tandoor', 'Gota'], ['Dosa Delight', 'south', 'Naranpura'], ['Burger Junction', 'burger', 'Satellite'], ['Paldi Mithai Mandir', 'mithai', 'Paldi']]],
  surat: ['SRT', 0.95, ['SURAT50', 'flat', 50, 249], [
    ['Vesu Thali Company', 'gujarati', 'Vesu'], ['Adajan Farsan Mart', 'farsan', 'Adajan'], ['Dumas Road Pizza', 'pizza', 'Piplod'], ['City Light Coffee', 'cafe', 'City Light'], ['Varachha Kathiyawadi', 'kathiyawadi', 'Varachha'], ['Katargam Chaat Point', 'chaat', 'Katargam'],
    ['Ring Road Tandoor', 'tandoor', 'Ring Road'], ['Athwa Ice Cream Parlour', 'dessert', 'Athwalines'], ['Udhna Dosa Stop', 'south', 'Udhna'], ['Pal Wok House', 'chinese', 'Pal'], ['Burger Junction', 'burger', 'Vesu'], ['Green Leaf Kitchen', 'pureveg', 'Adajan']]],
  vadodara: ['BRD', 0.9, ['BARODA40', 'flat', 40, 199], [
    ['Alkapuri Thali Room', 'gujarati', 'Alkapuri'], ['Raopura Farsan', 'farsan', 'Raopura'], ['Fatehgunj Student Cafe', 'cafe', 'Fatehgunj'], ['Sayaji Slice', 'pizza', 'Sayajigunj'], ['Gotri Kathiyawadi', 'kathiyawadi', 'Gotri'], ['Akota Curry Kitchen', 'north', 'Akota'],
    ['Manjalpur Dosa Hut', 'south', 'Manjalpur'], ['Karelibaug Sweets', 'mithai', 'Karelibaug'], ['Vasna Wok', 'chinese', 'Vasna Road'], ['Waghodia Veg Dhaba', 'pureveg', 'Waghodia Road'], ['Burger Junction', 'burger', 'Alkapuri']]],
  rajkot: ['RJK', 0.85, ['RAJKOT15', 'percent', 15, 199, 80], [
    ['Kalawad Kathiyawadi', 'kathiyawadi', 'Kalawad Road'], ['Yagnik Road Farsan', 'farsan', 'Yagnik Road'], ['Race Course Ice Cream Co.', 'dessert', 'Race Course'], ['Rangilo Thali', 'gujarati', 'Raiya Road'], ['University Road Pizza', 'pizza', 'University Road'], ['Mavdi Veg Rasoi', 'pureveg', 'Mavdi'],
    ['Gondal Road Tandoor', 'tandoor', 'Gondal Road'], ['Madhapar Dosa House', 'south', 'Madhapar'], ['Rajkot Wok', 'chinese', 'Yagnik Road'], ['Raiya Coffee Stop', 'cafe', 'Raiya Road'], ['Burger Junction', 'burger', 'Kalawad Road']]],
  gandhinagar: ['GNR', 0.9, ['GNAGAR40', 'flat', 40, 199], [
    ['Sector 21 Thali House', 'gujarati', 'Sector 21'], ['Capital Farsan', 'farsan', 'Sector 11'], ['Infocity Bowl Bar', 'healthy', 'Infocity'], ['Kudasan Slice', 'pizza', 'Kudasan'], ['Sargasan Coffee House', 'cafe', 'Sargasan'], ['Sector 7 Dosa Room', 'south', 'Sector 7'],
    ['Akshar Veg Kitchen', 'pureveg', 'Sector 28'], ['GIFT City Lunch Co.', 'north', 'GIFT City'], ['Adalaj Kathiyawadi', 'kathiyawadi', 'Adalaj'], ['Kudasan Wok', 'chinese', 'Kudasan'], ['Burger Junction', 'burger', 'Infocity']]],
  kochi: ['COK', 1, ['KOCHI50', 'flat', 50, 249], [
    ['Kakkanad Kerala Kitchen', 'kerala', 'Kakkanad'], ['Fort Kochi Fish Co.', 'seafood', 'Fort Kochi'], ['Edappally Malabar House', 'malabar', 'Edappally'], ['MG Road Sadya', 'sadya', 'MG Road'], ['Kaloor Coffee Works', 'cafe', 'Kaloor'], ['Vyttila Appam Corner', 'kerala', 'Vyttila'],
    ['Palarivattom Pizza', 'pizza', 'Palarivattom'], ['Tripunithura Dosa Hall', 'south', 'Tripunithura'], ['Aluva Riverside Grill', 'tandoor', 'Aluva'], ['Marine Drive Bakes', 'bakery', 'Marine Drive'], ['Infopark Wok', 'chinese', 'Kakkanad'], ['Burger Junction', 'burger', 'Edappally'], ['Aluva Sadya', 'sadya', 'Aluva']]],
  thiruvananthapuram: ['TVM', 0.95, ['TVM15', 'percent', 15, 199, 80], [
    ['Kowdiar Kerala Table', 'kerala', 'Kowdiar'], ['Pattom Sadya House', 'sadya', 'Pattom'], ['Thampanoor Tiffins', 'south', 'Thampanoor'], ['Technopark Bowls', 'healthy', 'Kazhakoottam'], ['Kovalam Lighthouse Catch', 'seafood', 'Kovalam'], ['East Fort Malabar', 'malabar', 'East Fort'],
    ['Vazhuthacaud Coffee Club', 'cafe', 'Vazhuthacaud'], ['Sreekaryam Slice', 'pizza', 'Sreekaryam'], ['Vellayambalam Tandoor', 'tandoor', 'Vellayambalam'], ['Peroorkada Wok', 'chinese', 'Peroorkada'], ['Dosa Delight', 'south', 'Kazhakoottam'], ['Burger Junction', 'burger', 'Pattom']]],
  kozhikode: ['CCJ', 0.9, ['CALICUT50', 'flat', 50, 249], [
    ['Mananchira Biryani Mahal', 'malabar', 'Mananchira'], ['Beach Road Mussel House', 'seafood', 'Kozhikode Beach'], ['Mavoor Road Malabar', 'kerala', 'Mavoor Road'], ['Nadakkavu Sadya', 'sadya', 'Nadakkavu'], ['SM Street Sweets', 'mithai', 'Mananchira'], ['Campus Coffee Corner', 'cafe', 'Medical College'],
    ['Chevayur Pizza House', 'pizza', 'Chevayur'], ['West Hill Dosa', 'south', 'West Hill'], ['Beypore Boat Kitchen', 'seafood', 'Beypore'], ['Feroke Grill', 'tandoor', 'Feroke'], ['Burger Junction', 'burger', 'Mavoor Road'], ['Calicut Wok', 'chinese', 'Mananchira']]],
  thrissur: ['TCR', 0.9, ['THRISSUR40', 'flat', 40, 199], [
    ['Swaraj Round Sadya', 'sadya', 'Swaraj Round'], ['Pooram Kerala Kitchen', 'kerala', 'Swaraj Round'], ['Punkunnam Malabar Biryani', 'malabar', 'Punkunnam'], ['Ayyanthole Coffee House', 'cafe', 'Ayyanthole'], ['Ollur Bakery', 'bakery', 'Ollur'], ['Kuriachira Grill', 'tandoor', 'Kuriachira'],
    ['Mannuthy Meals', 'meals', 'Mannuthy'], ['Viyyur Slice', 'pizza', 'Viyyur'], ['Olarikkara Fish Curry', 'seafood', 'Olarikkara'], ['Thrissur Wok', 'chinese', 'Ayyanthole'], ['Burger Junction', 'burger', 'Swaraj Round']]],
};

const REVIEWS = [
  [5, 'The {a} was excellent. Hot when it reached me and packed so nothing spilled.'], [4, 'Really good {a}. I’d ask for a little extra spice next time.'], [5, 'Third time ordering the {a} this month. Still as good as the first.'],
  [4, 'Generous portion for the price. The {b} was the surprise of the order.'], [3, '{b} was tasty but had cooled a bit by the time it came. The {a} was fine.'], [5, 'My parents are hard to please and both asked for more {a}.'],
  [4, 'Good flavour and not oily. {b} could be a touch bigger.'], [5, 'Ordered {a} and {b} for four people. No leftovers at all.'], [4, 'Reliable weeknight order. {a} every time.'], [5, 'You can tell the {b} is made fresh. Neat packing too.'],
  [3, 'Decent {a}, though the last order was better than this one.'], [5, 'Came for the {a}, stayed for the {b}.'], [4, 'Quick delivery and the {a} held up well on the way.'], [5, 'Exactly what I wanted on a rainy evening. Order the {b}.'],
  [4, '{a} tastes homely and the quantity is right for one.'], [2, 'The {b} was good, but one item was missing from the bag. Hoping it was a one-off.'], [5, 'Best {a} I’ve had delivered in this part of town.'], [4, 'Nicely balanced {b}. Will try more of the menu.'],
];
const PEOPLE = 'Aditi R.|Farhan K.|Meenal J.|Joel D.|Sourav B.|Ritu P.|Imran S.|Kavita N.|Tejas M.|Anjali V.|Debjit C.|Nisha G.|Rohit T.|Sharon F.|Vivek A.|Pallavi H.|Arnav S.|Lata M.|Zubin P.|Megha U.|Karthik R.|Swati L.|Nadeem Q.|Isha B.|Gautam E.|Trisha W.|Bharat O.|Fatima Z.|Yash D.|Reena I.|Suresh K.|Ananya C.|Parul T.|Joseph M.|Hetal S.|Ritwik G.|Divya N.|Sameer A.|Leela P.|Ayesha R.'.split('|');
// So the app has something to show for each state a kitchen can be in.
const PAUSED = { 'Worli Wok House': 'closed_temporarily', 'Vasant Coffee Room': 'closed_temporarily', 'Behala Roll Corner': 'closed_temporarily', 'Marathahalli Tandoor': 'closed_temporarily', 'Aundh Bake Studio': 'unavailable' };
const HOURS = [['00:00', '00:00'], ['08:00', '23:30'], ['11:00', '01:00'], ['00:00', '00:00'], ['07:00', '23:00'], ['10:00', '00:30']];

/** A steady number from 0 to n-1 for a restaurant, different for each `salt`. */
const pick = (id, salt, n) => ((id * 7919 + salt * 104729) ^ ((id * 31) >> 3)) % n;
const rad = (d) => (d * Math.PI) / 180;
export const km = (a, b) => 2 * 6371 * Math.asin(Math.sqrt(Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2));

const coupon = (code, [kind, value, min, max], more) => ({
  code, kind, value, min, max, until: '2027-06-30', perUser: 3, ...more,
  title: kind === 'percent' ? `${value}% off, up to ₹${max}` : kind === 'flat' ? `₹${value} off` : 'Free delivery',
});

function build(city) {
  const [prefix, level, own, rows] = list[city.slug];
  const spread = Math.max(...city.localities.flatMap((a) => city.localities.map((b) => km(a, b))));
  const coupons = [coupon(own[0], own.slice(1), { city: city.id, terms: `For deliveries in ${city.name} only.` })];
  const restaurants = rows.map(([name, kitchen, area, extra = []], i) => {
    const id = city.id * 100 + i + 1;
    const k = kinds[kitchen];
    const place = city.localities.find((l) => l.name === area);
    if (!k || !place) throw new Error(`Check ${name}: ${k ? area : kitchen}`);
    // The best three, then a stretch of the rest, so two kitchens of one kind don't carry the same menu.
    const rest = k.menu.slice(3);
    const start = pick(id, 1, rest.length);
    const menu = [...extra, ...k.menu.slice(0, 3), ...rest.map((_, n) => rest[(start + n) % rest.length]).slice(0, 5)];
    const prices = level * (0.94 + pick(id, 2, 5) * 0.03);
    const [opens, closes] = HOURS[i % HOURS.length];
    const reviewStart = pick(id, 3, REVIEWS.length);
    const names = menu.map((slug) => dishes[slug][0].replace(/ \(.*\)$/, ''));
    const reviews = Array.from({ length: 3 + pick(id, 4, 4) }, (_, n) => {
      const [stars, text] = REVIEWS[(reviewStart + n * 5) % REVIEWS.length];
      const a = n % 2, b = 2 + (n % 3);
      const about = { ...(text.includes('{a}') && { [menu[a]]: stars }), ...(text.includes('{b}') && !text.includes('{a}') && { [menu[b]]: stars }) };
      return [PEOPLE[(id * 3 + n * 7) % PEOPLE.length], stars, text.replace('{a}', names[a]).replace('{b}', names[b]), about];
    });
    const fee = [0, 19, 25, 29, 35, 39, 45][pick(id, 5, 7)];
    const min = [99, 149, 149, 199][pick(id, 6, 4)];
    if (i % 3 === 0) {
      const deals = [['percent', 20, 199, 100], ['flat', 60, 299], ['percent', 15, 149, 75], ['flat', 40, 199], ['free_delivery', 0, 149]];
      const deal = deals[pick(id, 7, fee ? 5 : 4)];
      coupons.push(coupon(`${prefix}${kitchen.toUpperCase().slice(0, 8)}${i + 1}`, deal, { restaurant: id, city: city.id, terms: `${name}, ${area} only.` }));
    }
    return {
      id, city: city.id, name, cuisine: k.cuisine, veg: k.veg, area, pincode: place.pincode, address: `Demo address, ${area}, ${city.name} ${place.pincode}`,
      tagline: k.taglines[i % 2], logo: `/logos/${k.logo}${['', '-b', '-c'][i % 3]}.svg`, cover: `/images/food/cover-${k.covers[pick(id, 8, 2)] ?? k.covers[0]}.webp`,
      lat: +(place.lat + (pick(id, 9, 9) - 4) * 0.0009).toFixed(5), lng: +(place.lng + (pick(id, 10, 9) - 4) * 0.0009).toFixed(5),
      opens, closes, fee, min, prep: k.prep + pick(id, 11, 5) - 2, forTwo: Math.round((k.forTwo * level) / 50) * 50, joined: new Date(Date.UTC(2026, 9, 1 + pick(id, 12, 85))).toISOString().slice(0, 10),
      // Smaller cities get smaller circles, so what is near still matters.
      radius: Math.min(9, Math.max(3, Math.round(spread * (0.3 + pick(id, 13, 4) * 0.07)))),
      status: PAUSED[name] ?? 'active',
      dishes: menu.map((slug, n) => {
        const [dish, description, price, diet, section, category, options, picture = slug] = dishes[slug];
        return [slug, dish, description, Math.max(39, Math.round((price * prices) / 10) * 10 - 1), diet, section, category, options, ['br', 'r', 'b', 'b', ''][n] ?? '', `/images/food/${picture}.webp`];
      }),
      reviews,
    };
  });
  return { restaurants, coupons };
}

const built = cities.filter((c) => list[c.slug]).map(build);
export const restaurants = built.flatMap((b) => b.restaurants);
export const coupons = built.flatMap((b) => b.coupons);

const allDay = (r) => r.opens === r.closes;

/**
 * Where each restaurant delivers: a circle around it, plus named localities. Every locality ends up with at least
 * six active restaurants, three of them open all day and one pure vegetarian, by asking the nearest ones to cover it.
 */
export function serviceAreas(everyone) {
  const zones = everyone.map((r) => ({ restaurant_id: r.id, delivery_radius_km: r.radius }));
  for (const city of cities) {
    const local = everyone.filter((r) => r.city === city.id && r.status === 'active');
    for (const place of city.localities) {
      const near = [...local].sort((a, b) => km(a, place) - km(b, place));
      const serving = new Set(near.filter((r) => km(r, place) <= r.radius));
      const need = (count, fits) => {
        for (const r of near) {
          if ([...serving].filter(fits).length >= count || km(r, place) > 14) return;
          if (fits(r) && !serving.has(r)) {
            serving.add(r);
            zones.push({ restaurant_id: r.id, locality_id: place.id });
          }
        }
      };
      need(6, () => true);
      need(3, allDay);
      need(1, (r) => r.veg === 'pure_veg');
    }
  }
  return zones;
}

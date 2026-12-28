// Where BiteBee delivers. To add a city: give it the next id, its localities and some restaurants in db/restaurants.mjs, then run `npm run db:setup`.
// Coordinates are approximate points for the demo, not surveyed locations. Never reuse or renumber an id; add new localities at the end.

export const states = [
  ['PB', 'Punjab'], ['MH', 'Maharashtra'], ['DL', 'Delhi'], ['WB', 'West Bengal'], ['KA', 'Karnataka'], ['TN', 'Tamil Nadu'], ['TS', 'Telangana'], ['UP', 'Uttar Pradesh'],
  ['HR', 'Haryana'], ['GA', 'Goa'], ['MP', 'Madhya Pradesh'], ['GJ', 'Gujarat'], ['KL', 'Kerala'],
];

/** Other names people type, and landmarks nearby, go in the last column of a locality. */
const city = (id, slug, name, state, other, cravings, localities) => ({ id, slug, name, state, other, cravings, localities: localities.map(([label, pincode, lat, lng, landmarks = ''], i) => ({ id: id * 100 + i + 1, name: label, pincode, lat, lng, landmarks })) });

export const cities = [
  city(1, 'ludhiana', 'Ludhiana', 'PB', '', ['Butter chicken', 'Biryani', 'Burger', 'Dosa', 'Chaat', 'Cake'], [
    ['Sarabha Nagar', '141001', 30.893, 75.82], ['Model Town', '141002', 30.887, 75.843], ['Civil Lines', '141001', 30.911, 75.838, 'Rose Garden'], ['BRS Nagar', '141012', 30.898, 75.799, 'Bhai Randhir Singh Nagar'],
    ['Dugri', '141013', 30.864, 75.841], ['Haibowal', '141001', 30.918, 75.811], ['Clock Tower', '141008', 30.913, 75.853, 'Chaura Bazaar'], ['Jamalpur', '141010', 30.901, 75.92], ['Ferozepur Road', '141012', 30.8886, 75.7897],
  ]),
  city(2, 'mumbai', 'Mumbai', 'MH', 'Bombay', ['Vada pav', 'Pav bhaji', 'Misal pav', 'Biryani', 'Burger', 'Pizza'], [
    ['Bandra West', '400050', 19.0596, 72.8295, 'Bandstand Linking Road'], ['Andheri West', '400058', 19.1264, 72.8396, 'Lokhandwala Versova'], ['Andheri East', '400069', 19.1155, 72.8597, 'Airport Chakala'], ['Powai', '400076', 19.1176, 72.906, 'IIT Hiranandani'],
    ['Juhu', '400049', 19.1075, 72.8263, 'Juhu Beach'], ['Malad West', '400064', 19.1869, 72.8426, 'Mindspace'], ['Colaba', '400005', 18.9107, 72.8147, 'Gateway of India'], ['Marine Drive', '400020', 18.9385, 72.8264, 'Churchgate'],
    ['Dadar', '400028', 19.0218, 72.8424, 'Shivaji Park'], ['Lower Parel', '400013', 18.9983, 72.828, 'Worli'], ['Chembur', '400071', 19.0522, 72.8995], ['Borivali West', '400092', 19.2307, 72.8467], ['Thane West', '400601', 19.1993, 72.9712, 'Viviana'],
  ]),
  city(3, 'delhi', 'Delhi', 'DL', 'New Delhi NCR', ['Chole bhature', 'Kebab', 'Paratha', 'Butter chicken', 'Chaat', 'Biryani'], [
    ['Connaught Place', '110001', 28.6315, 77.2167, 'CP Rajiv Chowk Janpath'], ['Dwarka', '110075', 28.5921, 77.046], ['Karol Bagh', '110005', 28.6519, 77.1909], ['Hauz Khas', '110016', 28.5494, 77.2001, 'Green Park IIT Delhi'],
    ['Saket', '110017', 28.5245, 77.2066, 'Malviya Nagar'], ['Lajpat Nagar', '110024', 28.5677, 77.2433, 'Defence Colony'], ['Chandni Chowk', '110006', 28.6506, 77.2303, 'Red Fort Old Delhi'], ['Rohini', '110085', 28.7158, 77.113],
    ['Rajouri Garden', '110027', 28.6415, 77.1209], ['Mayur Vihar', '110091', 28.6093, 77.2945, 'Akshardham'], ['Greater Kailash', '110048', 28.5454, 77.238, 'GK Nehru Place'], ['Vasant Kunj', '110070', 28.5293, 77.154],
  ]),
  city(4, 'kolkata', 'Kolkata', 'WB', 'Calcutta', ['Kathi roll', 'Biryani', 'Fish', 'Mishti', 'Chinese', 'Kosha mangsho'], [
    ['Salt Lake', '700064', 22.5867, 88.4171, 'Bidhannagar Sector V City Centre'], ['Park Street', '700016', 22.5535, 88.352, 'Victoria Memorial Camac Street'], ['New Town', '700156', 22.5815, 88.4603, 'Rajarhat Eco Park'], ['Howrah', '711101', 22.5852, 88.3303, 'Howrah Bridge Station'],
    ['Lake Town', '700089', 22.6066, 88.404], ['Dum Dum', '700028', 22.6299, 88.419, 'Airport'], ['Ballygunge', '700019', 22.528, 88.3659], ['Gariahat', '700029', 22.5186, 88.3653, 'Golpark Rabindra Sarobar'],
    ['Behala', '700034', 22.4986, 88.3207], ['Jadavpur', '700032', 22.4955, 88.3709], ['Esplanade', '700069', 22.5645, 88.3516, 'Dharmatala New Market'], ['Tollygunge', '700033', 22.5036, 88.3454],
  ]),
  city(5, 'bengaluru', 'Bengaluru', 'KA', 'Bangalore', ['Masala dosa', 'Idli', 'Biryani', 'Coffee', 'Pizza', 'Healthy bowl'], [
    ['Indiranagar', '560038', 12.9719, 77.6412, '100 Feet Road'], ['Koramangala', '560034', 12.9282, 77.6245, 'Forum'], ['Whitefield', '560066', 12.9698, 77.75, 'ITPL'], ['HSR Layout', '560102', 12.9116, 77.6389], ['Jayanagar', '560041', 12.925, 77.5938],
    ['JP Nagar', '560078', 12.9063, 77.5857], ['Malleshwaram', '560003', 13.0031, 77.5643], ['MG Road', '560001', 12.9756, 77.6068, 'Cubbon Park Church Street'], ['Electronic City', '560100', 12.8452, 77.6602], ['Marathahalli', '560037', 12.9591, 77.6974],
    ['Hebbal', '560024', 13.0358, 77.597, 'Manyata'], ['Basavanagudi', '560004', 12.9422, 77.5738, 'Lalbagh Gandhi Bazaar'],
  ]),
  city(6, 'chennai', 'Chennai', 'TN', 'Madras', ['Masala dosa', 'Idli', 'Chettinad', 'Fish', 'Filter coffee', 'Meals'], [
    ['T. Nagar', '600017', 13.0418, 80.2341, 'Thyagaraya Nagar Pondy Bazaar'], ['Adyar', '600020', 13.0067, 80.257, 'IIT Madras'], ['Anna Nagar', '600040', 13.085, 80.2101], ['Velachery', '600042', 12.9755, 80.2207, 'Phoenix'], ['Mylapore', '600004', 13.0368, 80.2676, 'Kapaleeshwarar'],
    ['Nungambakkam', '600034', 13.0569, 80.2425], ['Besant Nagar', '600090', 13.0003, 80.2667, 'Elliots Beach'], ['Porur', '600116', 13.0382, 80.1565], ['Sholinganallur', '600119', 12.901, 80.2279, 'OMR'], ['Tambaram', '600045', 12.9249, 80.12], ['Egmore', '600008', 13.0732, 80.2609, 'Chennai Central'],
  ]),
  city(7, 'pune', 'Pune', 'MH', 'Poona', ['Misal pav', 'Vada pav', 'Puran poli', 'Pizza', 'Coffee', 'Biryani'], [
    ['Koregaon Park', '411001', 18.5362, 73.894], ['Hinjewadi', '411057', 18.5913, 73.7389, 'Hinjawadi Rajiv Gandhi Infotech Park'], ['Kothrud', '411038', 18.5074, 73.8077], ['Viman Nagar', '411014', 18.5679, 73.9143, 'Phoenix Airport'], ['Baner', '411045', 18.559, 73.7868],
    ['Shivajinagar', '411005', 18.5308, 73.8475, 'FC Road'], ['Hadapsar', '411028', 18.5089, 73.926, 'Magarpatta'], ['Wakad', '411057', 18.5975, 73.77], ['Camp', '411001', 18.5158, 73.879, 'MG Road'], ['Aundh', '411007', 18.558, 73.8075], ['Deccan Gymkhana', '411004', 18.5167, 73.8411],
  ]),
  city(8, 'hyderabad', 'Hyderabad', 'TS', '', ['Hyderabadi biryani', 'Haleem', 'Kebab', 'Irani chai', 'Dosa', 'Shawarma'], [
    ['Banjara Hills', '500034', 17.4156, 78.4347], ['Jubilee Hills', '500033', 17.4326, 78.4071], ['Gachibowli', '500032', 17.4401, 78.3489, 'Financial District'], ['HITEC City', '500081', 17.4435, 78.3772, 'Madhapur Cyber Towers'], ['Charminar', '500002', 17.3616, 78.4747, 'Old City'],
    ['Secunderabad', '500003', 17.4399, 78.4983], ['Kukatpally', '500072', 17.4849, 78.4138], ['Begumpet', '500016', 17.4447, 78.4664], ['Dilsukhnagar', '500060', 17.3688, 78.5247], ['Ameerpet', '500038', 17.4375, 78.4483], ['Kondapur', '500084', 17.4615, 78.364],
  ]),
  city(9, 'lucknow', 'Lucknow', 'UP', '', ['Kebab', 'Awadhi biryani', 'Kulcha', 'Mutton', 'Gulab jamun', 'Chaat'], [
    ['Gomti Nagar', '226010', 26.8496, 81.0072], ['Hazratganj', '226001', 26.8506, 80.9462], ['Aliganj', '226024', 26.8947, 80.939], ['Indira Nagar', '226016', 26.8847, 80.996], ['Chowk', '226003', 26.8684, 80.906, 'Bara Imambara Rumi Darwaza'],
    ['Alambagh', '226005', 26.8135, 80.902], ['Aminabad', '226018', 26.8466, 80.928], ['Ashiyana', '226012', 26.79, 80.914], ['Mahanagar', '226006', 26.874, 80.953], ['Jankipuram', '226021', 26.92, 80.945],
  ]),
  city(10, 'gurugram', 'Gurugram', 'HR', 'Gurgaon', ['Butter chicken', 'Coffee', 'Sushi', 'Healthy bowl', 'Burger', 'Pizza'], [
    ['Golf Course Road', '122002', 28.4495, 77.096, 'Sector 54'], ['Cyber City', '122002', 28.495, 77.089, 'DLF Cyber Hub'], ['Sector 29', '122001', 28.469, 77.063, 'Leisure Valley'], ['Sohna Road', '122018', 28.412, 77.043], ['MG Road', '122002', 28.4796, 77.08],
    ['Sector 14', '122001', 28.473, 77.044], ['Sector 56', '122011', 28.423, 77.102], ['Palam Vihar', '122017', 28.51, 77.034], ['Udyog Vihar', '122016', 28.503, 77.083], ['DLF Phase 3', '122010', 28.493, 77.095],
  ]),
  city(11, 'noida', 'Noida', 'UP', '', ['Chole bhature', 'Coffee', 'Momos', 'Pizza', 'Healthy bowl', 'Biryani'], [
    ['Sector 18', '201301', 28.57, 77.326, 'Noida Sector 18 Atta Market Mall of India'], ['Sector 62', '201309', 28.627, 77.365], ['Sector 15', '201301', 28.585, 77.311], ['Sector 50', '201301', 28.571, 77.364], ['Sector 76', '201301', 28.565, 77.38],
    ['Sector 104', '201304', 28.541, 77.364], ['Sector 128', '201304', 28.52, 77.351], ['Sector 137', '201305', 28.508, 77.404], ['Sector 44', '201303', 28.556, 77.336], ['Greater Noida West', '201318', 28.608, 77.43, 'Noida Extension Gaur City'],
  ]),
  city(12, 'panaji', 'Panaji', 'GA', 'Panjim North Goa', ['Fish curry', 'Prawn', 'Coffee', 'Bakery', 'Veg thali', 'Burger'], [
    ['Panaji City', '403001', 15.4989, 73.8278, 'Panjim Fontainhas'], ['Miramar', '403001', 15.482, 73.809], ['Dona Paula', '403004', 15.457, 73.806], ['Porvorim', '403521', 15.533, 73.822], ['Candolim', '403515', 15.518, 73.763], ['Calangute', '403516', 15.544, 73.755],
    ['Baga', '403516', 15.556, 73.752, 'Baga Beach'], ['Anjuna', '403509', 15.573, 73.741], ['Mapusa', '403507', 15.591, 73.809], ['Old Goa', '403402', 15.503, 73.911],
  ]),
  city(13, 'margao', 'Margao', 'GA', 'Madgaon South Goa', ['Fish curry', 'Prawn', 'Bakery', 'Coffee', 'Veg thali', 'Pizza'], [
    ['Margao City', '403601', 15.2736, 73.958, 'Madgaon Station'], ['Fatorda', '403602', 15.29, 73.964], ['Colva', '403708', 15.279, 73.922, 'Colva Beach'], ['Benaulim', '403716', 15.254, 73.928], ['Navelim', '403707', 15.253, 73.965], ['Majorda', '403713', 15.308, 73.911], ['Verna', '403722', 15.349, 73.935],
  ]),
  city(14, 'indore', 'Indore', 'MP', '', ['Poha', 'Samosa', 'Jalebi', 'Thali', 'Chaat', 'Pizza'], [
    ['Vijay Nagar', '452010', 22.7533, 75.8937], ['Palasia', '452001', 22.7244, 75.8839, 'Chappan Dukan 56 Dukan'], ['Rajwada', '452002', 22.7185, 75.8554, 'Sarafa Bazaar'], ['Bhawarkua', '452001', 22.693, 75.867], ['Sudama Nagar', '452009', 22.696, 75.833],
    ['Khajrana', '452016', 22.731, 75.913], ['Bengali Square', '452016', 22.719, 75.906], ['Super Corridor', '452005', 22.76, 75.82, 'Airport'], ['Rau', '453331', 22.632, 75.813, 'IIM Indore'],
  ]),
  city(15, 'ahmedabad', 'Ahmedabad', 'GJ', 'Amdavad', ['Gujarati thali', 'Dhokla', 'Farsan', 'Puran poli', 'Jain', 'Pizza'], [
    ['Navrangpura', '380009', 23.0365, 72.5611, 'CG Road'], ['Satellite', '380015', 23.03, 72.517], ['Bodakdev', '380054', 23.04, 72.512, 'SG Highway'], ['Vastrapur', '380015', 23.039, 72.529, 'IIM Ahmedabad'], ['Maninagar', '380008', 22.996, 72.602, 'Kankaria Lake'], ['Chandkheda', '382424', 23.109, 72.585],
    ['Bopal', '380058', 23.033, 72.464], ['Ellisbridge', '380006', 23.027, 72.56, 'Law Garden'], ['Naranpura', '380013', 23.057, 72.556], ['Gota', '382481', 23.101, 72.54], ['Paldi', '380007', 23.013, 72.56],
  ]),
  city(16, 'surat', 'Surat', 'GJ', '', ['Gujarati thali', 'Dhokla', 'Farsan', 'Chaat', 'Jain', 'Ice cream'], [
    ['Vesu', '395007', 21.1418, 72.7709], ['Adajan', '395009', 21.1959, 72.7933], ['Athwalines', '395001', 21.181, 72.808], ['Piplod', '395007', 21.156, 72.774, 'Dumas Road'], ['City Light', '395007', 21.166, 72.79], ['Varachha', '395006', 21.21, 72.862], ['Katargam', '395004', 21.227, 72.831], ['Pal', '395009', 21.189, 72.77], ['Udhna', '394210', 21.17, 72.842], ['Ring Road', '395002', 21.191, 72.837],
  ]),
  city(17, 'vadodara', 'Vadodara', 'GJ', 'Baroda', ['Gujarati thali', 'Dhokla', 'Farsan', 'Samosa', 'Jain', 'Pizza'], [
    ['Alkapuri', '390007', 22.31, 73.169], ['Fatehgunj', '390002', 22.323, 73.188], ['Gotri', '390021', 22.315, 73.137], ['Akota', '390020', 22.296, 73.168], ['Manjalpur', '390011', 22.271, 73.189], ['Sayajigunj', '390020', 22.308, 73.184, 'MS University'], ['Vasna Road', '390007', 22.296, 73.148], ['Karelibaug', '390018', 22.322, 73.203], ['Waghodia Road', '390025', 22.3, 73.235], ['Raopura', '390001', 22.301, 73.202, 'Laxmi Vilas Palace'],
  ]),
  city(18, 'rajkot', 'Rajkot', 'GJ', '', ['Kathiyawadi', 'Gujarati thali', 'Dhokla', 'Farsan', 'Jain', 'Pizza'], [
    ['Kalawad Road', '360005', 22.287, 70.77], ['Yagnik Road', '360001', 22.296, 70.797], ['Race Course', '360001', 22.302, 70.792], ['University Road', '360005', 22.291, 70.753], ['Mavdi', '360004', 22.26, 70.784], ['Raiya Road', '360007', 22.308, 70.776], ['Gondal Road', '360002', 22.276, 70.8], ['Madhapar', '360006', 22.329, 70.769],
  ]),
  city(19, 'gandhinagar', 'Gandhinagar', 'GJ', '', ['Gujarati thali', 'Dhokla', 'Farsan', 'Dosa', 'Jain', 'Pizza'], [
    ['Sector 21', '382021', 23.235, 72.661], ['Sector 11', '382016', 23.222, 72.648], ['Infocity', '382007', 23.193, 72.633], ['Kudasan', '382419', 23.184, 72.636], ['Sargasan', '382419', 23.192, 72.614], ['Sector 7', '382007', 23.208, 72.64], ['Sector 28', '382028', 23.246, 72.657, 'Akshardham'], ['GIFT City', '382050', 23.16, 72.684], ['Adalaj', '382421', 23.164, 72.58],
  ]),
  city(20, 'kochi', 'Kochi', 'KL', 'Cochin Ernakulam', ['Kerala meals', 'Appam', 'Fish curry', 'Biryani', 'Sadya', 'Malabar'], [
    ['Kakkanad', '682030', 10.0159, 76.3419, 'Infopark'], ['Edappally', '682024', 10.0261, 76.3125, 'Lulu Mall'], ['MG Road', '682016', 9.97, 76.286, 'Ernakulam South'], ['Fort Kochi', '682001', 9.9658, 76.2421, 'Mattancherry'], ['Kaloor', '682017', 9.996, 76.291], ['Vyttila', '682019', 9.968, 76.318], ['Palarivattom', '682025', 10.006, 76.305], ['Marine Drive', '682031', 9.981, 76.276], ['Tripunithura', '682301', 9.95, 76.35], ['Aluva', '683101', 10.108, 76.357],
  ]),
  city(21, 'thiruvananthapuram', 'Thiruvananthapuram', 'KL', 'Trivandrum', ['Kerala meals', 'Appam', 'Fish curry', 'Dosa', 'Sadya', 'Biryani'], [
    ['Kowdiar', '695003', 8.524, 76.96], ['Pattom', '695004', 8.521, 76.942], ['Thampanoor', '695001', 8.487, 76.952, 'Central Station'], ['Kazhakoottam', '695582', 8.568, 76.873, 'Technopark'], ['Vazhuthacaud', '695014', 8.5, 76.96], ['East Fort', '695023', 8.483, 76.947, 'Padmanabhaswamy Temple'], ['Kovalam', '695527', 8.4, 76.979, 'Lighthouse Beach'], ['Sreekaryam', '695017', 8.549, 76.917], ['Vellayambalam', '695010', 8.512, 76.961], ['Peroorkada', '695005', 8.54, 76.967],
  ]),
  city(22, 'kozhikode', 'Kozhikode', 'KL', 'Calicut', ['Malabar biryani', 'Appam', 'Fish curry', 'Kerala meals', 'Sadya', 'Mango'], [
    ['Mananchira', '673001', 11.254, 75.78, 'SM Street'], ['Nadakkavu', '673011', 11.269, 75.775], ['Kozhikode Beach', '673032', 11.262, 75.767], ['Mavoor Road', '673004', 11.259, 75.787], ['Medical College', '673008', 11.272, 75.837], ['Chevayur', '673017', 11.278, 75.817], ['West Hill', '673005', 11.285, 75.765], ['Beypore', '673015', 11.176, 75.806], ['Feroke', '673631', 11.179, 75.841],
  ]),
  city(23, 'thrissur', 'Thrissur', 'KL', 'Trichur', ['Kerala meals', 'Appam', 'Fish curry', 'Biryani', 'Sadya', 'Dosa'], [
    ['Swaraj Round', '680001', 10.524, 76.214, 'Vadakkunnathan Temple'], ['Punkunnam', '680002', 10.533, 76.201], ['Ayyanthole', '680003', 10.524, 76.19], ['Ollur', '680306', 10.478, 76.238], ['Kuriachira', '680006', 10.505, 76.226], ['Mannuthy', '680651', 10.533, 76.264], ['Viyyur', '680010', 10.549, 76.213], ['Olarikkara', '680012', 10.513, 76.186],
  ]),
];

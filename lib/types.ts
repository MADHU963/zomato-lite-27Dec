export type OrderAgain = 'yes' | 'maybe' | 'no';
export type Stars = 1 | 2 | 3 | 4 | 5;

export interface OptionChoice {
  id: string;
  name: string;
  price: number;
}
export interface OptionGroup {
  id: string;
  name: string;
  type: 'single' | 'multi';
  choices: OptionChoice[];
}

export interface Dish {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  imageNote: string | null;
  averageRating: number | null;
  ratingCount: number;
  /** Whole rupees. Null when the dish can only be reviewed. */
  price: number | null;
  isVeg: boolean | null;
  isVegan: boolean;
  isBestseller: boolean;
  isRecommended: boolean;
  section: string | null;
  category: string | null;
  options: OptionGroup[];
}

export interface ReviewPhoto {
  id: string;
  url: string;
  dishName: string;
}

export const ASPECTS = ['taste', 'freshness', 'portion', 'packaging'] as const;
export type Aspect = (typeof ASPECTS)[number];

export interface Review {
  id: number;
  customerName: string;
  overallRating: number;
  comment: string | null;
  createdAt: string;
  /** A written example, never a customer. Always labelled. */
  isSample: boolean;
  /** Left by the customer of a delivered BiteBee order. */
  isVerified: boolean;
  dishRatings: { dishId: number; dishName: string; rating: number }[];
  photos: ReviewPhoto[];
}

export type VegType = 'pure_veg' | 'veg_friendly' | 'mixed';

export interface RestaurantPage {
  id: number;
  name: string;
  cuisine: string;
  area: string;
  heroImage: string | null;
  heroImageNote: string | null;
  dishes: Dish[];
  averageRating: number | null;
  totalReviews: number;
  ratingDistribution: Record<Stars, number>;
  latestReview: Review | null;
  /** Newest first, first page only. Older ones: GET /api/restaurants/[id]/reviews?page=2 */
  reviews: Review[];
  hasMoreReviews: boolean;
  /** Everything listed, labelled samples included. */
  writtenReviews: number;
  sampleReviews: number;
}

/** `closed` means outside its hours. `outside` means it doesn't deliver to the chosen location. */
export type RestaurantStatus = 'open' | 'closed' | 'closed_temporarily' | 'unavailable' | 'outside';

/** A restaurant as listed, relative to the customer's chosen location. */
export interface RestaurantCard {
  id: number;
  name: string;
  tagline: string | null;
  cuisine: string;
  area: string;
  address: string | null;
  coverUrl: string | null;
  logoUrl: string | null;
  vegType: VegType;
  isDemo: boolean;
  averageRating: number | null;
  totalReviews: number;
  cityId: number;
  cityName: string;
  /** Straight-line estimate from sample coordinates. Null until the customer has chosen a location. */
  distanceKm: number | null;
  status: RestaurantStatus;
  etaMin: number;
  etaMax: number;
  deliveryFee: number;
  minOrder: number;
  priceForTwo: number | null;
  /** Status is `open`: it delivers here and is taking orders now. */
  isOpen: boolean;
  hours: string;
  opensAt: string;
  offer: { code: string; title: string } | null;
  categories: string[];
  orders: number;
  joinedOn: string;
}

export interface DishHit extends Dish {
  restaurantId: number;
  restaurantName: string;
  restaurantOpen: boolean;
  orders: number;
}

export interface Locality {
  id: number;
  name: string;
  pincode: string;
  landmarks: string;
  lat: number;
  lng: number;
}

export interface City {
  id: number;
  slug: string;
  name: string;
  state: string;
  otherNames: string;
  cravings: string[];
  restaurants: number;
  localities: Locality[];
}

/** Somewhere food can be delivered: always a locality, never just a city. */
export interface Place {
  cityId: number;
  city: string;
  state: string;
  localityId: number;
  locality: string;
  pincode: string;
  lat: number;
  lng: number;
  /** The coordinates are the customer's own, or their PIN code's, instead of the middle of the locality. */
  exact: boolean;
}

export interface Coupon {
  code: string;
  title: string;
  kind: 'percent' | 'flat' | 'free_delivery';
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  restaurantId: number | null;
  restaurantName: string | null;
  /** Null when it works in every city. */
  cityId: number | null;
  cityName: string | null;
  /** How many times one customer can use it. Null for no limit. */
  customerLimit: number | null;
  firstOrderOnly: boolean;
  weekendOnly: boolean;
  terms: string;
  expiresAt: string;
  /** Null when it can be used now (subject to the cart); otherwise the reason it cannot. */
  unavailable: string | null;
}

export interface CartItem {
  /** Dish and customisations together, so the same dish can appear twice with different choices. */
  key: string;
  dishId: number;
  quantity: number;
  options: Record<string, string[]>;
}

export interface QuoteLine {
  key: string;
  dishId: number;
  name: string;
  imageUrl: string | null;
  isVeg: boolean | null;
  quantity: number;
  basePrice: number;
  optionsPrice: number;
  optionLabels: string[];
  lineTotal: number;
}

export interface Quote {
  restaurant: { id: number; name: string; logoUrl: string | null };
  lines: QuoteLine[];
  /** Keys of cart items that are no longer on the menu. */
  dropped: string[];
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  taxes: number;
  discount: number;
  total: number;
  coupon: { code: string; applied: boolean; message: string } | null;
  /** Both null when no location is chosen, or the restaurant doesn't deliver to it. */
  distanceKm: number | null;
  etaMinutes: number | null;
  /** Why this cart cannot be ordered right now. */
  problem: string | null;
  /** The problem is where it is going, so choosing another location or restaurant is what helps. */
  wrongPlace: boolean;
}

export const ORDER_STEPS = ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'out_for_delivery', 'delivered'] as const;
export type OrderStep = (typeof ORDER_STEPS)[number];
export type OrderStatus = OrderStep | 'payment_pending' | 'cancelled';

export const PAYMENT_METHODS = {
  upi: 'UPI',
  credit_card: 'Credit card',
  debit_card: 'Debit card',
  net_banking: 'Net banking',
  cod: 'Cash on Delivery',
} as const;
export type PaymentMethod = keyof typeof PAYMENT_METHODS;
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';

export interface OrderItem {
  dishId: number;
  name: string;
  imageUrl: string | null;
  isVeg: boolean | null;
  quantity: number;
  unitPrice: number;
  options: Record<string, string[]>;
  optionLabels: string[];
}

export interface Order {
  number: string;
  status: OrderStatus;
  restaurant: { id: number; name: string; logoUrl: string | null };
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  platformFee: number;
  taxes: number;
  discount: number;
  total: number;
  couponCode: string | null;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  customerName: string;
  mobile: string;
  addressLabel: string;
  addressLine: string;
  addressArea: string;
  addressCity: string | null;
  addressPincode: string | null;
  distanceKm: number;
  instructions: string | null;
  contactless: boolean;
  etaMinutes: number;
  createdAt: string;
  placedAt: string | null;
  deliveredAt: string | null;
  events: { status: string; at: string }[];
  reviewed: boolean;
}

export interface Address {
  id: number;
  /** Home, Work, Other, or a name of their own such as "Parents' home". */
  label: string;
  line: string;
  building: string;
  landmark: string;
  contact: string | null;
  isDefault: boolean;
  place: Place;
}

export interface User {
  id: number;
  name: string;
  /** Null when they joined at checkout with the other one. */
  email: string | null;
  mobile: string | null;
  emailVerified: boolean;
  mobileVerified: boolean;
  hasPassword: boolean;
  preferredPayment: PaymentMethod | null;
}

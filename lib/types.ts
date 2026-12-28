export type OrderAgain = 'yes' | 'maybe' | 'no';
export type Stars = 1 | 2 | 3 | 4 | 5;

export interface Dish {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  imageNote: string | null;
  averageRating: number | null;
  ratingCount: number;
}

export interface ReviewPhoto {
  id: string;
  url: string;
  dishName: string;
}

export interface Review {
  id: number;
  customerName: string;
  overallRating: number;
  comment: string | null;
  createdAt: string;
  dishRatings: { dishId: number; dishName: string; rating: number }[];
  photos: ReviewPhoto[];
}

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
}

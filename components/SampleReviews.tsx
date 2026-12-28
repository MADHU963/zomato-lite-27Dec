import type { Dish, Review } from '@/lib/types';
import { ReviewCard } from './ReviewList';

const SAMPLES = [
  { customerName: 'Aarav M.', overallRating: 5, comment: 'Fresh, flavourful and nicely packed.', dishRating: 5 },
  { customerName: 'Priya S.', overallRating: 4, comment: 'Good taste. Portion could be larger.', dishRating: 4 },
];

/**
 * Shown only while a restaurant has no reviews. These are the PRD's wireframe examples: they are
 * never saved, returned by the API or counted in a rating.
 */
export function SampleReviews({ dishes }: { dishes: Dish[] }) {
  return (
    <ul aria-label="Sample reviews">
      {SAMPLES.map(({ dishRating, ...sample }, i) => {
        const dish = dishes[i];
        const review: Review = {
          ...sample,
          id: -1 - i,
          createdAt: '',
          dishRatings: dish ? [{ dishId: dish.id, dishName: dish.name, rating: dishRating }] : [],
          photos: [],
        };
        return <ReviewCard key={review.id} review={review} sample />;
      })}
    </ul>
  );
}

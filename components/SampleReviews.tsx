import type { Dish, Review } from '@/lib/types';
import { ReviewCard } from './ReviewList';

interface Sample {
  customerName: string;
  overallRating: number;
  comment: string;
  /** By dish name; a dish that is not on the menu is left out. */
  dishes: Record<string, number>;
}

const SAMPLES: Sample[] = [
  {
    customerName: 'Aarav M.',
    overallRating: 5,
    comment: 'Fresh, flavourful and nicely packed.',
    dishes: { 'Paneer Burrito': 5 },
  },
  {
    customerName: 'Priya S.',
    overallRating: 4,
    comment: 'Good taste. Portion could be larger.',
    dishes: { 'Loaded Nachos': 4 },
  },
  {
    customerName: 'Harpreet K.',
    overallRating: 5,
    comment:
      'The paneer was soft and properly spiced, not just buried in sauce. The wrap held together till the last bite, which almost never happens with delivery.',
    dishes: { 'Paneer Burrito': 5, 'Mexican Rice Bowl': 4 },
  },
  {
    customerName: 'Rohan G.',
    overallRating: 3,
    comment: 'Rice bowl was filling and had plenty of veggies. The nachos had gone a bit soft by the time they reached me. Keep the salsa separate, please.',
    dishes: { 'Loaded Nachos': 2, 'Mexican Rice Bowl': 4 },
  },
  {
    customerName: 'Simran B.',
    overallRating: 5,
    comment: 'Ordered for a movie night and the nachos were gone in ten minutes.\n\nGenerous with the cheese, and just enough heat.',
    dishes: { 'Loaded Nachos': 5 },
  },
  {
    customerName: 'Neha T.',
    overallRating: 4,
    comment: 'Rice bowl tasted home-cooked and wasn’t oily. A little more lime would make it perfect.',
    dishes: { 'Mexican Rice Bowl': 4 },
  },
  {
    customerName: 'Kabir A.',
    overallRating: 4,
    comment: 'Solid burrito for a quick office lunch. A bit mild for me, so I’d ask for extra chilli next time.',
    dishes: { 'Paneer Burrito': 4 },
  },
];

/**
 * Shown only while a restaurant has no reviews. These are written examples, not customers: they are
 * never saved, returned by the API or counted in a rating.
 */
export function SampleReviews({ dishes }: { dishes: Dish[] }) {
  return (
    <ul aria-label="Sample reviews">
      {SAMPLES.map((sample, i) => {
        const review: Review = {
          id: -1 - i,
          customerName: sample.customerName,
          overallRating: sample.overallRating,
          comment: sample.comment,
          createdAt: '',
          dishRatings: dishes.flatMap(({ id, name }) => {
            const rating = sample.dishes[name];
            return rating ? [{ dishId: id, dishName: name, rating }] : [];
          }),
          photos: [],
        };
        return <ReviewCard key={review.id} review={review} sample />;
      })}
    </ul>
  );
}

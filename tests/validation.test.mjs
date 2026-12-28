import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanComment, cleanName, nameError, parseId, parseReview } from '../lib/validation.ts';

const valid = { restaurantId: 1, customerName: ' Priya ', overallRating: 5, wouldRecommend: true, wouldOrderAgain: 'yes' };
const ref = '3f0c5b0e-6a55-4c8a-9a52-0d3f9a5f3a11';

test('accepts the smallest valid review and trims the name', () => {
  const result = parseReview(valid);
  assert.ok(result.ok);
  assert.equal(result.value.customerName, 'Priya');
  assert.equal(result.value.comment, null);
  assert.deepEqual(result.value.dishes, []);
});

test('name length limits are 2 to 50 after trimming', () => {
  assert.ok(nameError('   '));
  assert.ok(nameError(' A '));
  assert.equal(nameError('Al'), null);
  assert.equal(nameError('a'.repeat(50)), null);
  assert.ok(nameError('a'.repeat(51)));
  assert.equal(cleanName('Asha\n\u0000  Rao'), 'Asha Rao');
});

test('comment keeps line breaks and drops control characters', () => {
  assert.equal(cleanComment(' one\r\n\r\ntwo\u0000 '), 'one\n\ntwo');
});

const invalid = {
  'not an object': [],
  'missing name': { ...valid, customerName: undefined },
  'rating 0': { ...valid, overallRating: 0 },
  'rating 6': { ...valid, overallRating: 6 },
  'rating 4.5': { ...valid, overallRating: 4.5 },
  'rating as text': { ...valid, overallRating: '5' },
  'comment over 1,000 characters': { ...valid, comment: 'a'.repeat(1001) },
  'recommend as text': { ...valid, wouldRecommend: 'yes' },
  'recommend missing': { ...valid, wouldRecommend: undefined },
  'unknown order-again answer': { ...valid, wouldOrderAgain: 'perhaps' },
  'dish rating 6': { ...valid, dishRatings: [{ dishId: 1, rating: 6 }] },
  'dish listed twice': { ...valid, dishRatings: [{ dishId: 1, rating: 4 }, { dishId: 1, rating: 5 }] },
  'photo given as a URL': { ...valid, dishRatings: [{ dishId: 1, rating: 4, photos: ['https://example.com/a.jpg'] }] },
  'two photos for one dish': { ...valid, dishRatings: [{ dishId: 1, photos: [ref, ref] }] },
  'empty dish entry': { ...valid, dishRatings: [{ dishId: 1 }] },
};
for (const [name, body] of Object.entries(invalid)) {
  test(`rejects: ${name}`, () => {
    const result = parseReview(body);
    assert.equal(result.ok, false);
    assert.ok(result.error.length > 5);
  });
}

test('accepts a dish photo without a rating', () => {
  assert.ok(parseReview({ ...valid, dishRatings: [{ dishId: 1, photos: [ref] }] }).ok);
});

test('parseId only accepts positive database ids', () => {
  assert.equal(parseId('12'), 12);
  for (const bad of ['0', '-1', '1.5', 'abc', '', '99999999999']) assert.equal(parseId(bad), null);
});

'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { Aspect, Dish, OrderAgain } from '@/lib/types';
import { uploadPhoto, UploadError } from '@/lib/upload';
import { cleanName, COMMENT_MAX, nameError, NAME_MAX } from '@/lib/validation';
import { DishCard, type PhotoState } from './DishCard';
import { StarInput } from './StarInput';
import { Stars } from './Stars';

interface Answers {
  submissionId: string;
  name: string;
  overall: number | null;
  comment: string;
  dishRatings: Record<number, number>;
  aspects: Record<number, Partial<Record<Aspect, number>>>;
  recommend: boolean | null;
  orderAgain: OrderAgain | null;
}

const blank = (): Answers => ({
  submissionId: crypto.randomUUID(),
  name: '',
  overall: null,
  comment: '',
  dishRatings: {},
  aspects: {},
  recommend: null,
  orderAgain: null,
});

const TITLES = ['Write a review', 'Rate the dishes', 'Your final feedback'];
const ORDER_AGAIN: [OrderAgain, string][] = [
  ['yes', 'Yes'],
  ['maybe', 'Maybe'],
  ['no', 'No'],
];

interface Props {
  restaurant: { id: number; name: string };
  dishes: Dish[];
  /** For a delivered order: the review is verified, and each dish is rated on four things. */
  order?: { number: string; customerName: string };
}

export function ReviewWizard({ restaurant, dishes, order }: Props) {
  const draftKey = `bitebee-review-${order?.number ?? restaurant.id}`;
  const customerName = order?.customerName ?? '';
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [photos, setPhotos] = useState<Record<number, PhotoState>>({});
  const [submitted, setSubmitted] = useState(false);

  // The draft lives in this tab only, so a refresh or a trip to the restaurant page loses nothing.
  useEffect(() => {
    let draft: { answers: Answers; photos: Record<number, PhotoState> } | null = null;
    try {
      draft = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null');
    } catch {}
    setAnswers({ ...blank(), name: customerName, ...draft?.answers });
    if (draft?.photos) setPhotos(draft.photos);
  }, [draftKey, customerName]);

  useEffect(() => {
    if (!answers) return;
    try {
      if (submitted) sessionStorage.removeItem(draftKey);
      else {
        const uploaded = Object.fromEntries(Object.entries(photos).filter(([, p]) => p.status === 'done'));
        sessionStorage.setItem(draftKey, JSON.stringify({ answers, photos: uploaded }));
      }
    } catch {}
  }, [answers, photos, submitted, draftKey]);

  if (!answers) return <p className="py-10 text-muted">Loading the form…</p>;
  if (submitted) return <Confirmation restaurant={restaurant} answers={answers} />;
  return (
    <Steps
      restaurant={restaurant}
      dishes={dishes}
      order={order}
      answers={answers}
      update={(change) => setAnswers((current) => current && { ...current, ...change })}
      photos={photos}
      setPhotos={setPhotos}
      onSubmitted={() => setSubmitted(true)}
    />
  );
}

interface StepsProps extends Props {
  answers: Answers;
  update: (change: Partial<Answers>) => void;
  photos: Record<number, PhotoState>;
  setPhotos: React.Dispatch<React.SetStateAction<Record<number, PhotoState>>>;
  onSubmitted: () => void;
}

function Steps({ restaurant, dishes, order, answers, update, photos, setPhotos, onSubmitted }: StepsProps) {
  const badName = nameError(answers.name);
  const stepOneDone = !badName && answers.overall !== null;
  const stepThreeDone = answers.recommend !== null && answers.orderAgain !== null;

  // The step is in the URL so the browser's own Back button moves between steps.
  const requested = Number(useSearchParams().get('step')) || 1;
  const step = stepOneDone ? Math.min(Math.max(requested, 1), 3) : 1;

  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [nameTouched, setNameTouched] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const sendingRef = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const lastStep = useRef(step);
  const uploads = useRef(new Map<number, { file: File; abort: AbortController }>());
  const id = useId();

  useEffect(() => {
    if (lastStep.current === step) return;
    lastStep.current = step;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const go = (to: number) => window.history[to > step ? 'pushState' : 'replaceState'](null, '', `?step=${to}`);

  /** Shows what is missing and moves to it. */
  function showMissing() {
    setChecked((c) => ({ ...c, [step]: true }));
    requestAnimationFrame(() => {
      const field = form.current?.querySelector<HTMLElement>('input[aria-invalid="true"], fieldset[aria-invalid="true"] input');
      field?.focus();
    });
  }

  // --- photos ---------------------------------------------------------------
  const setPhoto = (dishId: number, photo: PhotoState | null) =>
    setPhotos((all) => {
      const next = { ...all };
      if (photo) next[dishId] = photo;
      else delete next[dishId];
      return next;
    });

  async function upload(dishId: number, file: File, preview = URL.createObjectURL(file)) {
    uploads.current.get(dishId)?.abort.abort();
    const abort = new AbortController();
    uploads.current.set(dishId, { file, abort });
    setPhoto(dishId, { status: 'uploading', preview, percent: 0 });
    try {
      const done = await uploadPhoto(file, dishId, (percent) => setPhoto(dishId, { status: 'uploading', preview, percent }), abort.signal);
      if (!abort.signal.aborted) setPhoto(dishId, { status: 'done', preview: done.url, ref: done.mediaRef });
    } catch (error) {
      if (abort.signal.aborted) return;
      const message = error instanceof UploadError ? error.message : 'The photo didn’t upload.';
      setPhoto(dishId, { status: 'error', preview, message, retryable: !(error instanceof UploadError) || error.retryable });
    }
  }

  function removePhoto(dishId: number) {
    uploads.current.get(dishId)?.abort.abort();
    uploads.current.delete(dishId);
    const photo = photos[dishId];
    // Best effort: anything left behind is cleaned up by the server within a day or so.
    if (photo?.status === 'done') fetch(`/api/review-media?ref=${photo.ref}`, { method: 'DELETE' }).catch(() => {});
    setPhoto(dishId, null);
  }

  // --- moving on --------------------------------------------------------------
  async function submit() {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setFailure(null);
    try {
      const dishRatings = dishes.flatMap((dish) => {
        const photo = photos[dish.id];
        const rating = order ? null : (answers.dishRatings[dish.id] ?? null);
        const aspects = order ? (answers.aspects[dish.id] ?? {}) : {};
        const refs = photo?.status === 'done' ? [photo.ref] : [];
        return rating || refs.length || Object.keys(aspects).length ? [{ dishId: dish.id, rating, aspects, photos: refs }] : [];
      });
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          restaurantId: restaurant.id,
          submissionId: answers.submissionId,
          orderNumber: order?.number,
          customerName: answers.name,
          overallRating: answers.overall,
          comment: answers.comment,
          dishRatings,
          wouldRecommend: answers.recommend,
          wouldOrderAgain: answers.orderAgain,
        }),
        signal: AbortSignal.timeout(30_000),
      });
      const result = await response.json().catch(() => null);
      if (response.status === 201 && result?.success) {
        for (const { abort } of uploads.current.values()) abort.abort();
        window.scrollTo(0, 0);
        return onSubmitted();
      }
      if (result?.field === 'photos') {
        setPhotos({});
        setFailure('Your photos have expired, so we removed them. Submit again to post without them, or go back and add them again.');
      } else {
        setFailure(`${result?.error ?? 'Something went wrong on our side.'} Your answers are still here.`);
      }
    } catch {
      setFailure('We couldn’t reach BiteBee, so your review isn’t confirmed yet. Your answers are still here. Check your connection and submit again.');
    }
    sendingRef.current = false;
    setSending(false);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (step === 1) return stepOneDone ? go(2) : showMissing();
    if (step === 2) return go(3);
    return stepThreeDone ? void submit() : showMissing();
  }

  const showNameError = badName && (checked[1] || nameTouched);
  const ready = step === 1 ? stepOneDone : step === 3 ? stepThreeDone && !sending : true;
  const remaining = COMMENT_MAX - answers.comment.length;
  const pending = Object.values(photos).filter((p) => p.status === 'uploading').length;
  const failed = Object.values(photos).filter((p) => p.status === 'error').length;

  return (
    <form ref={form} onSubmit={onSubmit} noValidate>
      <p className="text-muted">
        {restaurant.name}
        {order && ` • Order ${order.number}`}
      </p>
      <h1 ref={heading} tabIndex={-1} className="mt-1 text-4xl font-semibold">
        {order && step === 1 ? 'How was your BiteBee experience?' : TITLES[step - 1]}
      </h1>
      <div className="mt-6 mb-10">
        <p className="mb-2 font-semibold text-brand">Step {step} of 3</p>
        <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <span key={n} className={`h-1.5 rounded-full transition-colors duration-300 ${n <= step ? 'bg-brand' : 'bg-line'}`} />
          ))}
        </div>
      </div>

      {step === 1 && (
        <div className="grid gap-9">
          <div>
            <label htmlFor={`${id}-name`} className="mb-2 block text-lg font-semibold">
              Your name
            </label>
            <input
              id={`${id}-name`}
              className="field"
              value={answers.name}
              onChange={(e) => update({ name: e.target.value })}
              onBlur={() => answers.name && setNameTouched(true)}
              autoComplete="name"
              maxLength={NAME_MAX + 20}
              required
              aria-invalid={showNameError ? true : undefined}
              aria-describedby={`${id}-name-help`}
            />
            <p id={`${id}-name-help`} className={`mt-2 text-sm ${showNameError ? 'text-error' : 'text-muted'}`} aria-live="polite">
              {showNameError ? badName : 'Shown publicly with your review.'}
            </p>
          </div>

          <div>
            <StarInput
              name="overall"
              legend="How was your food?"
              legendClassName="mb-1 text-lg font-semibold"
              value={answers.overall}
              onChange={(overall) => update({ overall })}
              invalid={checked[1] && answers.overall === null}
              describedBy={`${id}-overall-error`}
            />
            <p id={`${id}-overall-error`} className="text-sm text-error" aria-live="polite">
              {checked[1] && answers.overall === null && 'Choose from 1 to 5 stars.'}
            </p>
          </div>

          <div>
            <label htmlFor={`${id}-comment`} className="mb-2 block text-lg font-semibold">
              Your review <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea
              id={`${id}-comment`}
              className="field block min-h-40 resize-y"
              value={answers.comment}
              onChange={(e) => update({ comment: e.target.value })}
              maxLength={COMMENT_MAX}
              placeholder="Tell us about your experience"
              aria-describedby={`${id}-comment-help`}
            />
            <p id={`${id}-comment-help`} className="mt-2 text-sm text-muted">
              {remaining.toLocaleString('en-IN')} {remaining === 1 ? 'character' : 'characters'} left
            </p>
          </div>
        </div>
      )}

      {step === 2 && (
        <>
          <p className="mb-5 text-lg text-muted">Rate what you ordered, or skip this step. Ratings and photos are optional.</p>
          <ul className="grid gap-4">
            {dishes.map((dish) => (
              <DishCard
                key={dish.id}
                dish={dish}
                rating={answers.dishRatings[dish.id] ?? null}
                aspects={order && (answers.aspects[dish.id] ?? {})}
                onAspect={(aspect, value) => {
                  const mine = { ...answers.aspects[dish.id] };
                  if (value) mine[aspect] = value;
                  else delete mine[aspect];
                  update({ aspects: { ...answers.aspects, [dish.id]: mine } });
                }}
                photo={photos[dish.id]}
                onRate={(rating) => {
                  const dishRatings = { ...answers.dishRatings };
                  if (rating) dishRatings[dish.id] = rating;
                  else delete dishRatings[dish.id];
                  update({ dishRatings });
                }}
                onAddPhoto={(file) => upload(dish.id, file)}
                onRetry={() => {
                  const last = uploads.current.get(dish.id);
                  if (last) upload(dish.id, last.file, photos[dish.id]?.preview);
                }}
                onRemovePhoto={() => removePhoto(dish.id)}
              />
            ))}
          </ul>
        </>
      )}

      {step === 3 && (
        <div className="grid gap-10">
          <Question
            legend={`Would you recommend ${restaurant.name}?`}
            name="recommend"
            options={[
              [true, 'Yes'],
              [false, 'No'],
            ]}
            value={answers.recommend}
            onChange={(recommend) => update({ recommend })}
            missing={checked[3] === true && answers.recommend === null}
          />
          <Question
            legend="Would you order again?"
            name="order-again"
            options={ORDER_AGAIN}
            value={answers.orderAgain}
            onChange={(orderAgain) => update({ orderAgain })}
            missing={checked[3] === true && answers.orderAgain === null}
          />
          {(pending > 0 || failed > 0) && (
            <p className="text-muted" aria-live="polite">
              {pending > 0 && `${pending === 1 ? 'A photo is' : `${pending} photos are`} still uploading. Submit now to post without ${pending === 1 ? 'it' : 'them'}. `}
              {failed > 0 && `${failed === 1 ? 'A photo' : `${failed} photos`} didn’t upload and won’t be included.`}
            </p>
          )}
        </div>
      )}

      {failure && step === 3 && (
        <p role="alert" className="mt-8 rounded-xl border border-error px-4 py-3 text-error">
          {failure}
        </p>
      )}

      <div className="mt-10 flex gap-3">
        {step > 1 && (
          <button type="button" className="btn btn-quiet" onClick={() => go(step - 1)} disabled={sending}>
            Back
          </button>
        )}
        <button type="submit" className="btn btn-primary flex-1" aria-disabled={!ready}>
          {step < 3 ? 'Next' : sending ? 'Submitting…' : 'Submit Review'}
        </button>
      </div>
    </form>
  );
}

interface QuestionProps<T> {
  legend: string;
  name: string;
  options: [T, string][];
  value: T | null;
  onChange: (value: T) => void;
  missing: boolean;
}

function Question<T extends string | boolean>({ legend, name, options, value, onChange, missing }: QuestionProps<T>) {
  const errorId = `${name}-error`;
  return (
    <fieldset aria-invalid={missing || undefined} aria-describedby={errorId}>
      <legend className="mb-4 font-display text-2xl font-semibold text-balance">{legend}</legend>
      <div className={`grid gap-3 ${options.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {options.map(([option, label]) => (
          <label key={label} className={`choice ${missing ? 'border-error' : ''}`}>
            <input type="radio" name={name} checked={value === option} onChange={() => onChange(option)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
      <p id={errorId} className="mt-2 text-sm text-error" aria-live="polite">
        {missing && 'Choose an answer.'}
      </p>
    </fieldset>
  );
}

function Confirmation({ restaurant, answers }: { restaurant: Props['restaurant']; answers: Answers }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const row = (label: string, value: ReactNode) => (
    <div className="flex items-center justify-between gap-4 border-t border-line py-4">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
  return (
    <div>
      <p className="text-muted">{restaurant.name}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-1 text-4xl font-semibold">
        Thank you, {cleanName(answers.name)}
      </h1>
      <p className="mt-3 mb-8 text-lg text-muted" role="status">
        Your review has been submitted and is on the restaurant page.
      </p>
      <dl className="mb-8 border-b border-line text-lg">
        {row('Your food', <Stars value={answers.overall ?? 0} />)}
        {row('Would recommend', answers.recommend ? 'Yes' : 'No')}
        {row('Would order again', ORDER_AGAIN.find(([value]) => value === answers.orderAgain)?.[1])}
      </dl>
      <Link href={`/restaurant/${restaurant.id}`} className="btn btn-primary w-full">
        See it on the restaurant page
      </Link>
    </div>
  );
}

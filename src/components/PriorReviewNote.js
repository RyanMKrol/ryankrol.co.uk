import { formatReviewDate } from '../lib/dateFormat';
import { isSameTitle } from '../lib/reviewGroups';

function describe(review) {
  return [
    review.watchedUpTo ? `Up to season ${review.watchedUpTo}` : null,
    `${review.rating}/5`,
    formatReviewDate(review.date),
  ].filter(Boolean).join(' · ');
}

/**
 * Shown on the add forms once a TMDB match is picked that already has reviews. If the typed
 * title differs from the saved one the reviews won't share a card, so it offers the saved title.
 */
export default function PriorReviewNote({ reviews, tmdbId, title, onUseTitle }) {
  if (reviews.length === 0) return null;

  const matching = reviews.filter((review) => isSameTitle(review, { tmdbId, title }));

  if (matching.length === 0) {
    const savedTitle = reviews[0].title;
    return (
      <div className="prior-review-note">
        <strong>You reviewed this match as &ldquo;{savedTitle}&rdquo;</strong>
        <p>Use the same title if you want both reviews on one card.</p>
        <button type="button" className="review-expand-btn" onClick={() => onUseTitle(savedTitle)}>
          Use that title
        </button>
      </div>
    );
  }

  return (
    <div className="prior-review-note">
      <strong>You&apos;ve reviewed this before</strong>
      {matching.map((review) => <p key={review.id}>{describe(review)}</p>)}
      <p>Your new review will be added to the same card.</p>
    </div>
  );
}

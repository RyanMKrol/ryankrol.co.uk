import PillGroup from './PillGroup';
import { formatReviewDate } from '../lib/dateFormat';

/** On the edit forms: choose which review to edit when a show or film has more than one. */
export default function ReviewPicker({ reviews, currentId, onPick }) {
  if (reviews.length < 2) return null;

  return (
    <div className="collection-form-group">
      <p className="collection-form-label">Which review are you editing?</p>
      <PillGroup
        options={reviews.map((review) => ({
          value: review.id,
          label: review.watchedUpTo ? `Up to season ${review.watchedUpTo}` : formatReviewDate(review.date),
        }))}
        value={currentId}
        onChange={onPick}
      />
    </div>
  );
}

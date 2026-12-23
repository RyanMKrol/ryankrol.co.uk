import { useState } from 'react';
import { useRouter } from 'next/router';
import StarRating from '../../../components/StarRating';
import TmdbSearch from '../../../components/TmdbSearch';
import MarkdownEditor from '../../../components/MarkdownEditor';
import Markdown from '../../../components/Markdown';
import PriorReviewNote from '../../../components/PriorReviewNote';
import { isSameTitle, suggestNextSeason } from '../../../lib/reviewGroups';
import { usePriorReviews } from '../../../hooks/usePriorReviews';

export default function AddTVReview() {
  const [formData, setFormData] = useState({
    title: '',
    rating: 0,
    gist: '',
    watchedUpTo: null, // null = not touched yet, so the suggested season shows
    password: ''
  });
  const [tmdbMatch, setTmdbMatch] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);
  const router = useRouter();
  const priorReviews = usePriorReviews('tv', tmdbMatch?.tmdbId);
  const suggestedSeason = suggestNextSeason(
    priorReviews.filter((review) => isSameTitle(review, { tmdbId: tmdbMatch?.tmdbId, title: formData.title }))
  );
  const watchedUpTo = formData.watchedUpTo ?? suggestedSeason ?? '';

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleRatingChange = (rating) => {
    setFormData({
      ...formData,
      rating
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setHasAttemptedSubmit(true);

    if (!tmdbMatch) {
      setMessage('Search and select a TMDB match before saving');
      setMessageType('error');
      return;
    }

    setLoading(true);
    setMessage('');

    const body = {
      ...formData,
      watchedUpTo,
      tmdbId: tmdbMatch.tmdbId,
      mediaType: tmdbMatch.mediaType,
      posterPath: tmdbMatch.posterPath,
      tmdbOverview: tmdbMatch.overview,
      tmdbDate: tmdbMatch.date,
    };

    try {
      const response = await fetch('/api/reviews/tv/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage('TV show review added successfully!');
        setMessageType('success');
        setTimeout(() => {
          router.push('/reviews/tv');
        }, 2000);
      } else {
        setMessage(result.message || 'Error adding review');
        setMessageType('error');
      }
    } catch (error) {
      setMessage('Error adding review');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="review-container">
      <h1 className="page-title">add tv show review</h1>

      <div className="collection-form-card">
        {message && (
          <div className={`collection-form-message ${messageType === 'success' ? 'collection-form-message-success' : 'collection-form-message-error'}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="collection-form-group">
            <label className="collection-form-label" htmlFor="title">Title</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              className="collection-form-input"
              required
            />
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label">TMDB Match</label>
            <TmdbSearch
              mediaType="tv"
              query={formData.title}
              onSelect={setTmdbMatch}
            />
            <PriorReviewNote
              reviews={priorReviews}
              tmdbId={tmdbMatch?.tmdbId}
              title={formData.title}
              onUseTitle={(title) => setFormData((current) => ({ ...current, title }))}
            />
            {hasAttemptedSubmit && !tmdbMatch && (
              <p className="collection-form-message collection-form-message-error">
                Search and select a TMDB match before saving
              </p>
            )}
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label" htmlFor="watchedUpTo">Watched up to season (optional)</label>
            <input
              type="number"
              id="watchedUpTo"
              name="watchedUpTo"
              min="1"
              max="100"
              step="1"
              value={watchedUpTo}
              onChange={handleInputChange}
              className="collection-form-input season-input"
            />
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label">Rating</label>
            <StarRating rating={formData.rating} onRatingChange={handleRatingChange} />
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label" htmlFor="gist">Review</label>
            <MarkdownEditor
              id="gist"
              name="gist"
              value={formData.gist}
              onChange={handleInputChange}
              className="collection-form-textarea"
              placeholder="Share your thoughts about this TV show..."
              required
            />
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label">Preview</label>
            <Markdown>{formData.gist}</Markdown>
          </div>

          <div className="collection-form-group">
            <label className="collection-form-label" htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleInputChange}
              className="collection-form-input"
              required
            />
          </div>

          <button
            type="submit"
            className="collection-form-button"
            disabled={loading || formData.rating === 0 || !tmdbMatch}
          >
            {loading ? 'Adding Review...' : 'Add Review'}
          </button>
        </form>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';

/** Reviews already saved against a TMDB match. `type` is the API path segment: 'tv' or 'movies'. */
export function usePriorReviews(type, tmdbId) {
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    setReviews([]);
    if (!tmdbId) return undefined;

    let cancelled = false;
    async function load() {
      try {
        const response = await fetch(`/api/reviews/${type}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (!cancelled) setReviews(data.filter((review) => review.tmdbId === tmdbId));
      } catch (err) {
        // Only the "you've reviewed this before" note depends on this, so saving still works.
        console.error('Could not look up earlier reviews:', err);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [type, tmdbId]);

  return reviews;
}

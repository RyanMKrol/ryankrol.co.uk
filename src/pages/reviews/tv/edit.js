import { useState, useEffect } from 'react';
import Link from 'next/link';
import ReviewCard from '../../../components/ReviewCard';
import { groupReviews } from '../../../lib/reviewGroups';
import MasonryColumns from '../../../components/MasonryColumns';
import useResponsiveColumnCount from '../../../hooks/useResponsiveColumnCount';

export default function EditTVShows() {
  const [tvShows, setTvShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const columnCount = useResponsiveColumnCount(3, 900);

  useEffect(() => {
    async function fetchTvShows() {
      try {
        const response = await fetch('/api/reviews/tv');
        if (!response.ok) throw new Error('Failed to fetch TV shows');
        const data = await response.json();
        
        // Sort by date (most recent first)
        const sortedTvShows = groupReviews(data).sort((a, b) => {
          const dateA = new Date(a.date.split('-').reverse().join('-'));
          const dateB = new Date(b.date.split('-').reverse().join('-'));
          return dateB - dateA;
        });
        setTvShows(sortedTvShows);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchTvShows();
  }, []);

  if (loading) {
    return (
      <div className="review-container">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading TV shows...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="review-container">
        <div className="loading-container">
          <p className="error-text">Error: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="review-container">
      <h1 className="page-title">edit tv show reviews</h1>
      <Link href="/reviews/tv/backfill" className="backfill-link">
        Backfill metadata
      </Link>

      <MasonryColumns
        items={tvShows}
        columnCount={columnCount}
        className="poster-banner-grid"
        columnClassName="poster-banner-grid-col"
        renderItem={(tvShow) => (
          <div key={tvShow.id} className="review-edit-card">
            <div className="review-edit-header">
              <Link
                href={`/reviews/tv/edit/${encodeURIComponent(tvShow.id)}`}
                className="review-edit-button"
              >
                Edit
              </Link>
            </div>
            <ReviewCard
              item={tvShow}
              type="tv"
              isLast={false}
              styleVariant="poster-banner"
            />
          </div>
        )}
      />

      <style jsx>{`
        .backfill-link {
          display: inline-block;
          margin-bottom: 1rem;
          color: var(--color-accent-secondary);
        }
      `}</style>
    </div>
  );
}
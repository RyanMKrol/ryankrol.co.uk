import { useState, useEffect } from 'react';
import Head from 'next/head';
import Markdown from '../../components/Markdown';
import { formatReviewDate } from '../../lib/dateFormat';
import { layoutWall } from '../../lib/hotTakes';

export default function HotTakesPage() {
  const [hotTakes, setHotTakes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchHotTakes() {
      try {
        const response = await fetch('/api/hot-takes');
        if (response.ok) {
          const data = await response.json();
          setHotTakes(data || []);
        } else {
          setError('Failed to fetch hot takes');
        }
      } catch (err) {
        setError('Error fetching hot takes');
      } finally {
        setLoading(false);
      }
    }

    fetchHotTakes();
  }, []);

  return (
    <>
      <Head>
        <title>Hot Takes - ryankrol.co.uk</title>
      </Head>

      <div className="container">

        <h1 className="page-title">hot takes</h1>
        <p className="hot-takes-intro">Opinions I will not be taking questions on.</p>

        {loading && (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            Loading hot takes...
          </div>
        )}

        {error && (
          <div className="inline-error">
            {error}
          </div>
        )}

        {!loading && !error && hotTakes.length === 0 && (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            No hot takes yet.
          </div>
        )}

        {!loading && !error && hotTakes.length > 0 && (
          <ul className="hot-takes-wall">
            {layoutWall(hotTakes).map((take) => (
              <li
                key={take.id}
                className="hot-takes-item"
                style={{
                  '--tile-span': take.span,
                  '--tile-bg': take.color.background,
                  '--tile-ink': take.color.ink,
                }}
              >
                <div className={`hot-takes-text hot-takes-text-${take.size}`}>
                  <Markdown inline>{take.text}</Markdown>
                </div>
                <span className="hot-takes-date">{formatReviewDate(take.date)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <style jsx>{`
        .hot-takes-intro {
          margin: 0.875rem 0 2.5rem;
          font-family: var(--font-body);
          font-size: 1.125rem;
          color: var(--color-text-secondary);
        }
        .hot-takes-wall {
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          gap: 14px;
          list-style: none;
          padding: 0;
          margin: 0;
        }
        .hot-takes-item {
          grid-column: span var(--tile-span);
          container-type: inline-size;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 1.5rem;
          min-height: 290px;
          padding: 1.625rem;
          border-radius: var(--radius-card);
          background: var(--tile-bg);
          color: var(--tile-ink);
        }
        .hot-takes-text {
          font-family: var(--font-display);
          font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1;
          text-wrap: balance;
          white-space: pre-line;
          overflow-wrap: break-word;
        }
        .hot-takes-text :global(a) {
          color: inherit;
          text-decoration: underline;
        }
        /* cqi is relative to the tile, so the same take is set larger on a wider tile. */
        .hot-takes-text-xl { font-size: clamp(1.625rem, 15cqi, 6.5rem); }
        .hot-takes-text-l { font-size: clamp(1.375rem, 11.5cqi, 4.625rem); }
        .hot-takes-text-m { font-size: clamp(1.375rem, 9.4cqi, 3.875rem); }
        .hot-takes-text-s { font-size: clamp(1.25rem, 6cqi, 2.5rem); line-height: 1.1; letter-spacing: -0.02em; }
        .hot-takes-text-xs { font-size: clamp(1.0625rem, 4cqi, 1.625rem); line-height: 1.25; letter-spacing: -0.01em; }
        .hot-takes-date {
          font-family: var(--font-mono);
          font-size: 0.8125rem;
        }
        :global(html.matrix-active) .hot-takes-item {
          background: var(--color-surface);
          color: var(--color-text);
          border: 1px solid var(--color-border-strong);
          border-radius: 0;
        }
        @media (max-width: 768px) {
          .hot-takes-intro {
            margin-bottom: 1.75rem;
          }
          .hot-takes-wall {
            gap: 10px;
          }
          .hot-takes-item {
            grid-column: 1 / -1;
            min-height: 200px;
          }
        }
      `}</style>
    </>
  );
}

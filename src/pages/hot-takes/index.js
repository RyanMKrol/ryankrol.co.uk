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
                  '--type-size': `${take.type.size}cqi`,
                  '--type-leading': take.type.lineHeight,
                  '--phone-type-size': `${take.phone.size}cqi`,
                  '--phone-type-leading': take.phone.lineHeight,
                }}
              >
                <div className="hot-takes-text">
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
          padding: 1.625rem;
          border-radius: var(--radius-card);
          background: var(--tile-bg);
          color: var(--tile-ink);
        }
        .hot-takes-text {
          font-family: var(--font-display);
          font-weight: 800;
          letter-spacing: -0.03em;
          /* cqi is a share of the tile's text width. The rem floor keeps long takes readable on small laptops. */
          font-size: max(1.0625rem, var(--type-size));
          line-height: var(--type-leading);
          text-wrap: balance;
          white-space: pre-line;
          overflow-wrap: break-word;
        }
        .hot-takes-text :global(a) {
          color: inherit;
          font-family: inherit;
          text-decoration: underline;
        }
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
        /* Too narrow to share a row: one tile per row, each as tall as its take. */
        @media (max-width: 900px) {
          .hot-takes-item {
            grid-column: 1 / -1;
          }
          .hot-takes-text {
            font-size: clamp(1.0625rem, var(--phone-type-size), 9rem);
            line-height: var(--phone-type-leading);
          }
        }
        @media (max-width: 768px) {
          .hot-takes-intro {
            margin-bottom: 1.75rem;
          }
          .hot-takes-wall {
            gap: 10px;
          }
        }
      `}</style>
    </>
  );
}

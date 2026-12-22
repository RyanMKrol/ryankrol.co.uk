import Head from 'next/head';
import Link from 'next/link';
import { TOOLS, toolHref } from '../../lib/tools';

export default function ToolsPage() {
  return (
    <>
      <Head>
        <title>Tools - ryankrol.co.uk</title>
      </Head>

      <div className="container">
        <div className="collection-review-header">
          <div className="collection-review-title-group">
            <h1 className="page-title">tools</h1>
            <p className="collection-review-meta">little things I built because I use them</p>
          </div>
        </div>

        <div className="tools-grid">
          {TOOLS.map((tool) => (
            <Link key={tool.slug} href={toolHref(tool)} className="tool-card">
              <h2 className="tool-card-name">{tool.name}</h2>
              <p className="tool-card-description">{tool.description}</p>
              <span className="tool-card-open" aria-hidden="true">Open →</span>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

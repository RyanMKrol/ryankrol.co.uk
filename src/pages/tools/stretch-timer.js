import Head from 'next/head';
import Link from 'next/link';
import StretchTimer from '../../components/StretchTimer';

export default function StretchTimerPage() {
  return (
    <>
      <Head>
        <title>Stretch timer - ryankrol.co.uk</title>
      </Head>

      <div className="container tool-page">
        <Link href="/tools" className="tool-back-link">← tools</Link>
        <h1 className="page-title">stretch timer</h1>
        <StretchTimer />
      </div>
    </>
  );
}

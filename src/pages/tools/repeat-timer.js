import Head from 'next/head';
import Link from 'next/link';
import RepeatTimer from '../../components/RepeatTimer';

export default function RepeatTimerPage() {
  return (
    <>
      <Head>
        <title>Repeat timer - ryankrol.co.uk</title>
      </Head>

      <div className="container tool-page">
        <Link href="/tools" className="tool-back-link">← tools</Link>
        <h1 className="page-title">repeat timer</h1>
        <RepeatTimer />
      </div>
    </>
  );
}

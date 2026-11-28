import type { Metadata } from 'next';
import Link from 'next/link';
import SecondaryPage from '@/components/SecondaryPage';

export const metadata: Metadata = {
  title: 'API docs · Sayed\'s Trakt Tracker',
  description: 'Read-only JSON API over a daily snapshot of my Trakt.tv data',
};

const ENDPOINTS: { path: string; params?: string; description: string }[] = [
  { path: '/api/trakt', description: 'Index of the data snapshot and when it last changed' },
  { path: '/api/trakt/user/profile', description: 'Trakt profile' },
  { path: '/api/trakt/user/stats', description: 'Watched counts and watch time (rebuilt from watched data)' },
  { path: '/api/trakt/user/history', params: 'type=movies|shows', description: 'Most recent 100 plays per type' },
  { path: '/api/trakt/user/watched', params: 'type=movies|shows', description: 'Everything watched, with play counts; shows include per-season episode progress' },
  { path: '/api/trakt/user/watchlist', params: 'type=movies|shows', description: 'Watchlist, ranked' },
  { path: '/api/trakt/user/lists', description: 'Public lists' },
  { path: '/api/trakt/user/lists/{slug}', description: 'Items of one list, each with a resolved poster URL' },
  { path: '/api/trakt/user/comments', description: 'Comments and reviews' },
  { path: '/api/trakt/search', params: 'q=…&type=all|movies|shows', description: 'Title search across watched, watchlist and history' },
  { path: '/api/images', params: 'type=movies|shows&category=posters|backdrops&tmdb_id=…[&season=N]', description: '302 redirect to an optimized image on the CDN' },
  { path: '/api/images/random-backdrop', description: 'A random backdrop URL' },
];

export default function DocsPage() {
  return (
    <SecondaryPage>
      <div className="max-w-4xl">
        <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">API reference</h1>
        <p className="mt-3 max-w-2xl text-zinc-400">
          Read-only JSON over a snapshot of my Trakt.tv data. A GitHub Action refreshes it daily and the site redeploys
          only when something changed. All endpoints are <code className="text-zinc-200">GET</code>, return{' '}
          <code className="text-zinc-200">{'{ metadata, data }'}</code> unless noted, and allow cross-origin requests.
        </p>

        <h2 className="mb-4 mt-10 text-xl font-semibold">Endpoints</h2>
        <ul className="overflow-hidden rounded-xl border border-white/10">
          {ENDPOINTS.map((e) => (
            <li key={e.path} className="grid gap-1 border-t border-white/10 bg-white/[0.02] px-4 py-4 first:border-t-0 sm:grid-cols-2 sm:gap-6 sm:px-5">
              <code className="min-w-0 break-all font-mono text-sm text-red-300">
                {e.path}
                {e.params && <span className="text-zinc-500">?{e.params}</span>}
              </code>
              <p className="text-sm text-zinc-400">{e.description}</p>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/api-test"
            className="rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-red-500"
          >
            Try the endpoints
          </Link>
          <a
            href="https://github.com/abusayed0206/trakt/blob/main/API_DOCUMENTATION.md"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-white/10 px-5 py-2 text-sm font-medium text-zinc-100 ring-1 ring-white/10 transition hover:bg-white/15"
          >
            Full reference on GitHub
          </a>
        </div>
      </div>
    </SecondaryPage>
  );
}

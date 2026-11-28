'use client';

import { useState } from 'react';
import Link from 'next/link';
import SecondaryPage from '@/components/SecondaryPage';

interface ApiEndpoint {
  name: string;
  url: string;
  description: string;
  method: 'GET' | 'POST';
}

const API_ENDPOINTS: ApiEndpoint[] = [
  { name: 'Index', url: '/api/trakt', description: 'Main index with data structure', method: 'GET' },
  { name: 'User Profile', url: '/api/trakt/user/profile', description: 'User profile information', method: 'GET' },
  { name: 'User Stats', url: '/api/trakt/user/stats', description: 'User statistics overview', method: 'GET' },

  // History endpoints
  { name: 'All History', url: '/api/trakt/user/history', description: 'Complete watch history', method: 'GET' },
  { name: 'Movie History', url: '/api/trakt/user/history?type=movies', description: 'Movie watch history only', method: 'GET' },
  { name: 'Show History', url: '/api/trakt/user/history?type=shows', description: 'Show watch history only', method: 'GET' },

  // Watched endpoints
  { name: 'All Watched', url: '/api/trakt/user/watched', description: 'All watched content', method: 'GET' },
  { name: 'Watched Movies', url: '/api/trakt/user/watched?type=movies', description: 'Watched movies with play counts', method: 'GET' },
  { name: 'Watched Shows', url: '/api/trakt/user/watched?type=shows', description: 'Watched shows with episodes', method: 'GET' },

  // Watchlist endpoints
  { name: 'All Watchlist', url: '/api/trakt/user/watchlist', description: 'Complete watchlist', method: 'GET' },
  { name: 'Movie Watchlist', url: '/api/trakt/user/watchlist?type=movies', description: 'Movie watchlist only', method: 'GET' },
  { name: 'Show Watchlist', url: '/api/trakt/user/watchlist?type=shows', description: 'Show watchlist only', method: 'GET' },

  // Comments and Lists
  { name: 'Comments', url: '/api/trakt/user/comments', description: 'User comments', method: 'GET' },
  { name: 'Lists', url: '/api/trakt/user/lists', description: 'User created lists', method: 'GET' },
  { name: 'Personal MDBList Items', url: '/api/trakt/user/lists/personal-mdblist', description: 'Items in Personal MDBList', method: 'GET' },
  { name: 'Series Watchlist 2025 Items', url: '/api/trakt/user/lists/series-watchlist-for-2025', description: 'Items in Series Watchlist for 2025', method: 'GET' },
  { name: 'Anticipated Movies Items', url: '/api/trakt/user/lists/anticipated-movies', description: 'Items in Anticipated Movies list', method: 'GET' },


  // Search endpoints
  { name: 'Search Movies', url: '/api/trakt/search?q=inception&type=movies', description: 'Search for movies', method: 'GET' },
  { name: 'Search Shows', url: '/api/trakt/search?q=breaking&type=shows', description: 'Search for shows', method: 'GET' },
];

export default function ApiTestPage() {
  const [selectedEndpoint, setSelectedEndpoint] = useState<ApiEndpoint | null>(null);
  const [response, setResponse] = useState<unknown>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cacheStatus, setCacheStatus] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchData = async (endpoint: ApiEndpoint) => {
    setLoading(true);
    setError(null);
    setSelectedEndpoint(endpoint);
    setResponse(null);

    try {
      const response = await fetch(endpoint.url, {
        method: endpoint.method,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      setResponse(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setResponse(null);
    } finally {
      setLoading(false);
    }
  };

  const clearCache = async () => {
    setLoading(true);
    setCacheStatus('');

    try {
      const response = await fetch('/api/trakt', { method: 'POST' });
      const data = await response.json() as { message?: string };
      if (!response.ok) throw new Error(`Cache clear failed (HTTP ${response.status})`);
      setCacheStatus(data.message || 'Cache cleared');
    } catch (err) {
      setCacheStatus(err instanceof Error ? err.message : 'Failed to clear cache');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    if (!searchQuery.trim()) return;

    const searchEndpoint: ApiEndpoint = {
      name: `Search: "${searchQuery}"`,
      url: `/api/trakt/search?q=${encodeURIComponent(searchQuery)}`,
      description: `Search results for "${searchQuery}"`,
      method: 'GET',
    };

    fetchData(searchEndpoint);
  };

  return (
    <SecondaryPage>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">API explorer</h1>
          <p className="mt-3 text-zinc-400">Run requests against the Trakt snapshot and inspect the JSON response.</p>
        </div>
        <Link href="/docs" className="rounded-full bg-white/10 px-4 py-2 text-sm hover:bg-white/15">API reference</Link>
      </header>

      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <form
          className="flex min-w-0 flex-1 gap-2 max-sm:basis-full"
          onSubmit={event => {
            event.preventDefault();
            if (!loading) handleSearch();
          }}
        >
          <input
            type="search"
            aria-label="Search for movies or shows"
            value={searchQuery}
            onChange={event => setSearchQuery(event.target.value)}
            placeholder="Search movies or shows"
            className="min-w-0 flex-1 rounded-full bg-zinc-950 px-4 py-2 text-sm ring-1 ring-white/15 focus:outline-2 focus:outline-red-400"
          />
          <button
            type="submit"
            disabled={loading || !searchQuery.trim()}
            className="rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
          >
            Search
          </button>
        </form>
        <button
          type="button"
          onClick={clearCache}
          disabled={loading}
          className="rounded-full px-4 py-2 text-sm ring-1 ring-white/15 hover:bg-white/10 disabled:opacity-50"
        >
          Clear cache
        </button>
        {cacheStatus && <p role="status" className="basis-full text-sm text-zinc-300">{cacheStatus}</p>}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {/* Endpoints List */}
        <div className="bg-white/[0.03] rounded-xl ring-1 ring-white/10 p-4 sm:p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Endpoints</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto lg:max-h-[32rem]">
            {API_ENDPOINTS.map(endpoint => (
              <button
                key={endpoint.url}
                onClick={() => fetchData(endpoint)}
                disabled={loading}
                aria-pressed={selectedEndpoint?.url === endpoint.url}
                className={`w-full text-left p-3 rounded border transition-colors ${
                  selectedEndpoint?.url === endpoint.url
                    ? 'bg-red-500/10 border-red-500/40'
                    : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06]'
                } disabled:opacity-50`}
              >
                <div className="font-medium text-white">{endpoint.name}</div>
                <div className="text-sm text-zinc-400">{endpoint.description}</div>
                <div className="break-all font-mono text-xs text-red-300">{endpoint.method} {endpoint.url}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Response Display */}
        <div className="bg-white/[0.03] rounded-xl ring-1 ring-white/10 p-4 sm:p-6">
          <h2 className="text-xl font-semibold text-white mb-4">Response</h2>

          {selectedEndpoint && (
            <div className="mb-4 p-3 bg-black/40 rounded ring-1 ring-white/10">
              <div className="font-medium">{selectedEndpoint.name}</div>
              <div className="break-all font-mono text-sm text-zinc-400">
                {selectedEndpoint.method} {selectedEndpoint.url}
              </div>
            </div>
          )}

          {loading && (
            <div role="status" className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
              <span className="ml-2 text-zinc-400">Loading...</span>
            </div>
          )}

          {error && (
            <div role="alert" className="bg-red-500/10 border border-red-500/30 rounded p-4 mb-4">
              <div className="font-medium text-red-300">Error</div>
              <div className="text-red-300">{error}</div>
            </div>
          )}

          {response !== null && !loading && (
            <div className="bg-black/40 rounded ring-1 ring-white/10 p-4 max-h-[28rem] overflow-auto">
              <pre className="text-sm text-zinc-200 whitespace-pre-wrap break-words">
                {typeof response === 'string'
                  ? response
                  : JSON.stringify(response, null, 2)}
              </pre>
            </div>
          )}

          {!selectedEndpoint && !loading && !error && (
            <div className="text-center py-8 text-zinc-500">
              Select an endpoint to see the response
            </div>
          )}
        </div>
      </div>

    </SecondaryPage>
  );
}

import Link from 'next/link';
import SecondaryPage from '@/components/SecondaryPage';

export default function NotFound() {
  return (
    <SecondaryPage>
      <div className="max-w-lg py-12 sm:py-24">
        <p className="mb-3 text-sm font-semibold text-red-400">404</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Page not found</h1>
        <p className="mt-4 text-zinc-400">Check the URL or return to the dashboard to browse movies and shows.</p>
        <Link href="/" className="mt-7 inline-flex rounded-full bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-500">
          Return to dashboard
        </Link>
      </div>
    </SecondaryPage>
  );
}

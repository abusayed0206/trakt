import Link from 'next/link';
import type { ReactNode } from 'react';

export default function SecondaryPage({
  children,
  artwork,
}: {
  children: ReactNode;
  artwork?: ReactNode;
}) {
  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      {artwork && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[32rem] overflow-hidden">
          {artwork}
          <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/55 via-zinc-950/70 to-zinc-950" />
        </div>
      )}
      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-8">
        <nav aria-label="Dashboard" className="mb-8 border-b border-white/10 py-5 sm:mb-12">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-zinc-300 transition hover:text-white">
            <span aria-hidden="true">←</span> Dashboard
          </Link>
        </nav>
        {children}
      </div>
    </main>
  );
}

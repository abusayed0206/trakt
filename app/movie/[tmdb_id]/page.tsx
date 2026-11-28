import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FaCalendar, FaStar, FaPlay, FaCheckCircle, FaBookmark } from 'react-icons/fa';
import { getMovieDetails } from '@/lib/services/title-details';
import { getImageUrl } from '@/lib/imageIndex';
import DetailImage from '@/components/DetailImage';
import SecondaryPage from '@/components/SecondaryPage';
import { TraktDataService } from '@/lib/services/trakt-data';
import { detailImageSources } from '@/lib/utils/image-proxy';
import { Icons } from '@/lib/utils/icons';
import { getImdbUrl, getTmdbUrl, getLetterboxdUrl } from '@/lib/utils/media';

interface MoviePageProps {
  params: Promise<{
    tmdb_id: string;
  }>;
}

export async function generateMetadata({ params }: MoviePageProps): Promise<Metadata> {
  const { tmdb_id } = await params;
  const movie = await getMovieDetails(tmdb_id);
  if (!movie) return { title: 'Movie Not Found' };
  const year = movie.year || movie.release_date.slice(0, 4);

  return {
    title: year ? `${movie.title} (${year})` : movie.title,
    description: movie.overview || `Details about ${movie.title}`,
    robots: { index: false, follow: true },
  };
}

export default async function MoviePage({ params }: MoviePageProps) {
  const { tmdb_id } = await params;
  const movie = await getMovieDetails(tmdb_id);
  if (!movie) notFound();

  const year = movie.year ? String(movie.year) : movie.release_date.slice(0, 4);
  const poster = detailImageSources(getImageUrl('movies', 'posters', movie.id, { width: 640 }), movie.poster_path);
  const backdrop = detailImageSources(getImageUrl('movies', 'backdrops', movie.id, { width: 1600 }), movie.backdrop_path, 'w1280');

  // Fetch user data to determine watch status
  const data = TraktDataService.getInstance();
  const watchedMovies = data.getUserWatchedMovies()?.data ?? [];
  const watchlist = data.getUserWatchlistMovies()?.data ?? [];
  const history = data.getUserHistoryMovies()?.data ?? [];

  // Check if movie is watched
  const watchedMovie = watchedMovies.find(m => m.movie.ids.tmdb === parseInt(tmdb_id));
  const isWatched = !!watchedMovie;

  // Check if movie is in watchlist
  const watchlistItem = watchlist.find(w => w.movie?.ids.tmdb === parseInt(tmdb_id));
  const inWatchlist = !!watchlistItem;

  const recentIds = new Set<number>();
  const recentMovies = history.filter(item => {
    const id = item.movie?.ids.tmdb;
    if (!id || id === movie.id || recentIds.has(id)) return false;
    recentIds.add(id);
    return true;
  }).slice(0, 10);

  // Get director and main cast
  const director = movie.credits?.crew.find(c => c.job === 'Director');
  const mainCast = movie.credits?.cast.slice(0, 10) || [];

  // Get trailer
  const trailer = movie.videos?.results.find(v => v.type === 'Trailer' && v.site === 'YouTube');

  // Format runtime
  const formatRuntime = (minutes?: number) => {
    if (!minutes) return 'N/A';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  // Format money
  const formatMoney = (amount?: number) => {
    if (!amount) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <SecondaryPage artwork={
      <DetailImage sources={backdrop} alt="" className="h-full w-full object-cover object-top" eager placeholder={false} />
    }>
      <div className="grid items-start gap-6 sm:grid-cols-[minmax(9rem,1fr)_3fr] sm:gap-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12">
        <DetailImage
          sources={poster}
          alt={`${movie.title} poster`}
          className="aspect-[2/3] w-40 rounded-lg bg-zinc-900 object-cover ring-1 ring-white/15 sm:w-full"
          eager
        />

        {/* Info */}
        <div className="flex-1">
          {/* Title Section */}
          <header className="mb-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-red-400">Movie</p>
            <h1 className="mb-3 text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              {movie.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-zinc-300 text-sm sm:text-base">
              {year && <span>{year}</span>}
              {!!movie.runtime && (
                <>
                  <span>•</span>
                  <span>{formatRuntime(movie.runtime)}</span>
                </>
              )}
              {movie.status && (
                <>
                  <span className="hidden sm:inline">•</span>
                  <span className="px-2 lg:px-3 py-1 bg-zinc-700/50 rounded-full text-xs lg:text-sm">{movie.status}</span>
                </>
              )}
            </div>
          </header>

          {movie.tagline && (
            <p className="text-zinc-400 italic text-base lg:text-lg mb-4 lg:mb-6 border-l-4 border-red-500 pl-3 lg:pl-4">
              &ldquo;{movie.tagline}&rdquo;
            </p>
          )}

          {/* Status Badges */}
          <div className="flex gap-2 lg:gap-3 mb-4 lg:mb-6 flex-wrap">
            {isWatched && (
              <div className="flex items-center gap-2 bg-green-500/20 text-green-400 px-3 lg:px-4 py-1.5 lg:py-2 rounded-full text-xs lg:text-sm font-medium border border-green-500/30">
                <FaCheckCircle />
                <span>Watched{watchedMovie?.plays && watchedMovie.plays > 1 ? ` (${watchedMovie.plays}x)` : ''}</span>
              </div>
            )}
            {inWatchlist && (
              <div className="flex items-center gap-2 bg-blue-500/20 text-blue-400 px-3 lg:px-4 py-1.5 lg:py-2 rounded-full text-xs lg:text-sm font-medium border border-white/10">
                <FaBookmark />
                <span>In Watchlist (#{watchlistItem?.rank})</span>
              </div>
            )}
          </div>

          {/* Rating & Meta */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 lg:gap-4 mb-4 lg:mb-6">
            {movie.vote_average !== undefined && (
              <div className="rounded-lg border border-white/10 bg-zinc-950/65 p-3">
                <div className="flex items-center gap-2 mb-1">
                  <FaStar className="text-yellow-500 text-sm lg:text-base" />
                  <span className="text-xl lg:text-2xl font-bold text-white">{movie.vote_average.toFixed(1)}</span>
                </div>
                <p className="text-zinc-400 text-xs lg:text-sm">{movie.vote_count?.toLocaleString()} votes</p>
              </div>
            )}
            {!!movie.budget && movie.budget > 0 && (
              <div className="rounded-lg border border-white/10 bg-zinc-950/65 p-3">
                <p className="text-zinc-400 text-xs lg:text-sm mb-1">Budget</p>
                <p className="text-white font-semibold text-sm lg:text-base">{formatMoney(movie.budget)}</p>
              </div>
            )}
            {!!movie.revenue && movie.revenue > 0 && (
              <div className="rounded-lg border border-white/10 bg-zinc-950/65 p-3">
                <p className="text-zinc-400 text-xs lg:text-sm mb-1">Revenue</p>
                <p className="text-white font-semibold text-sm lg:text-base">{formatMoney(movie.revenue)}</p>
              </div>
            )}
            <div className="rounded-lg border border-white/10 bg-zinc-950/65 p-3">
              <div className="flex items-center gap-2 mb-1">
                <FaCalendar className="text-zinc-400 text-sm lg:text-base" />
                <p className="text-zinc-400 text-xs lg:text-sm">Release</p>
              </div>
              <p className="text-white font-semibold text-sm lg:text-base">{movie.release_date ? new Date(movie.release_date).toLocaleDateString('en', { dateStyle: 'medium', timeZone: 'UTC' }) : year || '—'}</p>
            </div>
          </div>

          {/* Genres */}
          {movie.genres && movie.genres.length > 0 && (
            <div className="mb-4 lg:mb-6">
              <div className="flex gap-2 flex-wrap">
                {movie.genres.map(genre => (
                  <span
                    key={genre.id}
                    className="bg-white/5 text-zinc-200 px-3 lg:px-4 py-1.5 lg:py-2 rounded-full text-xs lg:text-sm font-medium border border-white/10"
                  >
                    {genre.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* External Links */}
          <div className="flex gap-3 lg:gap-4 mb-6 lg:mb-8 flex-wrap">
            {movie.imdb_id && (
              <>
                <Link
                  href={getLetterboxdUrl(movie.imdb_id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 lg:p-3 bg-zinc-800/70 backdrop-blur-sm hover:bg-zinc-700 rounded-lg lg:rounded-xl transition-all duration-300 hover:scale-110 border border-zinc-700"
                  title="View on Letterboxd"
                >
                  <Icons.Letterboxd className="w-6 lg:w-8 h-6 lg:h-8" />
                </Link>
                <Link
                  href={getImdbUrl(movie.imdb_id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 lg:p-3 bg-zinc-800/70 backdrop-blur-sm hover:bg-zinc-700 rounded-lg lg:rounded-xl transition-all duration-300 hover:scale-110 border border-zinc-700"
                  title="View on IMDb"
                >
                  <Icons.Imdb className="w-6 lg:w-8 h-6 lg:h-8" />
                </Link>
              </>
            )}
            <Link
              href={getTmdbUrl(movie.id, 'movie')}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 lg:p-3 bg-zinc-800/70 backdrop-blur-sm hover:bg-zinc-700 rounded-lg lg:rounded-xl transition-all duration-300 hover:scale-110 border border-zinc-700"
              title="View on TMDB"
            >
              <Icons.Tmdb className="w-6 lg:w-8 h-6 lg:h-8" />
            </Link>
            {trailer && (
              <Link
                href={`https://www.youtube.com/watch?v=${trailer.key}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 lg:px-6 py-2 lg:py-3 bg-red-600 hover:bg-red-700 rounded-lg lg:rounded-xl transition-all duration-300 hover:scale-105 text-white font-semibold text-sm lg:text-base"
              >
                <FaPlay />
                <span>Watch Trailer</span>
              </Link>
            )}
          </div>

          {/* Overview */}
          <div className="mb-4 lg:mb-6">
            <h2 className="text-xl lg:text-2xl font-bold text-white mb-2 lg:mb-3">Overview</h2>
            <p className="text-zinc-300 leading-relaxed text-sm lg:text-lg">
              {movie.overview || 'No overview available.'}
            </p>
          </div>

          {/* Director & Production Info */}
          {director && (
            <div className="mb-4 p-3 lg:p-4 bg-zinc-800/30 backdrop-blur-sm rounded-lg lg:rounded-xl border border-zinc-700/50">
              <span className="text-zinc-400 text-sm lg:text-base">Directed by: </span>
              <span className="font-semibold text-white text-sm lg:text-lg">{director.name}</span>
            </div>
          )}

          {/* Production Companies */}
          {movie.production_companies && movie.production_companies.length > 0 && (
            <div className="mb-4 lg:mb-6">
              <h3 className="text-base lg:text-lg font-semibold text-white mb-2 lg:mb-3">Production Companies</h3>
              <div className="flex flex-wrap gap-2 lg:gap-3">
                {movie.production_companies.slice(0, 4).map(company => (
                  <div key={company.id} className="flex items-center gap-2 bg-zinc-800/50 backdrop-blur-sm px-3 lg:px-4 py-2 rounded-lg border border-zinc-700/50">
                    {company.logo_path && (
                      <DetailImage
                        sources={detailImageSources(null, company.logo_path, 'w300')}
                        alt=""
                        placeholder={false}
                        className="h-4 lg:h-6 object-contain"
                      />
                    )}
                    <span className="text-zinc-300 text-xs lg:text-sm">{company.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Cast */}
      {mainCast.length > 0 && (
        <div className="mt-10 border-t border-white/10 pt-6 sm:mt-14">
          <h2 className="text-2xl lg:text-3xl font-bold text-white mb-4 lg:mb-6">Top Cast</h2>
          <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-5 sm:gap-x-5">
            {mainCast.map(actor => (
              <Link
                key={actor.id}
                href={`https://www.themoviedb.org/person/${actor.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group"
              >
                <div className="text-center">
                  <DetailImage
                    sources={detailImageSources(null, actor.profile_path, 'w185')}
                    alt=""
                    className="mb-3 aspect-[2/3] w-full rounded-md bg-zinc-900 object-cover ring-1 ring-white/10 group-hover:ring-white/30"
                  />
                  <p className="font-semibold text-white text-xs lg:text-sm group-hover:text-red-300 transition-colors line-clamp-1">{actor.name}</p>
                  <p className="text-zinc-400 text-[10px] lg:text-xs mt-0.5 lg:mt-1 line-clamp-1">{actor.character}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recently Watched Movies Context */}
      {recentMovies.length > 0 && (
        <div className="mt-10 border-t border-white/10 pt-6 sm:mt-14">
          <h2 className="text-2xl lg:text-3xl font-bold text-white mb-4 lg:mb-6">Recently Watched Movies</h2>
          <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-5 sm:gap-x-5">
            {recentMovies.map(item => (
              <Link
                key={item.id}
                href={`/movie/${item.movie!.ids.tmdb}`}
                className="group"
              >
                <DetailImage
                  sources={detailImageSources(getImageUrl('movies', 'posters', item.movie!.ids.tmdb))}
                  alt=""
                  className="mb-3 aspect-[2/3] w-full rounded-md bg-zinc-900 object-cover ring-1 ring-white/10 group-hover:ring-white/30"
                />
                <p className="font-semibold text-white text-xs lg:text-sm group-hover:text-red-300 transition-colors line-clamp-2">
                  {item.movie!.title}
                </p>
                <p className="text-zinc-400 text-[10px] lg:text-xs mt-0.5 lg:mt-1">{item.movie!.year}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </SecondaryPage>
  );
}

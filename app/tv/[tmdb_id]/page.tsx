import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FaCalendar, FaStar, FaPlay, FaCheckCircle } from 'react-icons/fa';
import { getShowDetails } from '@/lib/services/title-details';
import { getImageUrl } from '@/lib/imageIndex';
import DetailImage from '@/components/DetailImage';
import SecondaryPage from '@/components/SecondaryPage';
import { TraktDataService } from '@/lib/services/trakt-data';
import { detailImageSources } from '@/lib/utils/image-proxy';
import { Icons } from '@/lib/utils/icons';
import { getImdbUrl, getTmdbUrl } from '@/lib/utils/media';

interface TVPageProps {
  params: Promise<{
    tmdb_id: string;
  }>;
}

export async function generateMetadata({ params }: TVPageProps): Promise<Metadata> {
  const { tmdb_id } = await params;
  const show = await getShowDetails(tmdb_id);
  if (!show) return { title: 'TV Show Not Found' };
  const year = show.year || show.first_air_date.slice(0, 4);

  return {
    title: year ? `${show.name} (${year})` : show.name,
    description: show.overview || `Details about ${show.name}`,
    robots: { index: false, follow: true },
  };
}

export default async function TVPage({ params }: TVPageProps) {
  const { tmdb_id } = await params;
  const show = await getShowDetails(tmdb_id);
  if (!show) notFound();

  const year = show.year ? String(show.year) : show.first_air_date.slice(0, 4);
  const poster = detailImageSources(getImageUrl('shows', 'posters', show.id, { width: 640 }), show.poster_path);
  const backdrop = detailImageSources(getImageUrl('shows', 'backdrops', show.id, { width: 1600 }), show.backdrop_path, 'w1280');

  // Fetch user data to determine watch status
  const data = TraktDataService.getInstance();
  const watchedShows = data.getUserWatchedShows()?.data ?? [];
  const history = data.getUserHistoryShows()?.data ?? [];

  // Check if show is watched
  const watchedShow = watchedShows.find(s => s.show.ids.tmdb === parseInt(tmdb_id));
  const isWatched = !!watchedShow;
  const seasons = show.seasons ?? watchedShow?.seasons?.map(season => ({
    id: season.number,
    name: season.number === 0 ? 'Specials' : `Season ${season.number}`,
    season_number: season.number,
    poster_path: null,
    episode_count: season.episodes.length,
    air_date: null,
  }));

  // Calculate total episodes watched
  const totalEpisodesWatched = watchedShow?.seasons?.reduce(
    (acc, season) => acc + season.episodes.length,
    0
  ) || 0;

  const recentIds = new Set<number>();
  const recentShows = history.filter(item => {
    const id = item.show?.ids.tmdb;
    if (!id || id === show.id || recentIds.has(id)) return false;
    recentIds.add(id);
    return true;
  }).slice(0, 10);

  // Get creators
  const creators = show.created_by || [];

  // Get main cast
  const mainCast = show.credits?.cast.slice(0, 10) || [];

  // Get trailer
  const trailer = show.videos?.results.find(v => v.type === 'Trailer' && v.site === 'YouTube');

  // Format episode runtime
  const formatRuntime = (minutes?: number[]) => {
    if (!minutes || minutes.length === 0) return 'N/A';
    if (minutes.length === 1) return `${minutes[0]}m`;
    return `${Math.min(...minutes)}-${Math.max(...minutes)}m`;
  };

  return (
    <SecondaryPage artwork={
      <DetailImage sources={backdrop} alt="" className="h-full w-full object-cover object-top" eager placeholder={false} />
    }>
      <div className="grid items-start gap-6 sm:grid-cols-[minmax(9rem,1fr)_3fr] sm:gap-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12">
        <DetailImage
          sources={poster}
          alt={`${show.name} poster`}
          className="aspect-[2/3] w-40 rounded-lg bg-zinc-900 object-cover ring-1 ring-white/15 sm:w-full"
          eager
        />

        {/* Info */}
        <div className="flex-1">
          {/* Title Section */}
          <header className="mb-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-red-400">TV Show</p>
            <h1 className="mb-3 text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              {show.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-zinc-300 text-sm sm:text-base">
              {year && <span>{year}</span>}
              {show.last_air_date && show.last_air_date.slice(0, 4) !== year && (
                <>
                  <span>-</span>
                  <span>{new Date(show.last_air_date).getFullYear()}</span>
                </>
              )}
              {show.episode_run_time && show.episode_run_time.length > 0 && (
                <>
                  <span>•</span>
                  <span>{formatRuntime(show.episode_run_time)}</span>
                </>
              )}
              {show.status && (
                <>
                  <span className="hidden sm:inline">•</span>
                  <span className="px-2 lg:px-3 py-1 bg-zinc-700/50 rounded-full text-xs lg:text-sm">{show.status}</span>
                </>
              )}
            </div>
          </header>

          {show.tagline && (
            <p className="text-zinc-400 italic text-base lg:text-lg mb-4 lg:mb-6 border-l-4 border-red-500 pl-3 lg:pl-4">
              &ldquo;{show.tagline}&rdquo;
            </p>
          )}

          {/* Status Badges */}
          <div className="flex gap-2 lg:gap-3 mb-4 lg:mb-6 flex-wrap">
            {isWatched && (
              <div className="flex items-center gap-2 bg-green-500/20 text-green-400 px-3 lg:px-4 py-1.5 lg:py-2 rounded-full text-xs lg:text-sm font-medium border border-green-500/30">
                <FaCheckCircle />
                <span>Watched ({totalEpisodesWatched} episodes)</span>
              </div>
            )}
          </div>

          {/* Rating & Meta */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 lg:gap-4 mb-4 lg:mb-6">
            {show.vote_average !== undefined && (
              <div className="rounded-lg border border-white/10 bg-zinc-950/65 p-3">
                <div className="flex items-center gap-2 mb-1">
                  <FaStar className="text-yellow-500 text-sm lg:text-base" />
                  <span className="text-xl lg:text-2xl font-bold text-white">{show.vote_average.toFixed(1)}</span>
                </div>
                <p className="text-zinc-400 text-xs lg:text-sm">{show.vote_count?.toLocaleString()} votes</p>
              </div>
            )}
            {!!show.number_of_seasons && (
              <div className="rounded-lg border border-white/10 bg-zinc-950/65 p-3">
                <p className="text-zinc-400 text-xs lg:text-sm mb-1">Seasons</p>
                <p className="text-white font-semibold text-lg lg:text-xl">{show.number_of_seasons}</p>
              </div>
            )}
            {!!show.number_of_episodes && (
              <div className="rounded-lg border border-white/10 bg-zinc-950/65 p-3">
                <p className="text-zinc-400 text-xs lg:text-sm mb-1">Episodes</p>
                <p className="text-white font-semibold text-lg lg:text-xl">{show.number_of_episodes}</p>
              </div>
            )}
            <div className="rounded-lg border border-white/10 bg-zinc-950/65 p-3">
              <div className="flex items-center gap-2 mb-1">
                <FaCalendar className="text-zinc-400 text-sm lg:text-base" />
                <p className="text-zinc-400 text-xs lg:text-sm">First Aired</p>
              </div>
              <p className="text-white font-semibold text-sm lg:text-base">{show.first_air_date ? new Date(show.first_air_date).toLocaleDateString('en', { dateStyle: 'medium', timeZone: 'UTC' }) : year || '—'}</p>
            </div>
          </div>

          {/* Genres */}
          {show.genres && show.genres.length > 0 && (
            <div className="mb-4 lg:mb-6">
              <div className="flex gap-2 flex-wrap">
                {show.genres.map(genre => (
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
            {show.external_ids?.imdb_id && (
              <Link
                href={getImdbUrl(show.external_ids.imdb_id)}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 lg:p-3 bg-zinc-800/70 backdrop-blur-sm hover:bg-zinc-700 rounded-lg lg:rounded-xl transition-all duration-300 hover:scale-110 border border-zinc-700"
                title="View on IMDb"
              >
                <Icons.Imdb className="w-6 lg:w-8 h-6 lg:h-8" />
              </Link>
            )}
            <Link
              href={getTmdbUrl(show.id, 'tv')}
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
              {show.overview || 'No overview available.'}
            </p>
          </div>

          {/* Creators & Networks */}
          {creators.length > 0 && (
            <div className="mb-4 p-3 lg:p-4 bg-zinc-800/30 backdrop-blur-sm rounded-lg lg:rounded-xl border border-zinc-700/50">
              <span className="text-zinc-400 text-sm lg:text-base">Created by: </span>
              <span className="font-semibold text-white text-sm lg:text-lg">
                {creators.map(c => c.name).join(', ')}
              </span>
            </div>
          )}

          {show.networks && show.networks.length > 0 && (
            <div className="mb-4 lg:mb-6">
              <h3 className="text-base lg:text-lg font-semibold text-white mb-2 lg:mb-3">Networks</h3>
              <div className="flex flex-wrap gap-2 lg:gap-3">
                {show.networks.map(network => (
                  <div key={network.id} className="flex items-center gap-2 bg-zinc-800/50 backdrop-blur-sm px-3 lg:px-4 py-2 rounded-lg border border-zinc-700/50">
                    <span className="text-zinc-300 text-xs lg:text-sm">{network.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Seasons */}
      {seasons && seasons.length > 0 && (
        <div className="mt-10 border-t border-white/10 pt-6 sm:mt-14">
          <h2 className="text-2xl lg:text-3xl font-bold text-white mb-4 lg:mb-6">Seasons</h2>
          <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-5 sm:gap-x-5">
            {seasons
              .filter(season => season.season_number >= 0)
              .map(season => (
                <div key={season.id} className="group">
                  <div className="text-center">
                    <DetailImage
                      sources={detailImageSources(
                        getImageUrl('shows', 'posters', show.id, { season: season.season_number }),
                        season.poster_path,
                        'w342',
                      )}
                      alt={`${season.name} poster`}
                      className="mb-3 aspect-[2/3] w-full rounded-md bg-zinc-900 object-cover ring-1 ring-white/10"
                    />
                    <p className="font-semibold text-white text-xs lg:text-sm line-clamp-1">{season.name}</p>
                    <p className="text-zinc-400 text-xs mt-1">{season.episode_count} {season.episode_count === 1 ? 'episode' : 'episodes'}{show.seasons ? '' : ' watched'}</p>
                    {season.air_date && (
                      <p className="text-zinc-500 text-[10px] lg:text-xs mt-0.5 lg:mt-1">
                        {new Date(season.air_date).getFullYear()}
                      </p>
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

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

      {/* Recently Watched Shows Context */}
      {recentShows.length > 0 && (
        <div className="mt-10 border-t border-white/10 pt-6 sm:mt-14">
          <h2 className="text-2xl lg:text-3xl font-bold text-white mb-4 lg:mb-6">Recently Watched Shows</h2>
          <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-5 sm:gap-x-5">
            {recentShows.map(item => (
              <Link
                key={item.id}
                href={`/tv/${item.show!.ids.tmdb}`}
                className="group"
              >
                <DetailImage
                  sources={detailImageSources(getImageUrl('shows', 'posters', item.show!.ids.tmdb))}
                  alt=""
                  className="mb-3 aspect-[2/3] w-full rounded-md bg-zinc-900 object-cover ring-1 ring-white/10 group-hover:ring-white/30"
                />
                <p className="font-semibold text-white text-xs lg:text-sm group-hover:text-red-300 transition-colors line-clamp-2">
                  {item.show!.title}
                </p>
                <p className="text-zinc-400 text-[10px] lg:text-xs mt-0.5 lg:mt-1">{item.show!.year}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </SecondaryPage>
  );
}

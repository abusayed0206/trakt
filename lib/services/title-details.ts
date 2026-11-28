import { cache } from 'react';
import type { ListItem, Movie, Show } from '@/lib/types';
import type { TMDBMovie, TMDBShow } from '@/lib/types/tmdb';
import { fetchTMDBMovie, fetchTMDBShow } from './tmdb';
import { TraktDataService } from './trakt-data';

const validId = (id: string) => /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id));

function findSnapshotTitle(type: 'movie' | 'show', id: number) {
  const data = TraktDataService.getInstance();
  const entries: { movie?: Movie; show?: Show }[] = type === 'movie'
    ? [...(data.getUserWatchedMovies()?.data ?? []), ...(data.getUserWatchlistMovies()?.data ?? []), ...(data.getUserHistoryMovies()?.data ?? [])]
    : [...(data.getUserWatchedShows()?.data ?? []), ...(data.getUserWatchlistShows()?.data ?? []), ...(data.getUserHistoryShows()?.data ?? [])];
  const title = entries.find(item => item[type]?.ids.tmdb === id)?.[type];
  if (title) return title;

  for (const list of Object.values(data.getAllListItems())) {
    const items = list?.data as ListItem[] | undefined;
    const title = items?.find(item => item[type]?.ids.tmdb === id)?.[type];
    if (title) return title;
  }
}

type MovieDetails = Pick<TMDBMovie, 'id' | 'title' | 'release_date' | 'overview'> &
  Partial<TMDBMovie> & { year?: number };
type ShowDetails = Pick<TMDBShow, 'id' | 'name' | 'first_air_date' | 'overview'> &
  Partial<TMDBShow> & { year?: number };

export const getMovieDetails = cache(async (id: string): Promise<MovieDetails | null> => {
  if (!validId(id)) return null;
  try {
    return await fetchTMDBMovie(id);
  } catch {
    const title = findSnapshotTitle('movie', Number(id));
    return title ? {
      id: Number(id), title: title.title, year: title.year, release_date: '', overview: '',
      imdb_id: title.ids.imdb,
    } : null;
  }
});

export const getShowDetails = cache(async (id: string): Promise<ShowDetails | null> => {
  if (!validId(id)) return null;
  try {
    return await fetchTMDBShow(id);
  } catch {
    const title = findSnapshotTitle('show', Number(id));
    return title ? {
      id: Number(id), name: title.title, year: title.year, first_air_date: '', overview: '',
      external_ids: { imdb_id: title.ids.imdb },
    } : null;
  }
});

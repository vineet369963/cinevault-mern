import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Flame, Play, Plus, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getBackdropUrl } from '../utils/tmdb';

const HeroBanner = ({ movies = [] }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [toggling, setToggling] = useState(false);
  const { isAuthenticated, isInWatchlist, toggleWatchlist } = useAuth();
  const navigate = useNavigate();

  if (!movies.length) return null;

  const movie = movies[activeIndex % movies.length];
  const inWatchlist = isInWatchlist(movie._id);

  const handleWatchlistClick = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setToggling(true);
    try {
      await toggleWatchlist(movie._id);
    } finally {
      setToggling(false);
    }
  };

  return (
    <section className="relative overflow-hidden border-b border-white/10">
      {/* Backdrop */}
      <div className="relative h-[460px] w-full sm:h-[520px] lg:h-[580px]">
        <img
          src={getBackdropUrl(movie.backdropPath || movie.posterPath)}
          alt={movie.title}
          className="h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#090b10] via-[#090b10]/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090b10] via-transparent to-[#090b10]/30" />

        {/* Content */}
        <div className="absolute inset-0 mx-auto flex max-w-7xl flex-col justify-end px-4 pb-12 sm:px-6 lg:justify-center lg:pb-0">
          <div className="max-w-2xl space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
              {movie.isTrending && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/90 px-3 py-1 text-white">
                  <Flame className="h-3.5 w-3.5" />
                  Trending Now
                </span>
              )}
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-emerald-300">
                {movie.quality || '1080p'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-amber-300">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {Number(movie.rating || 0).toFixed(1)}
              </span>
              {movie.releaseDate && (
                <span className="text-zinc-300">{movie.releaseDate.slice(0, 4)}</span>
              )}
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
              {movie.title}
            </h1>

            {movie.genres?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {movie.genres.slice(0, 4).map((genre) => (
                  <Link
                    key={genre}
                    to={`/?genre=${encodeURIComponent(genre)}`}
                    className="rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-zinc-200 backdrop-blur-sm transition hover:bg-rose-600/40"
                  >
                    {genre}
                  </Link>
                ))}
              </div>
            )}

            <p className="line-clamp-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
              {movie.overview || 'Stream this title in crisp high definition on CineVault.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={`/movie/${movie._id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-rose-600/30 transition hover:bg-rose-500"
              >
                <Play className="h-4 w-4 fill-white" />
                Watch Now
              </Link>

              <button
                type="button"
                disabled={toggling}
                onClick={handleWatchlistClick}
                className={`inline-flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold backdrop-blur-md transition ${
                  inWatchlist
                    ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {inWatchlist ? (
                  <>
                    <Check className="h-4 w-4" />
                    In Watchlist
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    + Watchlist
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Slide indicators if multiple trending movies */}
          {movies.length > 1 && (
            <div className="mt-6 flex items-center gap-2 lg:mt-8">
              {movies.slice(0, 5).map((item, idx) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Show featured movie ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIndex % movies.length
                      ? 'w-8 bg-rose-500'
                      : 'w-3 bg-white/30 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default HeroBanner;

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Play, Plus, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getPosterUrl } from '../utils/tmdb';

const MovieCard = ({ movie }) => {
  const { isAuthenticated, isInWatchlist, toggleWatchlist } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const inWatchlist = isInWatchlist(movie._id);

  const handleToggleWatchlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setBusy(true);
    try {
      await toggleWatchlist(movie._id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Link
      to={`/movie/${movie._id}`}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#121622] transition duration-300 hover:-translate-y-1 hover:border-rose-500/60 hover:shadow-xl hover:shadow-rose-950/30"
    >
      {/* Poster Container */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#0e121b]">
        <img
          src={getPosterUrl(movie.posterPath)}
          alt={movie.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />

        {/* Subtle gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#090b10] via-transparent to-black/40 opacity-80 transition group-hover:opacity-95" />

        {/* Quality Tag (Top-Left) */}
        <span className="absolute top-2.5 left-2.5 rounded-md bg-rose-600/95 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase shadow">
          {movie.quality || '1080p'}
        </span>

        {/* Rating Badge (Top-Right) */}
        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-black/75 px-2 py-0.5 text-xs font-semibold text-amber-400 backdrop-blur-sm">
          <Star className="h-3 w-3 fill-amber-400" />
          {Number(movie.rating || 0).toFixed(1)}
        </span>

        {/* Hover Actions */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition duration-300 group-hover:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-600/95 text-white shadow-lg shadow-rose-600/40 transition group-hover:scale-110">
            <Play className="ml-0.5 h-5 w-5 fill-white" />
          </span>
        </div>

        {/* Quick Watchlist Button (Bottom-Right on hover) */}
        <button
          type="button"
          disabled={busy}
          onClick={handleToggleWatchlist}
          title={inWatchlist ? 'Remove from Watchlist' : 'Add to Watchlist'}
          className={`absolute right-2.5 bottom-2.5 flex h-8 w-8 items-center justify-center rounded-full border transition ${
            inWatchlist
              ? 'border-emerald-400 bg-emerald-500/90 text-white opacity-100'
              : 'border-white/25 bg-black/70 text-white opacity-0 group-hover:opacity-100 hover:bg-rose-600'
          }`}
        >
          {inWatchlist ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </button>
      </div>

      {/* Info Footer */}
      <div className="flex flex-1 flex-col justify-between p-3">
        <h3 className="line-clamp-1 text-sm font-semibold text-zinc-100 transition group-hover:text-rose-400">
          {movie.title}
        </h3>
        <div className="mt-1.5 flex items-center justify-between text-xs text-zinc-400">
          <span>{movie.releaseDate ? movie.releaseDate.slice(0, 4) : '—'}</span>
          <span className="line-clamp-1 max-w-[65%] text-right">
            {movie.genres?.[0] || 'Movie'}
          </span>
        </div>
      </div>
    </Link>
  );
};

export default MovieCard;

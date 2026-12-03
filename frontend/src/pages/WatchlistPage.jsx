import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, LogIn } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import MovieCard from '../components/MovieCard';

const WatchlistPage = () => {
  const { isAuthenticated, user, loading: authLoading } = useAuth();
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    let active = true;
    const fetchWatchlist = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/user/watchlist');
        if (active) setMovies(data.watchlist || []);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load your watchlist.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchWatchlist();
    return () => {
      active = false;
    };
  }, [authLoading, isAuthenticated, user?.watchlist?.length]);

  if (!authLoading && !isAuthenticated) {
    return (
      <main className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
        <div className="rounded-2xl border border-white/10 bg-[#121622] p-8 shadow-2xl">
          <Bookmark className="mx-auto h-12 w-12 text-rose-500" />
          <h1 className="mt-4 text-2xl font-bold text-white">Your Watchlist</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Sign in to save movies and access your personal watchlist across sessions.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-sm font-semibold text-white hover:bg-rose-500"
          >
            <LogIn className="h-4 w-4" />
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <span className="h-7 w-1 rounded-full bg-rose-600" />
          <div>
            <h1 className="text-2xl font-bold text-white">My Watchlist</h1>
            <p className="text-xs text-zinc-400">
              {movies.length} saved {movies.length === 1 ? 'title' : 'titles'}
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-[#121622]" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-500/30 bg-[#121622] p-6 text-sm text-rose-400">
          {error}
        </div>
      ) : movies.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#121622] px-6 py-16 text-center">
          <Bookmark className="mx-auto h-10 w-10 text-zinc-600" />
          <h2 className="mt-4 text-lg font-semibold text-white">Your watchlist is empty</h2>
          <p className="mt-1 text-sm text-zinc-400">
            Click &ldquo;+ Watchlist&rdquo; on any movie card or details page to save it here.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
          >
            Explore Movies
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {movies.map((movie) => (
            <MovieCard key={movie._id} movie={movie} />
          ))}
        </div>
      )}
    </main>
  );
};

export default WatchlistPage;

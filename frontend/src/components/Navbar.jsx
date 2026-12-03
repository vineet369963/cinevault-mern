import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Bookmark,
  ChevronDown,
  Film,
  Flame,
  LogOut,
  Menu,
  Search,
  Shield,
  Star,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getPosterUrl } from '../utils/tmdb';

const GENRES = [
  'Action',
  'Adventure',
  'Animation',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Family',
  'Fantasy',
  'History',
  'Horror',
  'Music',
  'Mystery',
  'Romance',
  'Science Fiction',
  'Thriller',
  'War',
  'Western',
];

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [genresOpen, setGenresOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);

  const genresRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (genresRef.current && !genresRef.current.contains(event.target)) {
        setGenresOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const { data } = await api.get('/movies', {
          params: { search: trimmed, limit: 6 },
        });
        setSearchResults(data.movies || []);
        setSearchOpen(true);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    if (trimmed) {
      navigate(`/?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/');
    }
  };

  const handleGenreSelect = (genre) => {
    setGenresOpen(false);
    setMobileOpen(false);
    navigate(`/?genre=${encodeURIComponent(genre)}`);
  };

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  const isHomeActive = location.pathname === '/' && !location.search;
  const isTrendingActive = location.search.includes('trending=true');

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#090b10]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Left: Logo + Nav Links */}
        <div className="flex shrink-0 items-center gap-5 xl:gap-7">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 text-xl font-extrabold tracking-tight text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-600 shadow-lg shadow-rose-600/30">
              <Film className="h-5 w-5 text-white" />
            </span>
            <span>
              Cine<span className="text-rose-500">Vault</span>
            </span>
          </Link>

          <nav className="hidden shrink-0 items-center gap-1 lg:flex">
            <Link
              to="/"
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                isHomeActive
                  ? 'bg-white/10 text-white'
                  : 'text-zinc-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              Home
            </Link>

            {/* Genres Dropdown */}
            <div className="relative" ref={genresRef}>
              <button
                type="button"
                onClick={() => setGenresOpen((prev) => !prev)}
                className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
              >
                <span>Genres</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${genresOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {genresOpen && (
                <div className="absolute left-0 mt-2 grid w-72 grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#121622] p-2 shadow-2xl">
                  {GENRES.map((genre) => (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => handleGenreSelect(genre)}
                      className="rounded-lg px-3 py-2 text-left text-sm text-zinc-300 transition hover:bg-rose-600/20 hover:text-white"
                    >
                      {genre}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link
              to="/?trending=true"
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isTrendingActive
                  ? 'bg-white/10 text-rose-400'
                  : 'text-zinc-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Flame className="h-4 w-4 text-rose-500" />
              <span>Trending</span>
            </Link>

            <Link
              to="/watchlist"
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                location.pathname === '/watchlist'
                  ? 'bg-white/10 text-white'
                  : 'text-zinc-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              <span>Watchlist</span>
              {isAuthenticated && user?.watchlist?.length > 0 && (
                <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                  {user.watchlist.length}
                </span>
              )}
            </Link>
          </nav>
        </div>

        {/* Center/Right: Live Search + Auth */}
        <div className="flex flex-1 items-center justify-end gap-3">
          {/* Live Search Bar */}
          <div className="relative hidden w-60 sm:block xl:w-80" ref={searchRef}>
            <form onSubmit={handleSearchSubmit}>
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => searchQuery.trim() && setSearchOpen(true)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search movies..."
                className="w-full rounded-full border border-white/10 bg-[#121622] py-2 pr-9 pl-9 text-sm text-zinc-100 placeholder-zinc-500 transition focus:border-rose-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                    setSearchOpen(false);
                  }}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </form>

            {searchOpen && searchQuery.trim() && (
              <div className="absolute right-0 left-0 mt-2 overflow-hidden rounded-xl border border-white/10 bg-[#121622] shadow-2xl">
                {searching ? (
                  <div className="px-4 py-3 text-xs text-zinc-400">Searching...</div>
                ) : searchResults.length > 0 ? (
                  <div className="divide-y divide-white/5">
                    {searchResults.map((movie) => (
                      <Link
                        key={movie._id}
                        to={`/movie/${movie._id}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 transition hover:bg-white/5"
                      >
                        <img
                          src={getPosterUrl(movie.posterPath)}
                          alt={movie.title}
                          className="h-12 w-8 rounded object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-white">
                            {movie.title}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-zinc-400">
                            <span>{movie.releaseDate?.slice(0, 4) || 'N/A'}</span>
                            <span>•</span>
                            <span className="flex items-center gap-0.5 text-amber-400">
                              <Star className="h-3 w-3 fill-amber-400" />
                              {Number(movie.rating || 0).toFixed(1)}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                    <button
                      type="button"
                      onClick={handleSearchSubmit}
                      className="w-full bg-white/5 px-3 py-2 text-center text-xs font-medium text-rose-400 hover:bg-white/10"
                    >
                      View all results for &ldquo;{searchQuery.trim()}&rdquo;
                    </button>
                  </div>
                ) : (
                  <div className="px-4 py-3 text-xs text-zinc-400">
                    No movies found matching &ldquo;{searchQuery.trim()}&rdquo;
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Auth / Profile */}
          {isAuthenticated ? (
            <div className="relative shrink-0" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-full border border-white/10 bg-[#121622] py-1.5 pr-3 pl-2 text-sm font-medium text-white transition hover:border-rose-500/60"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-600 text-xs font-bold uppercase">
                  {user?.name?.charAt(0) || 'U'}
                </span>
                <span className="hidden max-w-[100px] truncate sm:inline">{user?.name}</span>
                <ChevronDown className="h-4 w-4 text-zinc-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-white/10 bg-[#121622] p-2 shadow-2xl">
                  <div className="border-b border-white/10 px-3 py-2">
                    <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
                    <p className="truncate text-xs text-zinc-400">{user?.email}</p>
                    {user?.role === 'admin' && (
                      <span className="mt-1 inline-block rounded bg-rose-600/20 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-rose-400 uppercase">
                        Admin
                      </span>
                    )}
                  </div>
                  <Link
                    to="/watchlist"
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-300 transition hover:bg-white/5 hover:text-white"
                  >
                    <Bookmark className="h-4 w-4" />
                    <span>My Watchlist</span>
                  </Link>
                  {user?.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-amber-300 transition hover:bg-white/5 hover:text-amber-200"
                    >
                      <Shield className="h-4 w-4" />
                      <span>Admin Dashboard</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-400 transition hover:bg-rose-600/10"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-2 rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-rose-600/25 transition hover:bg-rose-500"
            >
              <User className="h-4 w-4" />
              <span>Login</span>
            </Link>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-lg border border-white/10 p-2 text-zinc-300 hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#0d1018] px-4 py-4 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="relative mb-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search movies..."
              className="w-full rounded-lg border border-white/10 bg-[#121622] py-2 pr-3 pl-9 text-sm text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
            />
          </form>

          <div className="flex flex-col gap-1">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-white/5"
            >
              Home
            </Link>
            <Link
              to="/?trending=true"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-white/5"
            >
              Trending
            </Link>
            <Link
              to="/watchlist"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-white/5"
            >
              Watchlist
            </Link>
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-amber-300 hover:bg-white/5"
              >
                Admin Dashboard
              </Link>
            )}

            <div className="mt-2 border-t border-white/10 pt-2">
              <p className="px-3 pb-1 text-xs font-semibold tracking-wider text-zinc-500 uppercase">
                Genres
              </p>
              <div className="grid grid-cols-2 gap-1">
                {GENRES.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => handleGenreSelect(genre)}
                    className="rounded-lg px-3 py-1.5 text-left text-xs text-zinc-300 hover:bg-white/5 hover:text-white"
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;

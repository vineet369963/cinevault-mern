import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  Film,
  Loader2,
  MonitorPlay,
  PlayCircle,
  Plus,
  Server,
  Star,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getBackdropUrl, getPosterUrl } from '../utils/tmdb';
import MovieRow from '../components/MovieRow';

const DEFAULT_FALLBACK_SERVERS = (primaryUrl) => [
  {
    name: 'Server 1 · Official YouTube',
    url: primaryUrl || 'https://www.youtube.com/embed/aqz-KE-bpKQ?autoplay=1',
  },
  {
    name: 'Server 2 · Archive.org HD',
    url: 'https://archive.org/embed/BigBuckBunny_328',
  },
  {
    name: 'Server 3 · Vimeo HD',
    url: 'https://player.vimeo.com/video/1084537',
  },
];

const MovieDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isInWatchlist, toggleWatchlist } = useAuth();

  const [movie, setMovie] = useState(null);
  const [relatedMovies, setRelatedMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState(false);

  const [activeServerIdx, setActiveServerIdx] = useState(0);
  const [iframeLoading, setIframeLoading] = useState(true);

  useEffect(() => {
    let active = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveServerIdx(0);
    setIframeLoading(true);

    const fetchDetails = async () => {
      setLoading(true);
      setError('');

      try {
        const { data } = await api.get(`/movies/${id}`);
        if (!active) return;
        setMovie(data);

        const primaryGenre = data.genres?.[0];
        const relatedRes = await api.get('/movies', {
          params: primaryGenre ? { genre: primaryGenre, limit: 12 } : { limit: 12 },
        });
        if (!active) return;

        const filteredRelated = (relatedRes.data.movies || []).filter(
          (item) => item._id !== data._id
        );
        setRelatedMovies(filteredRelated);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Failed to load movie details.');
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDetails();
    return () => {
      active = false;
    };
  }, [id]);

  const servers = useMemo(() => {
    if (!movie) return [];
    if (Array.isArray(movie.servers) && movie.servers.length > 0) {
      return movie.servers;
    }
    return DEFAULT_FALLBACK_SERVERS(movie.videoEmbedUrl);
  }, [movie]);

  const activeServer = servers[activeServerIdx] || servers[0] || null;

  const handleServerSwitch = (index) => {
    if (index === activeServerIdx) return;
    setIframeLoading(true);
    setActiveServerIdx(index);
  };

  const handleToggleWatchlist = async () => {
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

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        <div className="aspect-video w-full animate-pulse rounded-2xl bg-[#121622]" />
        <div className="h-20 animate-pulse rounded-2xl bg-[#121622]" />
        <div className="h-48 animate-pulse rounded-2xl bg-[#121622]" />
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <div className="rounded-2xl border border-white/10 bg-[#121622] p-8">
          <Film className="mx-auto h-10 w-10 text-zinc-500" />
          <h1 className="mt-4 text-xl font-bold text-white">Movie not found</h1>
          <p className="mt-2 text-sm text-zinc-400">{error}</p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const inWatchlist = isInWatchlist(movie._id);

  return (
    <main className="pb-12">
      {/* Top Video Player + Switch Server Bar */}
      <section className="border-b border-white/10 bg-[#06080c]">
        <div className="mx-auto max-w-7xl px-4 pt-5 pb-8 sm:px-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Browse
            </Link>
            {activeServer && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                <MonitorPlay className="h-3.5 w-3.5" />
                Playing via {activeServer.name}
              </span>
            )}
          </div>

          {/* 16:9 Responsive Iframe Container */}
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl">
            {activeServer?.url ? (
              <>
                {iframeLoading && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#090b10]/90 backdrop-blur-sm">
                    <Loader2 className="h-10 w-10 animate-spin text-rose-500" />
                    <p className="text-xs font-medium tracking-wide text-zinc-300">
                      Loading {activeServer.name}...
                    </p>
                  </div>
                )}
                <iframe
                  key={activeServer.url}
                  src={activeServer.url}
                  title={`${movie.title} - ${activeServer.name}`}
                  onLoad={() => setIframeLoading(false)}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              </>
            ) : (
              <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center">
                <img
                  src={getBackdropUrl(movie.backdropPath || movie.posterPath)}
                  alt={movie.title}
                  className="absolute inset-0 h-full w-full object-cover opacity-30 blur-sm"
                />
                <div className="relative z-10 max-w-md space-y-3">
                  <PlayCircle className="mx-auto h-14 w-14 text-rose-500" />
                  <h2 className="text-lg font-bold text-white">Stream Link Unavailable</h2>
                  <p className="text-sm text-zinc-300">
                    No streaming server URL is configured for this title yet.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Switch Server Bar */}
          {servers.length > 0 && (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#121622] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
                <Server className="h-4 w-4 text-rose-500" />
                <span>Switch Server</span>
                <span className="text-xs font-normal text-zinc-400">
                  (If one stream buffers, try another)
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {servers.map((server, idx) => {
                  const isActive = idx === activeServerIdx;
                  return (
                    <button
                      key={`${server.name}-${idx}`}
                      type="button"
                      onClick={() => handleServerSwitch(idx)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                        isActive
                          ? 'border-rose-500 bg-rose-600 text-white shadow-lg shadow-rose-600/30'
                          : 'border-white/10 bg-[#090b10] text-zinc-300 hover:border-rose-500/50 hover:text-white'
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isActive ? 'bg-emerald-300' : 'bg-zinc-600'
                        }`}
                      />
                      <span>{server.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Metadata Section with Backdrop */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <img
            src={getBackdropUrl(movie.backdropPath || movie.posterPath)}
            alt=""
            className="h-full w-full object-cover opacity-15 blur-md"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#090b10]/80 via-[#090b10]/90 to-[#090b10]" />
        </div>

        <div className="relative mx-auto flex max-w-7xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row">
          {/* Poster */}
          <div className="mx-auto w-52 flex-shrink-0 sm:w-60 md:mx-0">
            <img
              src={getPosterUrl(movie.posterPath)}
              alt={movie.title}
              className="aspect-[2/3] w-full rounded-2xl border border-white/15 object-cover shadow-2xl"
            />
          </div>

          {/* Info */}
          <div className="flex-1 space-y-5">
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <span className="rounded-md bg-rose-600 px-2.5 py-1 text-white uppercase">
                {movie.quality || '1080p'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-amber-300">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {Number(movie.rating || 0).toFixed(1)} / 10
              </span>
              {movie.releaseDate && (
                <span className="inline-flex items-center gap-1.5 text-zinc-300">
                  <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                  {movie.releaseDate}
                </span>
              )}
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              {movie.title}
            </h1>

            {movie.genres?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {movie.genres.map((g) => (
                  <Link
                    key={g}
                    to={`/?genre=${encodeURIComponent(g)}`}
                    className="rounded-lg border border-white/10 bg-[#121622] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-rose-500/50 hover:text-white"
                  >
                    {g}
                  </Link>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <h2 className="text-sm font-semibold tracking-wider text-zinc-400 uppercase">
                Synopsis
              </h2>
              <p className="max-w-3xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                {movie.overview || 'No synopsis available for this movie.'}
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={toggling}
                onClick={handleToggleWatchlist}
                className={`inline-flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition ${
                  inWatchlist
                    ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    : 'border-white/15 bg-[#121622] text-white hover:border-rose-500/60 hover:bg-rose-600/20'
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
                    Add to Watchlist
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Related Movies */}
      {relatedMovies.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
          <MovieRow title="Related Movies" movies={relatedMovies} />
        </section>
      )}
    </main>
  );
};

export default MovieDetailsPage;

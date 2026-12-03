import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Film, Flame, Sparkles, Star, X } from 'lucide-react';
import api from '../services/api';
import HeroBanner from '../components/HeroBanner';
import MovieCard from '../components/MovieCard';
import MovieRow from '../components/MovieRow';

const PAGE_SIZE = 24;

const SORT_OPTIONS = [
  { value: 'latest', label: 'Latest', icon: Sparkles },
  { value: 'rating', label: 'Top Rated', icon: Star },
  { value: 'trending', label: 'Trending', icon: Flame },
];

const getPageNumbers = (currentPage, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);

  if (left > 2) pages.push('ellipsis-left');
  for (let p = left; p <= right; p += 1) {
    pages.push(p);
  }
  if (right < totalPages - 1) pages.push('ellipsis-right');
  pages.push(totalPages);

  return pages;
};

const PaginationControls = ({ page, totalPages, onPageChange }) => {
  if (totalPages <= 1) return null;

  const items = getPageNumbers(page, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className="mt-10 flex flex-wrap items-center justify-center gap-2"
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#121622] px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:border-rose-500/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        <ChevronLeft className="h-4 w-4" />
        <span>Previous</span>
      </button>

      <div className="flex flex-wrap items-center gap-1.5">
        {items.map((item) =>
          typeof item === 'string' ? (
            <span key={item} className="px-2 text-sm text-zinc-500">
              ...
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? 'page' : undefined}
              className={`min-w-[38px] rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                item === page
                  ? 'border-rose-500 bg-rose-600 text-white shadow-lg shadow-rose-600/25'
                  : 'border-white/10 bg-[#121622] text-zinc-300 hover:border-rose-500/50 hover:text-white'
              }`}
            >
              {item}
            </button>
          )
        )}
      </div>

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#121622] px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:border-rose-500/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
      >
        <span>Next</span>
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
};

const HomePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const genre = searchParams.get('genre') || '';
  const trendingParam = searchParams.get('trending') === 'true';
  const sort = searchParams.get('sort') || 'latest';
  const page = Math.max(parseInt(searchParams.get('page') || '1', 10) || 1, 1);

  const isFiltered = Boolean(search || genre || trendingParam);
  const catalogRef = useRef(null);

  const [trendingMovies, setTrendingMovies] = useState([]);
  const [catalogMovies, setCatalogMovies] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [error, setError] = useState('');

  // Load trending strip once for Hero + Trending row in default mode
  useEffect(() => {
    if (isFiltered) return;

    let active = true;
    api
      .get('/movies', { params: { isTrending: 'true', sort: 'rating', limit: 14 } })
      .then(({ data }) => {
        if (active) setTrendingMovies(data.movies || []);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isFiltered]);

  // Load paginated catalog (handles both default Browse All & Search/Genre/Trending filters)
  useEffect(() => {
    let active = true;

    const loadCatalog = async () => {
      if (catalogMovies.length === 0) {
        setLoading(true);
      } else {
        setLoadingCatalog(true);
      }
      setError('');

      try {
        const params = { page, limit: PAGE_SIZE, sort };
        if (search) params.search = search;
        if (genre) params.genre = genre;
        if (trendingParam) params.isTrending = 'true';

        const { data } = await api.get('/movies', { params });
        if (!active) return;

        setCatalogMovies(data.movies || []);
        setPagination({
          page: data.page || 1,
          totalPages: data.totalPages || 1,
          total: data.total || 0,
        });
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load movies from the server.');
      } finally {
        if (active) {
          setLoading(false);
          setLoadingCatalog(false);
        }
      }
    };

    loadCatalog();
    return () => {
      active = false;
    };
  }, [search, genre, trendingParam, sort, page]);

  const heroMovies = useMemo(() => {
    return trendingMovies.length > 0 ? trendingMovies : catalogMovies.slice(0, 5);
  }, [trendingMovies, catalogMovies]);

  const filterLabel = search
    ? `Search results for "${search}"`
    : genre
      ? `${genre} Movies`
      : trendingParam
        ? 'Trending Now'
        : 'Browse All Movies';

  const clearFilters = () => {
    setSearchParams({});
  };

  const handleSortChange = (nextSort) => {
    const next = new URLSearchParams(searchParams);
    next.set('sort', nextSort);
    next.set('page', '1');
    setSearchParams(next);
  };

  const goToPage = (nextPage) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);

    if (!isFiltered && catalogRef.current) {
      catalogRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
        <div className="h-[420px] animate-pulse rounded-2xl bg-[#121622]" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
          {Array.from({ length: 12 }).map((_, idx) => (
            <div key={idx} className="aspect-[2/3] animate-pulse rounded-xl bg-[#121622]" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <div className="rounded-2xl border border-rose-500/30 bg-[#121622] p-8">
          <p className="text-lg font-semibold text-rose-400">Could not fetch movies</p>
          <p className="mt-2 text-sm text-zinc-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <main>
      {!isFiltered && heroMovies.length > 0 && <HeroBanner movies={heroMovies} />}

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6">
        {!isFiltered && trendingMovies.length > 0 && (
          <MovieRow
            title="Trending Now"
            movies={trendingMovies}
            viewAllLink="/?trending=true"
          />
        )}

        {/* Paginated Full / Filtered Catalog */}
        <section ref={catalogRef} className="scroll-mt-20">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <span className="h-7 w-1 rounded-full bg-rose-600" />
              <div>
                <h1 className="text-xl font-bold text-white sm:text-2xl">{filterLabel}</h1>
                <p className="mt-0.5 text-xs text-zinc-400 sm:text-sm">
                  {pagination.total.toLocaleString()}{' '}
                  {pagination.total === 1 ? 'title' : 'titles'} available • Page{' '}
                  {pagination.page} of {pagination.totalPages}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-white/10 bg-[#121622] p-1">
                {SORT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = sort === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSortChange(opt.value)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-rose-600 text-white shadow'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {isFiltered && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#121622] px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:border-rose-500/50 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear Filter
                </button>
              )}
            </div>
          </div>

          {catalogMovies.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#121622] px-6 py-16 text-center">
              <Film className="mx-auto h-10 w-10 text-zinc-600" />
              <h2 className="mt-4 text-lg font-semibold text-white">
                {isFiltered ? 'No matching movies' : 'Your library is empty'}
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-zinc-400">
                {isFiltered
                  ? 'Try another search term or browse all available titles.'
                  : 'Run the backend seed script or import titles via /admin to populate the catalog.'}
              </p>
              {isFiltered && (
                <Link
                  to="/"
                  className="mt-5 inline-block rounded-lg bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
                >
                  Back to Home
                </Link>
              )}
            </div>
          ) : (
            <div
              className={`transition-opacity duration-200 ${
                loadingCatalog ? 'opacity-60' : 'opacity-100'
              }`}
            >
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {catalogMovies.map((movie) => (
                  <MovieCard key={movie._id} movie={movie} />
                ))}
              </div>

              <PaginationControls
                page={pagination.page}
                totalPages={pagination.totalPages}
                onPageChange={goToPage}
              />
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default HomePage;

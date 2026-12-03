import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Edit3,
  Film,
  Flame,
  Loader2,
  PlusCircle,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getPosterUrl } from '../utils/tmdb';

const QUALITY_OPTIONS = ['720p', '1080p', '4K'];

const AdminDashboardPage = () => {
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  // Import form state
  const [tmdbId, setTmdbId] = useState('');
  const [quality, setQuality] = useState('1080p');
  const [videoEmbedUrl, setVideoEmbedUrl] = useState('');
  const [isTrending, setIsTrending] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importFeedback, setImportFeedback] = useState({ type: '', message: '' });

  // Movies table state
  const [movies, setMovies] = useState([]);
  const [loadingMovies, setLoadingMovies] = useState(true);
  const [tableError, setTableError] = useState('');

  // Edit modal state
  const [editingMovie, setEditingMovie] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    quality: '1080p',
    videoEmbedUrl: '',
    isTrending: false,
    overview: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  // Inline delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const fetchMovies = async () => {
    setLoadingMovies(true);
    setTableError('');
    try {
      const { data } = await api.get('/movies', { params: { limit: 100 } });
      setMovies(data.movies || []);
    } catch (err) {
      setTableError(err.response?.data?.message || 'Failed to load movies');
    } finally {
      setLoadingMovies(false);
    }
  };

  useEffect(() => {
    if (!authLoading && isAuthenticated && user?.role === 'admin') {
      fetchMovies();
    }
  }, [authLoading, isAuthenticated, user?.role]);

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    setImportFeedback({ type: '', message: '' });

    const trimmedId = tmdbId.trim();
    if (!trimmedId) {
      setImportFeedback({ type: 'error', message: 'Please enter a TMDB Movie ID.' });
      return;
    }

    setImporting(true);
    try {
      const { data } = await api.post('/movies/fetch-tmdb', {
        tmdbId: Number(trimmedId),
        quality,
        videoEmbedUrl: videoEmbedUrl.trim(),
        isTrending,
      });

      setMovies((prev) => [data, ...prev]);
      setTmdbId('');
      setVideoEmbedUrl('');
      setQuality('1080p');
      setIsTrending(false);
      setImportFeedback({
        type: 'success',
        message: `Imported and published "${data.title}" (${data.quality}).`,
      });
    } catch (err) {
      setImportFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to import movie from TMDB.',
      });
    } finally {
      setImporting(false);
    }
  };

  const openEditModal = (movie) => {
    setEditingMovie(movie);
    setEditForm({
      title: movie.title || '',
      quality: movie.quality || '1080p',
      videoEmbedUrl: movie.videoEmbedUrl || '',
      isTrending: Boolean(movie.isTrending),
      overview: movie.overview || '',
    });
    setEditError('');
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    if (!editingMovie) return;

    setSavingEdit(true);
    setEditError('');
    try {
      const { data } = await api.put(`/movies/${editingMovie._id}`, {
        title: editForm.title.trim(),
        quality: editForm.quality,
        videoEmbedUrl: editForm.videoEmbedUrl.trim(),
        isTrending: editForm.isTrending,
        overview: editForm.overview.trim(),
      });

      setMovies((prev) => prev.map((m) => (m._id === data._id ? data : m)));
      setEditingMovie(null);
    } catch (err) {
      setEditError(err.response?.data?.message || 'Failed to update movie.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (movieId) => {
    setDeletingId(movieId);
    try {
      await api.delete(`/movies/${movieId}`);
      setMovies((prev) => prev.filter((m) => m._id !== movieId));
      setConfirmDeleteId(null);
    } catch (err) {
      setTableError(err.response?.data?.message || 'Failed to delete movie.');
    } finally {
      setDeletingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-zinc-400">
        Verifying permissions...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="rounded-2xl border border-white/10 bg-[#121622] p-8 shadow-2xl">
          <ShieldAlert className="mx-auto h-12 w-12 text-rose-500" />
          <h1 className="mt-4 text-2xl font-bold text-white">Admin Sign In Required</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Please sign in with an administrator account to access the Admin Dashboard.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-block rounded-xl bg-rose-600 px-6 py-3 text-sm font-semibold text-white hover:bg-rose-500"
          >
            Go to Login
          </Link>
        </div>
      </main>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <main className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="rounded-2xl border border-rose-500/30 bg-[#121622] p-8 shadow-2xl">
          <ShieldAlert className="mx-auto h-12 w-12 text-rose-500" />
          <h1 className="mt-4 text-2xl font-bold text-white">Access Denied</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Your account does not have administrator privileges to view this page.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-xl bg-white/10 px-6 py-3 text-sm font-semibold text-white hover:bg-white/20"
          >
            Return Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="inline-block rounded-full bg-rose-600/20 px-3 py-1 text-xs font-semibold tracking-wider text-rose-400 uppercase">
            Admin Control Panel
          </span>
          <h1 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
            Manage Movie Catalog
          </h1>
        </div>
        <div className="text-sm text-zinc-400">
          Total Titles: <span className="font-bold text-white">{movies.length}</span>
        </div>
      </div>

      {/* Import from TMDB Form */}
      <section className="rounded-2xl border border-white/10 bg-[#121622] p-6 shadow-xl">
        <div className="mb-5 flex items-center gap-2.5">
          <PlusCircle className="h-5 w-5 text-rose-500" />
          <h2 className="text-lg font-bold text-white">Import Movie from TMDB</h2>
        </div>

        {importFeedback.message && (
          <div
            className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
              importFeedback.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
            }`}
          >
            {importFeedback.message}
          </div>
        )}

        <form onSubmit={handleImportSubmit} className="grid gap-4 md:grid-cols-12">
          <div className="md:col-span-3">
            <label htmlFor="tmdbId" className="mb-1.5 block text-xs font-medium text-zinc-300">
              TMDB Movie ID
            </label>
            <input
              id="tmdbId"
              type="number"
              min="1"
              required
              value={tmdbId}
              onChange={(e) => setTmdbId(e.target.value)}
              placeholder="e.g. 550"
              className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="quality" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Quality
            </label>
            <select
              id="quality"
              value={quality}
              onChange={(e) => setQuality(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2.5 text-sm text-white focus:border-rose-500 focus:outline-none"
            >
              {QUALITY_OPTIONS.map((q) => (
                <option key={q} value={q}>
                  {q}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5">
            <label
              htmlFor="videoEmbedUrl"
              className="mb-1.5 block text-xs font-medium text-zinc-300"
            >
              Video Embed URL
            </label>
            <input
              id="videoEmbedUrl"
              type="url"
              value={videoEmbedUrl}
              onChange={(e) => setVideoEmbedUrl(e.target.value)}
              placeholder="https://www.youtube.com/embed/..."
              className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={importing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-rose-600/25 transition hover:bg-rose-500 disabled:opacity-60"
            >
              {importing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Importing...
                </>
              ) : (
                'Import & Publish'
              )}
            </button>
          </div>

          <div className="md:col-span-12">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-300">
              <input
                type="checkbox"
                checked={isTrending}
                onChange={(e) => setIsTrending(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-[#090b10] text-rose-600 focus:ring-rose-500"
              />
              <Flame className="h-3.5 w-3.5 text-rose-500" />
              Mark as Trending
            </label>
          </div>
        </form>
      </section>

      {/* Existing Movies Table */}
      <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#121622] shadow-xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Film className="h-5 w-5 text-rose-500" />
            <h2 className="text-lg font-bold text-white">Published Movies</h2>
          </div>
        </div>

        {tableError && (
          <div className="border-b border-rose-500/30 bg-rose-500/10 px-6 py-3 text-sm text-rose-300">
            {tableError}
          </div>
        )}

        {loadingMovies ? (
          <div className="p-8 text-center text-sm text-zinc-400">Loading movies...</div>
        ) : movies.length === 0 ? (
          <div className="p-12 text-center text-sm text-zinc-400">
            No movies in the catalog yet. Use the form above to import one from TMDB.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/10 bg-white/[0.02] text-xs font-semibold tracking-wider text-zinc-400 uppercase">
                <tr>
                  <th className="px-6 py-3.5">Movie</th>
                  <th className="px-4 py-3.5">TMDB ID</th>
                  <th className="px-4 py-3.5">Quality</th>
                  <th className="px-4 py-3.5">Trending</th>
                  <th className="px-4 py-3.5">Embed Link</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {movies.map((movie) => (
                  <tr key={movie._id} className="transition hover:bg-white/[0.02]">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={getPosterUrl(movie.posterPath)}
                          alt={movie.title}
                          className="h-12 w-8 rounded object-cover"
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/movie/${movie._id}`}
                            className="line-clamp-1 font-semibold text-white hover:text-rose-400"
                          >
                            {movie.title}
                          </Link>
                          <p className="text-xs text-zinc-500">
                            {movie.releaseDate?.slice(0, 4) || 'N/A'} • ★{' '}
                            {Number(movie.rating || 0).toFixed(1)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-zinc-300">
                      {movie.tmdbId}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded bg-rose-600/20 px-2 py-0.5 text-xs font-semibold text-rose-300">
                        {movie.quality || '1080p'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {movie.isTrending ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                          <Flame className="h-3 w-3" />
                          Yes
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-500">No</span>
                      )}
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3.5 text-xs text-zinc-400">
                      {movie.videoEmbedUrl || '—'}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(movie)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#090b10] px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-rose-500/50 hover:text-white"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </button>

                        {confirmDeleteId === movie._id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === movie._id}
                              onClick={() => handleDelete(movie._id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:text-white"
                              aria-label="Cancel delete"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(movie._id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-600 hover:text-white"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Edit Movie Modal */}
      {editingMovie && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#121622] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-lg font-bold text-white">Edit Movie</h3>
              <button
                type="button"
                onClick={() => setEditingMovie(null)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editError && (
              <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
                {editError}
              </div>
            )}

            <form onSubmit={handleEditSave} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">Title</label>
                <input
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-300">Quality</label>
                  <select
                    value={editForm.quality}
                    onChange={(e) => setEditForm((p) => ({ ...p, quality: e.target.value }))}
                    className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
                  >
                    {QUALITY_OPTIONS.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-300">
                    <input
                      type="checkbox"
                      checked={editForm.isTrending}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, isTrending: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-white/20 bg-[#090b10] text-rose-600"
                    />
                    Trending Movie
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Video Embed URL
                </label>
                <input
                  type="url"
                  value={editForm.videoEmbedUrl}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, videoEmbedUrl: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">Overview</label>
                <textarea
                  rows={3}
                  value={editForm.overview}
                  onChange={(e) => setEditForm((p) => ({ ...p, overview: e.target.value }))}
                  className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMovie(null)}
                  className="rounded-xl border border-white/10 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-bold text-white hover:bg-rose-500 disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};

export default AdminDashboardPage;

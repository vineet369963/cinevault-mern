const axios = require('axios');
const mongoose = require('mongoose');
const Movie = require('../models/Movie');
const User = require('../models/User');

const DEFAULT_FALLBACK_YOUTUBE = 'https://www.youtube.com/embed/aqz-KE-bpKQ?autoplay=1';
const ARCHIVE_EMBED_URL = 'https://archive.org/embed/BigBuckBunny_328';
const VIMEO_EMBED_URL = 'https://player.vimeo.com/video/1084537';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildTmdbRequestConfig = () => {
  const tmdbApiKey = process.env.TMDB_API_KEY;
  if (!tmdbApiKey) {
    return null;
  }

  // Support both TMDB v4 Read Access Token (JWT) and v3 API key
  if (tmdbApiKey.startsWith('eyJ') || tmdbApiKey.includes('.')) {
    return {
      headers: {
        Authorization: `Bearer ${tmdbApiKey}`,
        Accept: 'application/json',
      },
    };
  }

  return {
    params: { api_key: tmdbApiKey },
    headers: { Accept: 'application/json' },
  };
};

const resolveSortOption = (sortParam) => {
  switch (sortParam) {
    case 'rating':
      return { rating: -1, releaseDate: -1, _id: -1 };
    case 'trending':
      return { isTrending: -1, rating: -1, releaseDate: -1, _id: -1 };
    case 'latest':
    default:
      return { releaseDate: -1, createdAt: -1, _id: -1 };
  }
};

// @desc    Get movies with server-side pagination, title search, genre filter, and sorting
// @route   GET /api/movies
// @access  Public
const getMovies = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 24, 1), 100);
    const skip = (page - 1) * limit;

    const filter = {};

    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      filter.title = {
        $regex: escapeRegex(req.query.search.trim()),
        $options: 'i',
      };
    }

    if (typeof req.query.genre === 'string' && req.query.genre.trim()) {
      filter.genres = {
        $regex: `^${escapeRegex(req.query.genre.trim())}$`,
        $options: 'i',
      };
    }

    if (req.query.isTrending === 'true' || req.query.isTrending === 'false') {
      filter.isTrending = req.query.isTrending === 'true';
    }

    const sortOption = resolveSortOption(req.query.sort);

    const [movies, total] = await Promise.all([
      Movie.find(filter).sort(sortOption).skip(skip).limit(limit).lean(),
      Movie.countDocuments(filter),
    ]);

    return res.status(200).json({
      movies,
      page,
      limit,
      total,
      totalPages: Math.max(Math.ceil(total / limit), 1),
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get single movie details by ID
// @route   GET /api/movies/:id
// @access  Public
const getMovieById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid movie ID' });
    }

    const movie = await Movie.findById(id).lean();

    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    return res.status(200).json(movie);
  } catch (error) {
    return next(error);
  }
};

// @desc    Fetch movie details from TMDB and save to MongoDB
// @route   POST /api/movies/fetch-tmdb
// @access  Private/Admin
const fetchAndSaveTmdbMovie = async (req, res, next) => {
  try {
    const { tmdbId, videoEmbedUrl, quality, isTrending, servers } = req.body;

    const numericTmdbId = Number(tmdbId);
    if (!tmdbId || !Number.isInteger(numericTmdbId) || numericTmdbId <= 0) {
      return res.status(400).json({ message: 'Please provide a valid numeric tmdbId' });
    }

    const existingMovie = await Movie.findOne({ tmdbId: numericTmdbId });
    if (existingMovie) {
      return res.status(409).json({ message: 'Movie with this tmdbId already exists' });
    }

    const requestConfig = buildTmdbRequestConfig();
    if (!requestConfig) {
      return res.status(500).json({ message: 'Server configuration error: TMDB_API_KEY missing' });
    }

    let tmdbData;
    try {
      const response = await axios.get(
        `https://api.themoviedb.org/3/movie/${numericTmdbId}`,
        requestConfig
      );
      tmdbData = response.data;
    } catch (axiosError) {
      const status = axiosError.response?.status;
      if (status === 404) {
        return res.status(404).json({ message: 'Movie not found on TMDB' });
      }
      if (status === 401) {
        return res.status(502).json({ message: 'TMDB authentication failed: check TMDB_API_KEY' });
      }
      return res.status(502).json({
        message: 'Failed to fetch movie details from TMDB',
      });
    }

    let primaryEmbedUrl = typeof videoEmbedUrl === 'string' ? videoEmbedUrl.trim() : '';

    if (!primaryEmbedUrl) {
      try {
        const videosRes = await axios.get(
          `https://api.themoviedb.org/3/movie/${numericTmdbId}/videos`,
          requestConfig
        );
        const videos = videosRes.data?.results || [];
        const trailer =
          videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ||
          videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
          videos.find((v) => v.site === 'YouTube');
        primaryEmbedUrl = trailer
          ? `https://www.youtube.com/embed/${trailer.key}?autoplay=1`
          : DEFAULT_FALLBACK_YOUTUBE;
      } catch {
        primaryEmbedUrl = DEFAULT_FALLBACK_YOUTUBE;
      }
    }

    const resolvedServers =
      Array.isArray(servers) && servers.length > 0
        ? servers
        : [
            { name: 'Server 1 (YouTube HD)', url: primaryEmbedUrl },
            { name: 'Server 2 (Archive.org)', url: ARCHIVE_EMBED_URL },
            { name: 'Server 3 (Vimeo HD)', url: VIMEO_EMBED_URL },
          ];

    const genres = Array.isArray(tmdbData.genres)
      ? tmdbData.genres.map((genre) => genre.name).filter(Boolean)
      : [];

    const movie = await Movie.create({
      tmdbId: tmdbData.id || numericTmdbId,
      title: tmdbData.title,
      overview: tmdbData.overview || '',
      posterPath: tmdbData.poster_path || '',
      backdropPath: tmdbData.backdrop_path || '',
      releaseDate: tmdbData.release_date || '',
      rating: typeof tmdbData.vote_average === 'number' ? tmdbData.vote_average : 0,
      genres,
      videoEmbedUrl: primaryEmbedUrl,
      servers: resolvedServers,
      quality: typeof quality === 'string' && quality.trim() ? quality.trim() : '1080p',
      isTrending: typeof isTrending === 'boolean' ? isTrending : false,
    });

    return res.status(201).json(movie);
  } catch (error) {
    return next(error);
  }
};

// @desc    Update movie details
// @route   PUT /api/movies/:id
// @access  Private/Admin
const updateMovie = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid movie ID' });
    }

    const allowedFields = [
      'tmdbId',
      'title',
      'overview',
      'posterPath',
      'backdropPath',
      'releaseDate',
      'rating',
      'genres',
      'videoEmbedUrl',
      'servers',
      'quality',
      'isTrending',
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const movie = await Movie.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    return res.status(200).json(movie);
  } catch (error) {
    return next(error);
  }
};

// @desc    Delete a movie
// @route   DELETE /api/movies/:id
// @access  Private/Admin
const deleteMovie = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid movie ID' });
    }

    const movie = await Movie.findByIdAndDelete(id);

    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    await User.updateMany(
      { watchlist: movie._id },
      { $pull: { watchlist: movie._id } }
    );

    return res.status(200).json({ message: 'Movie deleted successfully', id: movie._id });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getMovies,
  getMovieById,
  fetchAndSaveTmdbMovie,
  updateMovie,
  deleteMovie,
};

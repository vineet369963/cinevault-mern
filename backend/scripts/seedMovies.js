const axios = require('axios');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Movie = require('../models/Movie');

dotenv.config();

const TOTAL_PAGES = 50;
const PAGE_BATCH_SIZE = 5;
const VIDEO_BATCH_SIZE = 20;
const BULK_WRITE_CHUNK_SIZE = 500;

const DEFAULT_FALLBACK_YOUTUBE = 'https://www.youtube.com/embed/aqz-KE-bpKQ?autoplay=1';
const ARCHIVE_EMBED_URL = 'https://archive.org/embed/BigBuckBunny_328';
const VIMEO_EMBED_URL = 'https://player.vimeo.com/video/1084537';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const buildTmdbRequestConfig = () => {
  const tmdbApiKey = process.env.TMDB_API_KEY;
  if (!tmdbApiKey) {
    throw new Error('TMDB_API_KEY is missing in .env');
  }

  if (tmdbApiKey.startsWith('eyJ') || tmdbApiKey.includes('.')) {
    return {
      headers: {
        Authorization: `Bearer ${tmdbApiKey}`,
        Accept: 'application/json',
      },
      timeout: 15000,
    };
  }

  return {
    params: { api_key: tmdbApiKey },
    headers: { Accept: 'application/json' },
    timeout: 15000,
  };
};

const fetchWithRetry = async (url, config, retries = 3) => {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await axios.get(url, config);
    } catch (err) {
      const status = err.response?.status;
      if (attempt < retries && (status === 429 || status >= 500 || !status)) {
        const retryAfterMs = Number(err.response?.headers?.['retry-after']) * 1000 || 500 * (attempt + 1);
        await sleep(retryAfterMs);
        continue;
      }
      throw err;
    }
  }
  return null;
};

const fetchGenreMap = async (config) => {
  const { data } = await fetchWithRetry(
    'https://api.themoviedb.org/3/genre/movie/list',
    config
  );
  const map = new Map();
  for (const g of data.genres || []) {
    map.set(g.id, g.name);
  }
  return map;
};

const fetchEndpointPages = async (endpoint, totalPages, config) => {
  const collected = [];

  for (let start = 1; start <= totalPages; start += PAGE_BATCH_SIZE) {
    const end = Math.min(start + PAGE_BATCH_SIZE - 1, totalPages);
    const batchPages = [];
    for (let page = start; page <= end; page += 1) {
      batchPages.push(page);
    }

    const responses = await Promise.all(
      batchPages.map((page) =>
        fetchWithRetry(
          `https://api.themoviedb.org/3${endpoint}?page=${page}`,
          config
        ).catch((err) => {
          console.warn(`Warning: failed ${endpoint} page ${page}: ${err.message}`);
          return null;
        })
      )
    );

    for (const res of responses) {
      if (res?.data?.results) {
        for (const movie of res.data.results) {
          collected.push({ ...movie, _source: endpoint, _page: res.data.page || 1 });
        }
      }
    }

    console.log(`Fetched ${endpoint} pages ${start}-${end} (total collected: ${collected.length})`);
    if (end < totalPages) {
      await sleep(200);
    }
  }

  return collected;
};

const fetchYoutubeTrailerUrl = async (tmdbId, config) => {
  try {
    const res = await fetchWithRetry(
      `https://api.themoviedb.org/3/movie/${tmdbId}/videos`,
      config,
      2
    );
    const videos = res?.data?.results || [];
    const trailer =
      videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ||
      videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
      videos.find((v) => v.site === 'YouTube');

    if (trailer?.key) {
      return `https://www.youtube.com/embed/${trailer.key}?autoplay=1`;
    }
  } catch {
    // Fall back gracefully when a title has no TMDB video metadata
  }
  return DEFAULT_FALLBACK_YOUTUBE;
};

const seedMovies = async () => {
  await connectDB();
  const config = buildTmdbRequestConfig();

  console.log('Fetching TMDB genre dictionary...');
  const genreMap = await fetchGenreMap(config);

  console.log(`Fetching ${TOTAL_PAGES} pages from /movie/popular and /movie/top_rated...`);
  const [popularMovies, topRatedMovies] = await Promise.all([
    fetchEndpointPages('/movie/popular', TOTAL_PAGES, config),
    fetchEndpointPages('/movie/top_rated', TOTAL_PAGES, config),
  ]);

  const uniqueMap = new Map();
  for (const item of [...popularMovies, ...topRatedMovies]) {
    if (!item?.id || !item?.title) continue;
    const existing = uniqueMap.get(item.id);
    if (!existing) {
      uniqueMap.set(item.id, item);
    } else if (item._source === '/movie/popular' && existing._source !== '/movie/popular') {
      // Prefer popular source metadata for trending calculation
      uniqueMap.set(item.id, item);
    }
  }

  const uniqueMovies = Array.from(uniqueMap.values());
  console.log(`Collected ${uniqueMovies.length} unique movies. Fetching YouTube trailers...`);

  const ops = [];
  for (let i = 0; i < uniqueMovies.length; i += VIDEO_BATCH_SIZE) {
    const slice = uniqueMovies.slice(i, i + VIDEO_BATCH_SIZE);
    const trailerUrls = await Promise.all(
      slice.map((movie) => fetchYoutubeTrailerUrl(movie.id, config))
    );

    slice.forEach((movie, idx) => {
      const server1Url = trailerUrls[idx];
      const genres = Array.isArray(movie.genre_ids)
        ? movie.genre_ids.map((gid) => genreMap.get(gid)).filter(Boolean)
        : [];
      const rating = typeof movie.vote_average === 'number' ? Number(movie.vote_average.toFixed(1)) : 0;
      const isTrending =
        movie._source === '/movie/popular' && (movie._page <= 3 || (movie.popularity || 0) >= 80);

      ops.push({
        updateOne: {
          filter: { tmdbId: movie.id },
          update: {
            $set: {
              tmdbId: movie.id,
              title: movie.title,
              overview: movie.overview || '',
              posterPath: movie.poster_path || '',
              backdropPath: movie.backdrop_path || '',
              releaseDate: movie.release_date || '',
              rating,
              genres,
              videoEmbedUrl: server1Url,
              servers: [
                { name: 'Server 1 · Official YouTube', url: server1Url },
                { name: 'Server 2 · Archive.org HD', url: ARCHIVE_EMBED_URL },
                { name: 'Server 3 · Vimeo HD', url: VIMEO_EMBED_URL },
              ],
              quality: rating >= 7.5 ? '4K' : '1080p',
              isTrending,
            },
          },
          upsert: true,
        },
      });
    });

    const doneCount = Math.min(i + slice.length, uniqueMovies.length);
    if (doneCount % 200 === 0 || doneCount === uniqueMovies.length) {
      console.log(`Prepared trailers & server payloads: ${doneCount}/${uniqueMovies.length}`);
    }
    await sleep(120);
  }

  console.log(`Running bulkWrite (${ops.length} operations)...`);
  let totalUpserted = 0;
  let totalModified = 0;

  for (let i = 0; i < ops.length; i += BULK_WRITE_CHUNK_SIZE) {
    const chunk = ops.slice(i, i + BULK_WRITE_CHUNK_SIZE);
    const result = await Movie.bulkWrite(chunk, { ordered: false });
    totalUpserted += result.upsertedCount || 0;
    totalModified += result.modifiedCount || 0;
  }

  const totalInDb = await Movie.countDocuments();
  console.log(
    `Seed complete! Upserted: ${totalUpserted}, Updated: ${totalModified}, Total in MongoDB Atlas: ${totalInDb}`
  );
};

seedMovies()
  .then(async () => {
    await mongoose.disconnect();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('Seed failed:', err.message);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });

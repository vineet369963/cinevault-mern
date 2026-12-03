export const TMDB_IMAGE_BASE_W500 = 'https://image.tmdb.org/t/p/w500';
export const TMDB_IMAGE_BASE_ORIGINAL = 'https://image.tmdb.org/t/p/original';

export const POSTER_FALLBACK =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="500" height="750" viewBox="0 0 500 750">
      <rect width="500" height="750" fill="#121622"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#52525b" font-family="sans-serif" font-size="24">No Poster</text>
    </svg>`
  );

export const BACKDROP_FALLBACK =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
      <defs>
        <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#181d2c"/>
          <stop offset="100%" stop-color="#090b10"/>
        </linearGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#g)"/>
    </svg>`
  );

export const getPosterUrl = (posterPath) => {
  if (!posterPath) return POSTER_FALLBACK;
  if (posterPath.startsWith('http://') || posterPath.startsWith('https://')) {
    return posterPath;
  }
  const normalized = posterPath.startsWith('/') ? posterPath : `/${posterPath}`;
  return `${TMDB_IMAGE_BASE_W500}${normalized}`;
};

export const getBackdropUrl = (backdropPath) => {
  if (!backdropPath) return BACKDROP_FALLBACK;
  if (backdropPath.startsWith('http://') || backdropPath.startsWith('https://')) {
    return backdropPath;
  }
  const normalized = backdropPath.startsWith('/') ? backdropPath : `/${backdropPath}`;
  return `${TMDB_IMAGE_BASE_ORIGINAL}${normalized}`;
};

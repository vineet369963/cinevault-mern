import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MovieCard from './MovieCard';

const MovieRow = ({ title, movies = [], viewAllLink }) => {
  const scrollRef = useRef(null);

  if (!movies.length) return null;

  const scrollByAmount = (direction) => {
    if (!scrollRef.current) return;
    const distance = scrollRef.current.clientWidth * 0.75;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: 'smooth',
    });
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="h-6 w-1 rounded-full bg-rose-600" />
          <h2 className="text-lg font-bold tracking-tight text-white sm:text-xl">
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {viewAllLink && (
            <Link
              to={viewAllLink}
              className="mr-2 text-xs font-semibold text-rose-400 transition hover:text-rose-300 sm:text-sm"
            >
              View All
            </Link>
          )}
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label={`Scroll ${title} left`}
            className="hidden h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#121622] text-zinc-300 transition hover:border-rose-500/60 hover:text-white sm:flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label={`Scroll ${title} right`}
            className="hidden h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#121622] text-zinc-300 transition hover:border-rose-500/60 hover:text-white sm:flex"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="movie-scroll flex gap-4 overflow-x-auto pb-3"
      >
        {movies.map((movie) => (
          <div
            key={movie._id}
            className="w-[160px] flex-shrink-0 sm:w-[185px] md:w-[200px]"
          >
            <MovieCard movie={movie} />
          </div>
        ))}
      </div>
    </section>
  );
};

export default MovieRow;

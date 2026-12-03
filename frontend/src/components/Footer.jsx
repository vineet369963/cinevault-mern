import { Film } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="mt-16 border-t border-white/10 bg-[#07090d] py-8">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm text-zinc-400 sm:flex-row sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-bold text-white">
          <Film className="h-4 w-4 text-rose-500" />
          <span>
            Cine<span className="text-rose-500">Vault</span>
          </span>
        </Link>
        <p className="text-center text-xs text-zinc-500">
          Built with MERN Stack, Tailwind CSS &amp; TMDB metadata.
        </p>
      </div>
    </footer>
  );
};

export default Footer;

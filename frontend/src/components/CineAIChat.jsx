import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Send, Sparkles, Star, X } from 'lucide-react';
import api from '../services/api';
import { getPosterUrl } from '../utils/tmdb';

const STARTER_PROMPTS = [
  'Mind-bending Sci-Fi 🧠',
  'Best Action Thrillers 🔥',
  'Feel-good Movies 😊',
];

const INITIAL_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  text: "Hi! I'm CineAI. Tell me your mood, favorite genre, or a movie vibe, and I'll pick 4 great titles from CineVault for you.",
  movies: [],
  recommendedTitles: [],
};

const CineAIChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [isTyping, setIsTyping] = useState(false);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  const sendMessage = async (rawText) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const { data } = await api.post('/ai/recommend', { userMessage: trimmed });
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'Here are my top picks for you!',
          movies: Array.isArray(data.movies) ? data.movies : [],
          recommendedTitles: Array.isArray(data.recommendedTitles)
            ? data.recommendedTitles
            : [],
        },
      ]);
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        'Sorry, I could not reach CineAI right now. Please try again.';

      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          isError: true,
          text: errorMessage,
          movies: [],
          recommendedTitles: [],
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="fixed right-4 bottom-4 z-50 sm:right-6 sm:bottom-6">
      {/* Chat Window */}
      {isOpen && (
        <section
          aria-label="CineAI Movie Recommendation Chatbot"
          className="mb-3 flex h-[540px] max-h-[78vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0e121b]/95 shadow-2xl shadow-black/80 backdrop-blur-xl sm:w-[400px]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-rose-600/25 via-[#141928] to-indigo-600/20 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-fuchsia-600 text-white shadow-lg shadow-rose-600/30">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-white">CineAI Assistant</h2>
                <p className="flex items-center gap-1.5 text-[11px] text-zinc-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Powered by Gemini AI
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close CineAI chat"
              className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages Area */}
          <div className="movie-scroll flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      isUser
                        ? 'rounded-br-sm bg-rose-600 text-white shadow-md shadow-rose-600/20'
                        : msg.isError
                          ? 'rounded-bl-sm border border-rose-500/40 bg-rose-500/10 text-rose-200'
                          : 'rounded-bl-sm border border-white/10 bg-[#171c2b] text-zinc-100'
                    }`}
                  >
                    {!isUser && (
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-rose-400">
                        <Bot className="h-3.5 w-3.5" />
                        <span>CineAI</span>
                      </div>
                    )}
                    <p>{msg.text}</p>
                  </div>

                  {/* Matched Mini Movie Cards */}
                  {!isUser && msg.movies?.length > 0 && (
                    <div className="mt-2.5 grid w-full grid-cols-2 gap-2">
                      {msg.movies.map((movie) => (
                        <Link
                          key={movie._id}
                          to={`/movie/${movie._id}`}
                          className="group flex items-center gap-2.5 overflow-hidden rounded-xl border border-white/10 bg-[#141928] p-1.5 transition hover:border-rose-500/60 hover:bg-[#1a2033]"
                        >
                          <img
                            src={getPosterUrl(movie.posterPath)}
                            alt={movie.title}
                            className="h-14 w-10 flex-shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-xs font-semibold text-zinc-100 group-hover:text-rose-400">
                              {movie.title}
                            </p>
                            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-400">
                              <span className="inline-flex items-center gap-0.5 text-amber-400">
                                <Star className="h-3 w-3 fill-amber-400" />
                                {Number(movie.rating || 0).toFixed(1)}
                              </span>
                              {movie.quality && (
                                <span className="rounded bg-rose-600/20 px-1 py-0.5 text-[9px] font-bold text-rose-300 uppercase">
                                  {movie.quality}
                                </span>
                              )}
                            </div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Fallback title search chips if no catalog match */}
                  {!isUser &&
                    msg.movies?.length === 0 &&
                    msg.recommendedTitles?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {msg.recommendedTitles.map((title) => (
                          <Link
                            key={title}
                            to={`/?search=${encodeURIComponent(title)}`}
                            className="rounded-lg border border-white/10 bg-[#141928] px-2.5 py-1 text-xs text-zinc-300 transition hover:border-rose-500/50 hover:text-white"
                          >
                            {title}
                          </Link>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {/* Starter Prompt Chips */}
            {messages.length === 1 && !isTyping && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-medium tracking-wider text-zinc-400 uppercase">
                  Try asking
                </p>
                <div className="flex flex-wrap gap-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="rounded-full border border-white/15 bg-[#161b2a] px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-rose-500/70 hover:bg-rose-600/20 hover:text-white"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-white/10 bg-[#171c2b] px-4 py-3">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-rose-400 [animation-delay:-0.3s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-rose-400 [animation-delay:-0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-rose-400" />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-white/10 bg-[#0b0e15] p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for a movie mood or genre..."
              disabled={isTyping}
              className="flex-1 rounded-xl border border-white/10 bg-[#141928] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-600 text-white shadow-lg shadow-rose-600/25 transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {/* Glowing Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="group relative ml-auto flex items-center gap-2 rounded-full border border-rose-400/40 bg-gradient-to-r from-rose-600 via-pink-600 to-fuchsia-600 px-5 py-3 text-sm font-bold text-white shadow-[0_0_25px_rgba(225,29,72,0.55)] transition hover:scale-105 hover:shadow-[0_0_32px_rgba(225,29,72,0.8)]"
      >
        <span>{isOpen ? 'Close CineAI' : 'Ask CineAI ✨'}</span>
      </button>
    </div>
  );
};

export default CineAIChat;

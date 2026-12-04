const { GoogleGenAI, Type } = require('@google/genai');
const Movie = require('../models/Movie');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const DEFAULT_MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.1-flash-lite',
];

const RECOMMENDATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description: 'A friendly, concise movie recommendation message (2-3 sentences).',
    },
    recommendedTitles: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Exactly 4 exact movie titles matching the user request.',
    },
  },
  required: ['reply', 'recommendedTitles'],
};

const extractResponseText = (response) => {
  if (typeof response?.text === 'string') {
    return response.text;
  }
  const parts = response?.candidates?.[0]?.content?.parts;
  if (Array.isArray(parts)) {
    return parts.map((p) => p.text || '').join('');
  }
  return '';
};

const generateWithFallback = async (ai, userMessage, models) => {
  let lastError = null;

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: userMessage,
        config: {
          systemInstruction:
            'You are CineAI, an expert, friendly movie recommendation assistant for CineVault. Suggest 4 well-known movies that best match the user mood, genre, or prompt. Keep your reply warm and concise (2-3 sentences), and return the 4 exact official movie titles in recommendedTitles.',
          responseMimeType: 'application/json',
          responseSchema: RECOMMENDATION_SCHEMA,
          temperature: 0.7,
        },
      });
      const rawText = extractResponseText(response);
      return JSON.parse(rawText);
    } catch (err) {
      lastError = err;
      const status = err?.status || err?.statusCode;
      const errMsg = err?.message || '';
      const isRetryableModelError =
        status === 404 ||
        status === 503 ||
        /NOT_FOUND|UNAVAILABLE|high demand/i.test(errMsg);

      if (!isRetryableModelError) {
        throw err;
      }
      console.warn(`CineAI fallback from ${model} (${status || 'error'})`);
    }
  }

  throw lastError;
};

// @desc    Get AI movie recommendations and match against MongoDB catalog
// @route   POST /api/ai/recommend
// @access  Public
const recommendMovies = async (req, res, next) => {
  try {
    const { userMessage } = req.body || {};

    if (typeof userMessage !== 'string' || !userMessage.trim()) {
      return res.status(400).json({ message: 'Please provide a non-empty userMessage' });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      return res.status(503).json({
        message: 'CineAI is not configured: GEMINI_API_KEY is missing on the server.',
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const customModel = process.env.GEMINI_MODEL?.trim();
    const models = customModel
      ? [customModel, ...DEFAULT_MODEL_CANDIDATES.filter((m) => m !== customModel)]
      : DEFAULT_MODEL_CANDIDATES;

    let aiResult;
    try {
      aiResult = await generateWithFallback(ai, userMessage.trim(), models);
    } catch (aiError) {
      const status = aiError?.status || aiError?.statusCode;
      const errMsg = aiError?.message || '';
      console.error('CineAI error:', status, errMsg);

      if (
        status === 429 ||
        /429|RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(errMsg)
      ) {
        return res.status(429).json({
          message: 'CineAI is receiving too many requests right now. Please try again in a moment.',
        });
      }

      if (
        status === 401 ||
        status === 403 ||
        /API_KEY_INVALID|invalid api key|permission/i.test(errMsg)
      ) {
        return res.status(502).json({
          message: 'CineAI authentication failed: please verify GEMINI_API_KEY.',
        });
      }

      if (aiError instanceof SyntaxError) {
        return res.status(502).json({
          message: 'CineAI returned an unexpected response format. Please try again.',
        });
      }

      if (status === 503 || /UNAVAILABLE|high demand/i.test(errMsg)) {
        return res.status(503).json({
          message: 'CineAI is experiencing high demand right now. Please try again in a few seconds.',
        });
      }

      return res.status(502).json({
        message: 'Unable to reach CineAI right now. Please try again shortly.',
      });
    }

    const reply =
      typeof aiResult?.reply === 'string' && aiResult.reply.trim()
        ? aiResult.reply.trim()
        : 'Here are some movie recommendations tailored to your mood!';

    const recommendedTitles = Array.isArray(aiResult?.recommendedTitles)
      ? aiResult.recommendedTitles
          .filter((t) => typeof t === 'string' && t.trim())
          .map((t) => t.trim())
          .slice(0, 4)
      : [];

    let movies = [];
    if (recommendedTitles.length > 0) {
      const orFilters = recommendedTitles.map((title) => ({
        title: { $regex: escapeRegex(title), $options: 'i' },
      }));

      const matchedDocs = await Movie.find({ $or: orFilters })
        .select('_id title posterPath rating releaseDate quality genres')
        .sort({ rating: -1 })
        .limit(12)
        .lean();

      // Prioritize exact case-insensitive title matches, then keep up to 6 unique movies
      const lowerTitles = new Set(recommendedTitles.map((t) => t.toLowerCase()));
      matchedDocs.sort((a, b) => {
        const aExact = lowerTitles.has(a.title.toLowerCase()) ? 1 : 0;
        const bExact = lowerTitles.has(b.title.toLowerCase()) ? 1 : 0;
        if (aExact !== bExact) return bExact - aExact;
        return (b.rating || 0) - (a.rating || 0);
      });

      const seen = new Set();
      movies = matchedDocs
        .filter((doc) => {
          const idStr = String(doc._id);
          if (seen.has(idStr)) return false;
          seen.add(idStr);
          return true;
        })
        .slice(0, 6);
    }

    return res.status(200).json({
      reply,
      recommendedTitles,
      movies,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { recommendMovies };

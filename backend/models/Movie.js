const mongoose = require('mongoose');

const serverSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const movieSchema = new mongoose.Schema(
  {
    tmdbId: {
      type: Number,
      required: [true, 'TMDB ID is required'],
      unique: true,
    },
    title: {
      type: String,
      required: [true, 'Movie title is required'],
      trim: true,
    },
    overview: {
      type: String,
      default: '',
      trim: true,
    },
    posterPath: {
      type: String,
      default: '',
      trim: true,
    },
    backdropPath: {
      type: String,
      default: '',
      trim: true,
    },
    releaseDate: {
      type: String,
      default: '',
      trim: true,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 10,
    },
    genres: {
      type: [String],
      default: [],
    },
    videoEmbedUrl: {
      type: String,
      default: '',
      trim: true,
    },
    servers: {
      type: [serverSchema],
      default: [],
    },
    quality: {
      type: String,
      default: '1080p',
      trim: true,
    },
    isTrending: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

movieSchema.index({ title: 1 });
movieSchema.index({ genres: 1 });
movieSchema.index({ isTrending: -1, rating: -1 });
movieSchema.index({ rating: -1, createdAt: -1 });
movieSchema.index({ releaseDate: -1, createdAt: -1 });

module.exports = mongoose.model('Movie', movieSchema);

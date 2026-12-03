const express = require('express');
const {
  getMovies,
  getMovieById,
  fetchAndSaveTmdbMovie,
  updateMovie,
  deleteMovie,
} = require('../controllers/movieController');
const { protect, admin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getMovies);
router.post('/fetch-tmdb', protect, admin, fetchAndSaveTmdbMovie);
router.get('/:id', getMovieById);
router.put('/:id', protect, admin, updateMovie);
router.delete('/:id', protect, admin, deleteMovie);

module.exports = router;

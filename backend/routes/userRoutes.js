const express = require('express');
const { getWatchlist, toggleWatchlist } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/watchlist', protect, getWatchlist);
router.post('/watchlist/:movieId', protect, toggleWatchlist);

module.exports = router;

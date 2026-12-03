const mongoose = require('mongoose');
const Movie = require('../models/Movie');
const User = require('../models/User');

// @desc    Get current user's watchlist
// @route   GET /api/user/watchlist
// @access  Private
const getWatchlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('watchlist');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({ watchlist: user.watchlist });
  } catch (error) {
    return next(error);
  }
};

// @desc    Toggle adding/removing a movie from the user's watchlist
// @route   POST /api/user/watchlist/:movieId
// @access  Private
const toggleWatchlist = async (req, res, next) => {
  try {
    const { movieId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(movieId)) {
      return res.status(400).json({ message: 'Invalid movie ID' });
    }

    const movie = await Movie.findById(movieId);
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const existingIndex = user.watchlist.findIndex(
      (id) => id.toString() === movieId
    );

    let inWatchlist;
    if (existingIndex !== -1) {
      user.watchlist.splice(existingIndex, 1);
      inWatchlist = false;
    } else {
      user.watchlist.push(movie._id);
      inWatchlist = true;
    }

    await user.save();
    await user.populate('watchlist');

    return res.status(200).json({
      message: inWatchlist ? 'Movie added to watchlist' : 'Movie removed from watchlist',
      inWatchlist,
      watchlist: user.watchlist,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getWatchlist, toggleWatchlist };

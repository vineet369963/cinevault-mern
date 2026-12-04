const express = require('express');
const { recommendMovies } = require('../controllers/aiController');

const router = express.Router();

router.post('/recommend', recommendMovies);

module.exports = router;

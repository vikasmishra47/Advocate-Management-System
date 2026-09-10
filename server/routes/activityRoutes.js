const express = require('express');
const controller = require('../controllers/activityController');

const router = express.Router();

router.get('/', controller.getRecent);

module.exports = router;

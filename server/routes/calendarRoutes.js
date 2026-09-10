const express = require('express');
const { validate } = require('../middleware/validate');
const { calendarQueryRules } = require('../utils/validators');
const controller = require('../controllers/calendarController');

const router = express.Router();

router.get('/events', calendarQueryRules, validate, controller.getEvents);

module.exports = router;

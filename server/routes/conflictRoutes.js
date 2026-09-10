const express = require('express');
const { validate } = require('../middleware/validate');
const { conflictCheckRules } = require('../utils/validators');
const controller = require('../controllers/conflictController');

const router = express.Router();
router.post('/', conflictCheckRules, validate, controller.check);
module.exports = router;

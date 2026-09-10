const express = require('express');
const { validate } = require('../middleware/validate');
const { courtFeeRules } = require('../utils/validators');
const controller = require('../controllers/courtFeeController');

const router = express.Router();
router.post('/calculate', courtFeeRules, validate, controller.calculate);
module.exports = router;

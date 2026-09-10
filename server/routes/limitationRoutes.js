const express = require('express');
const controller = require('../controllers/limitationController');

const router = express.Router();
router.get('/', controller.list);
router.post('/run-check', controller.runCheck);
module.exports = router;

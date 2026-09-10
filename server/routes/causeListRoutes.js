const express = require('express');
const controller = require('../controllers/causeListController');

const router = express.Router();
router.get('/', controller.getCauseList);
module.exports = router;

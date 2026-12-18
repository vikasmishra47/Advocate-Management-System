const express = require('express');
const controller = require('../controllers/aiController');

const router = express.Router();

router.get('/status', controller.getStatus);
router.post('/summarize', controller.summarize);
router.post('/hearing-prep', controller.hearingPrep);
router.post('/client-update', controller.clientUpdate);
router.post('/ask', controller.ask);

module.exports = router;

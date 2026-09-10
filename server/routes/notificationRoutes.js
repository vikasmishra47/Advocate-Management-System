const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId, messageRules } = require('../utils/validators');
const controller = require('../controllers/notificationController');

const router = express.Router();
router.get('/', controller.list);
router.post('/read-all', controller.markAllRead);
router.patch('/:id/read', mongoId(), validate, controller.markRead);
router.post('/cases/:id/message', mongoId(), messageRules, validate, controller.sendCaseMessage);
module.exports = router;

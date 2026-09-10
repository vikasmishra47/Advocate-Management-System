const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId, timeEntryRules, timeEntryUpdateRules } = require('../utils/validators');
const controller = require('../controllers/timeEntryController');

const router = express.Router();
router.get('/', controller.getAll);
router.get('/running', controller.getRunning);
router.post('/', timeEntryRules, validate, controller.create);
router.post('/:id/stop', mongoId(), validate, controller.stop);
router.put('/:id', mongoId(), timeEntryUpdateRules, validate, controller.update);
router.delete('/:id', mongoId(), validate, controller.remove);
module.exports = router;

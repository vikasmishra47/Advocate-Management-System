const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId, caseRules, caseQueryRules, caseStatusRules, caseSyncRules } = require('../utils/validators');
const controller = require('../controllers/caseController');

const router = express.Router();

router.get('/', caseQueryRules, validate, controller.getAll);
router.get('/:id/status-provider', mongoId(), validate, controller.getStatusProvider);
router.get('/:id', mongoId(), validate, controller.getById);
router.post('/', caseRules, validate, controller.create);
router.patch('/:id/status', mongoId(), caseStatusRules, validate, controller.updateStatus);
router.post('/:id/sync', mongoId(), caseSyncRules, validate, controller.syncStatus);
router.post('/:id/ecourts-refresh', mongoId(), caseSyncRules, validate, controller.syncStatus);
router.put('/:id', mongoId(), caseRules, validate, controller.update);
router.delete('/:id', mongoId(), validate, controller.remove);

module.exports = router;

const express = require('express');
const { validate } = require('../middleware/validate');
const {
  mongoId,
  registryCreateRules,
  stampDutyRules,
  stageRules,
  checklistRules,
} = require('../utils/validators');
const controller = require('../controllers/registryController');

const router = express.Router();

router.get('/', controller.getAll);
router.post('/calculate-stamp-duty', stampDutyRules, validate, controller.calculateStampDuty);
router.patch('/:id/stage', mongoId(), stageRules, validate, controller.advanceRegistryStage);
router.patch('/:id/checklist', mongoId(), checklistRules, validate, controller.toggleChecklistItem);
router.get('/:id', mongoId(), validate, controller.getById);
router.post('/', registryCreateRules, validate, controller.create);
router.put('/:id', mongoId(), registryCreateRules, validate, controller.update);
router.delete('/:id', mongoId(), validate, controller.remove);

module.exports = router;

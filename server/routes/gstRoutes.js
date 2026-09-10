const express = require('express');
const { validate } = require('../middleware/validate');
const {
  mongoId,
  gstCreateRules,
  gstLiabilityRules,
  gstStageRules,
  checklistRules,
} = require('../utils/validators');
const controller = require('../controllers/gstController');

const router = express.Router();

router.get('/', controller.getAll);
router.post('/calculate-liability', gstLiabilityRules, validate, controller.calculateLiability);
router.patch('/:id/stage', mongoId(), gstStageRules, validate, controller.advanceStage);
router.patch('/:id/checklist', mongoId(), checklistRules, validate, controller.toggleChecklistItem);
router.get('/:id', mongoId(), validate, controller.getById);
router.post('/', gstCreateRules, validate, controller.create);
router.put('/:id', mongoId(), gstCreateRules, validate, controller.update);
router.delete('/:id', mongoId(), validate, controller.remove);

module.exports = router;

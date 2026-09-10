const express = require('express');
const { validate } = require('../middleware/validate');
const {
  mongoId,
  itrCreateRules,
  itrTaxRules,
  itrStageRules,
  checklistRules,
} = require('../utils/validators');
const controller = require('../controllers/itrController');

const router = express.Router();

router.get('/', controller.getAll);
router.post('/calculate-tax', itrTaxRules, validate, controller.calculateTax);
router.patch('/:id/stage', mongoId(), itrStageRules, validate, controller.advanceStage);
router.patch('/:id/checklist', mongoId(), checklistRules, validate, controller.toggleChecklistItem);
router.get('/:id', mongoId(), validate, controller.getById);
router.post('/', itrCreateRules, validate, controller.create);
router.put('/:id', mongoId(), itrCreateRules, validate, controller.update);
router.delete('/:id', mongoId(), validate, controller.remove);

module.exports = router;

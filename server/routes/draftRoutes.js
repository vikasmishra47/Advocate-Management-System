const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId, draftCreateRules, draftUpdateRules, generateAiRules } = require('../utils/validators');
const controller = require('../controllers/draftController');

const router = express.Router();

router.get('/', controller.getAll);
router.post('/generate-ai', generateAiRules, validate, controller.generateAIDraft);
router.post('/:id/generate-ai', mongoId(), generateAiRules, validate, controller.generateAIDraft);
router.get('/:id', mongoId(), validate, controller.getById);
router.post('/', draftCreateRules, validate, controller.create);
router.put('/:id', mongoId(), draftUpdateRules, validate, controller.update);
router.delete('/:id', mongoId(), validate, controller.remove);

module.exports = router;

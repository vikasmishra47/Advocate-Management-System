const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId, taskTemplateRules } = require('../utils/validators');
const controller = require('../controllers/taskTemplateController');

const router = express.Router();
router.get('/', controller.getAll);
router.post('/', taskTemplateRules, validate, controller.create);
router.put('/:id', mongoId(), taskTemplateRules, validate, controller.update);
router.delete('/:id', mongoId(), validate, controller.remove);
module.exports = router;

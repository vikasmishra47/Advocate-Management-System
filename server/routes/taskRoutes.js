const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId, taskRules } = require('../utils/validators');
const controller = require('../controllers/taskController');

const router = express.Router();
router.get('/', controller.getAll);
router.post('/', taskRules, validate, controller.create);
router.patch('/:id/toggle', mongoId(), validate, controller.toggle);
router.put('/:id', mongoId(), validate, controller.update);
router.delete('/:id', mongoId(), validate, controller.remove);
module.exports = router;

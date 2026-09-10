const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId, hearingRules } = require('../utils/validators');
const controller = require('../controllers/hearingController');

const router = express.Router();

router.get('/', controller.getAll);
router.get('/:id', mongoId(), validate, controller.getById);
router.post('/', hearingRules, validate, controller.create);
router.put('/:id', mongoId(), hearingRules, validate, controller.update);
router.delete('/:id', mongoId(), validate, controller.remove);

module.exports = router;

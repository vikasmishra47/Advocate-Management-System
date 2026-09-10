const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId, delegationRules, delegationUpdateRules } = require('../utils/validators');
const controller = require('../controllers/delegationController');

const router = express.Router();

router.get('/', controller.getAll);
router.get('/:id', mongoId(), validate, controller.getById);
router.post('/', delegationRules, validate, controller.create);
router.put('/:id', mongoId(), delegationUpdateRules, validate, controller.update);
router.patch('/:id', mongoId(), delegationUpdateRules, validate, controller.update);
router.delete('/:id', mongoId(), validate, controller.remove);

module.exports = router;

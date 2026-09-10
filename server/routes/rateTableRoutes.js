const express = require('express');
const { validate } = require('../middleware/validate');
const { rateTableKeyRules, rateTableUpdateRules } = require('../utils/validators');
const { roleCheck } = require('../middleware/roleCheck');
const controller = require('../controllers/rateTableController');

const router = express.Router();

router.get('/', controller.getAll);
router.get('/:key', rateTableKeyRules, validate, controller.getByKey);
router.put('/:key', roleCheck('admin'), rateTableKeyRules, rateTableUpdateRules, validate, controller.update);

module.exports = router;

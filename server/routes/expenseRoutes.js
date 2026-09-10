const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId, expenseRules } = require('../utils/validators');
const { upload } = require('../services/documentUploadService');
const controller = require('../controllers/expenseController');

const router = express.Router();
router.get('/', controller.getAll);
router.post('/', upload.single('receipt'), expenseRules, validate, controller.create);
router.put('/:id', mongoId(), upload.single('receipt'), validate, controller.update);
router.delete('/:id', mongoId(), validate, controller.remove);
module.exports = router;

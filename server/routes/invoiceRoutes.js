const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId, invoiceGenerateRules } = require('../utils/validators');
const controller = require('../controllers/invoiceController');

const router = express.Router();
router.get('/', controller.getAll);
router.post('/generate', invoiceGenerateRules, validate, controller.generate);
router.get('/:id/preview', mongoId(), validate, controller.preview);
router.post('/:id/confirm', mongoId(), validate, controller.confirm);
router.post('/:id/paid', mongoId(), validate, controller.markPaid);
router.post('/:id/payment-link', mongoId(), validate, controller.createPaymentLink);
router.get('/:id', mongoId(), validate, controller.getById);
router.delete('/:id', mongoId(), validate, controller.remove);
module.exports = router;

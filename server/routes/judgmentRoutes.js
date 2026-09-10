const express = require('express');
const { validate } = require('../middleware/validate');
const { judgmentDocumentRules } = require('../utils/validators');
const controller = require('../controllers/judgmentDocumentController');

const router = express.Router();

router.get('/document', judgmentDocumentRules, validate, controller.getDocument);

module.exports = router;

const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId } = require('../utils/validators');
const controller = require('../controllers/portalController');

const router = express.Router();
router.get('/dashboard', controller.dashboard);
router.get('/cases', controller.cases);
router.get('/cases/:id', mongoId(), validate, controller.caseById);
router.get('/documents', controller.documents);
module.exports = router;

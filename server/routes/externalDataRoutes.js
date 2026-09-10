const express = require('express');
const { validate } = require('../middleware/validate');
const {
  ifscParamRules,
  gstinParamRules,
  cinParamRules,
  udyamParamRules,
  judgmentSearchRules,
} = require('../utils/validators');
const controller = require('../controllers/externalDataController');

const router = express.Router();

router.get('/status', controller.status);
router.get('/ifsc/:code', ifscParamRules, validate, controller.lookupIfsc);
router.get('/gstin/:gstin', gstinParamRules, validate, controller.verifyGstin);
router.get('/mca/:cin', cinParamRules, validate, controller.lookupMca);
router.get('/udyam/:number', udyamParamRules, validate, controller.verifyUdyam);
router.get('/judgments', judgmentSearchRules, validate, controller.searchJudgments);

module.exports = router;

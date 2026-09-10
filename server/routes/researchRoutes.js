const express = require('express');
const { validate } = require('../middleware/validate');
const {
  mongoId,
  savedResearchCreateRules,
  savedResearchUpdateRules,
  savedResearchItemRules,
  savedResearchReorderRules,
  annotationUpsertRules,
  statuteCreateRules,
  statuteUpdateRules,
  researchCaseIdRules,
  annotationQueryRules,
} = require('../utils/validators');
const controller = require('../controllers/researchController');

const router = express.Router();

router.get('/status', controller.getStatus);
router.get('/history', controller.listHistory);

router.get('/saved', controller.listSaved);
router.post('/saved', savedResearchCreateRules, validate, controller.createSaved);
router.get('/saved/:id', mongoId(), validate, controller.getSaved);
router.put('/saved/:id', mongoId(), savedResearchUpdateRules, validate, controller.updateSaved);
router.delete('/saved/:id', mongoId(), validate, controller.removeSaved);
router.post('/saved/:id/items', mongoId(), savedResearchItemRules, validate, controller.addSavedItem);
router.delete('/saved/:id/items/:itemId', mongoId(), mongoId('itemId'), validate, controller.removeSavedItem);
router.put('/saved/:id/reorder', mongoId(), savedResearchReorderRules, validate, controller.reorderSavedItems);

router.get('/annotations', annotationQueryRules, validate, controller.getAnnotations);
router.put('/annotations', annotationUpsertRules, validate, controller.upsertAnnotations);

router.get('/statutes', controller.listStatutes);
router.post('/statutes', statuteCreateRules, validate, controller.createStatute);
router.get('/statutes/:id', mongoId(), validate, controller.getStatute);
router.put('/statutes/:id', mongoId(), statuteUpdateRules, validate, controller.updateStatute);

router.get('/metadata', researchCaseIdRules, validate, controller.getMetadata);
router.get('/cited-by', researchCaseIdRules, validate, controller.getCitedBy);
router.get('/cites', researchCaseIdRules, validate, controller.getCites);

module.exports = router;

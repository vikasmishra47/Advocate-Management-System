const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId, clientRules, portalUserRules } = require('../utils/validators');
const { roleCheck } = require('../middleware/roleCheck');
const controller = require('../controllers/clientController');

const router = express.Router();

router.get('/', controller.getAll);
router.get('/:id', mongoId(), validate, controller.getById);
router.post('/', clientRules, validate, controller.create);
router.post('/:id/portal-access', mongoId(), portalUserRules, validate, controller.createPortalUser);
router.put('/:id', mongoId(), clientRules, validate, controller.update);
router.delete('/:id', mongoId(), validate, roleCheck('admin'), controller.remove);

module.exports = router;

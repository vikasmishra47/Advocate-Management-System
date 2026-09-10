const express = require('express');
const { validate } = require('../middleware/validate');
const { body } = require('express-validator');
const { esignCreateRules } = require('../utils/validators');
const controller = require('../controllers/esignController');

const router = express.Router();
router.get('/', controller.getAll);
router.post('/', esignCreateRules, validate, controller.create);

const publicRouter = express.Router();
publicRouter.get('/:token', controller.getPublic);
publicRouter.post(
  '/:token/sign',
  body('signature').notEmpty().withMessage('Signature is required'),
  validate,
  controller.signPublic
);

module.exports = { router, publicRouter };

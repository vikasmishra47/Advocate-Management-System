const express = require('express');
const { validate } = require('../middleware/validate');
const { mongoId } = require('../utils/validators');
const { body } = require('express-validator');
const { upload } = require('../services/documentUploadService');
const controller = require('../controllers/documentController');

const router = express.Router();

router.get('/', controller.getAll);
router.get('/:id', mongoId(), validate, controller.getById);
router.post('/', upload.single('file'), controller.create);
router.put(
  '/:id',
  mongoId(),
  body('fileName').optional().trim().notEmpty(),
  validate,
  controller.update
);
router.delete('/:id', mongoId(), validate, controller.remove);

module.exports = router;

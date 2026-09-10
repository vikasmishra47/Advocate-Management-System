const express = require('express');
const { validate } = require('../middleware/validate');
const { updateMeRules, changePasswordRules } = require('../utils/validators');
const controller = require('../controllers/userController');

const router = express.Router();

router.get('/me', controller.getMe);
router.put('/me', updateMeRules, validate, controller.updateMe);
router.post('/me/change-password', changePasswordRules, validate, controller.changePassword);
router.get('/', controller.getAll);

module.exports = router;

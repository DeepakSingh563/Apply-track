const express = require('express');
const applicationController = require('../controllers/application.controller');
const { protect } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  createApplicationSchema,
  updateApplicationSchema,
  updateStatusSchema,
  listApplicationsQuerySchema,
  checkDuplicateQuerySchema,
} = require('../validators/application.validator');

const router = express.Router();

router.use(protect);

router.get(
  '/check-duplicate',
  validate(checkDuplicateQuerySchema, 'query'),
  applicationController.checkDuplicate
);
router.post('/', validate(createApplicationSchema), applicationController.create);
router.get('/', validate(listApplicationsQuerySchema, 'query'), applicationController.list);
router.get('/:id', applicationController.getById);
router.patch('/:id', validate(updateApplicationSchema), applicationController.update);
router.patch('/:id/status', validate(updateStatusSchema), applicationController.updateStatus);
router.delete('/:id', applicationController.remove);

module.exports = router;

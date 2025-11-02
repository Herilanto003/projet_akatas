const express = require('express');
const { body, query } = require('express-validator');
const {
  createMessageController,
  getThreadController,
  getMessageByIdController,
  updateMessageController,
  deleteMessageController,
  markDeliveredController,
  markReadController
} = require('../controllers/message.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

/** CREATE */
router.post(
  '/',
  authenticate,
  [
    body('contenu').notEmpty().withMessage('contenu is required'),
    body('destType').isIn(['PATIENT', 'PRACTICIEN', 'ADMIN']).withMessage('destType invalid'),
    body('patientId').optional().isInt(),
    body('practicienId').optional().isInt(),
    body('adminId').optional().isInt(),
    body('clientMessageId').optional().isString()
  ],
  createMessageController
);

/** THREAD LIST */
router.get(
  '/thread',
  authenticate,
  [
    query('destType').isIn(['PATIENT', 'PRACTICIEN', 'ADMIN']).withMessage('destType invalid'),
    query('patientId').optional().isInt(),
    query('practicienId').optional().isInt(),
    query('adminId').optional().isInt(),
    query('cursor').optional().isInt(),
    query('take').optional().isInt({ min: 1, max: 100 })
  ],
  getThreadController
);

/** READ / DELIVERED */
router.patch('/:id/delivered', authenticate, markDeliveredController);
router.patch('/:id/read', authenticate, markReadController);

/** CRUD de base */
router.get('/:id', authenticate, getMessageByIdController);
router.put('/:id', authenticate, [body('contenu').optional().notEmpty()], updateMessageController);
router.delete('/:id', authenticate, deleteMessageController);

module.exports = router;

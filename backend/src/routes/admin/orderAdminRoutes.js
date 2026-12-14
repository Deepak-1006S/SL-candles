import { Router } from 'express';
import {
  adminListOrders,
  adminGetOrder,
  updateOrderStatus,
  listOrderStatuses,
} from '../../controllers/orderController.js';
import { requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { updateOrderStatusSchema, orderQuerySchema } from '../../validators/orderValidators.js';

const router = Router();

router.use(requireAdmin);

router.get('/', validate(orderQuerySchema, 'query'), adminListOrders);
router.get('/statuses', listOrderStatuses);
router.get('/:id', adminGetOrder);
router.patch('/:id/status', validate(updateOrderStatusSchema), updateOrderStatus);

export default router;

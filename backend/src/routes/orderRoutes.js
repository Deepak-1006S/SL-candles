import { Router } from 'express';
import { createOrder, trackOrder } from '../controllers/orderController.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema, trackOrderSchema } from '../validators/orderValidators.js';
import { orderLimiter, trackingLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.post('/', orderLimiter, validate(createOrderSchema), createOrder);
router.post('/track', trackingLimiter, validate(trackOrderSchema), trackOrder);

export default router;

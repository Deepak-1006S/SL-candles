import { Router } from 'express';
import {
  listProducts,
  getProductBySlug,
  listCategories,
} from '../controllers/productController.js';
import { validate } from '../middleware/validate.js';
import { productQuerySchema } from '../validators/productValidators.js';

const router = Router();

router.get('/', validate(productQuerySchema, 'query'), listProducts);
router.get('/categories', listCategories);
router.get('/:slug', getProductBySlug);

export default router;

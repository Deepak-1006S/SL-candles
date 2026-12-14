import { Router } from 'express';
import {
  adminListProducts,
  adminGetProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImages,
  deleteProductImage,
  adjustStock,
  getStockHistory,
  getLowStockProducts,
} from '../../controllers/productController.js';
import { requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  createProductSchema,
  updateProductSchema,
  stockAdjustmentSchema,
  productQuerySchema,
} from '../../validators/productValidators.js';
import { uploadProductImages as uploadImagesMiddleware } from '../../middleware/upload.js';

const router = Router();

router.use(requireAdmin);

router.get('/', validate(productQuerySchema, 'query'), adminListProducts);
router.get('/low-stock', getLowStockProducts);
router.get('/:id', adminGetProduct);
router.post('/', validate(createProductSchema), createProduct);
router.patch('/:id', validate(updateProductSchema), updateProduct);
router.delete('/:id', deleteProduct);

router.post('/:id/images', uploadImagesMiddleware, uploadProductImages);
router.delete('/:id/images/:imageId', deleteProductImage);

router.post('/:id/stock', validate(stockAdjustmentSchema), adjustStock);
router.get('/:id/stock-history', getStockHistory);

export default router;

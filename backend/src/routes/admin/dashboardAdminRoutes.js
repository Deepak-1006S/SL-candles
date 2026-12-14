import { Router } from 'express';
import { getOverview } from '../../controllers/adminDashboardController.js';
import { requireAdmin } from '../../middleware/auth.js';

const router = Router();

router.use(requireAdmin);
router.get('/overview', getOverview);

export default router;

import { Router } from 'express';
import { getAdminSettings, updateSettings } from '../../controllers/settingsController.js';
import { requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { updateSettingsSchema } from '../../validators/settingsValidators.js';

const router = Router();

router.use(requireAdmin);

router.get('/', getAdminSettings);
router.patch('/', validate(updateSettingsSchema), updateSettings);

export default router;

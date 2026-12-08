import { Router } from 'express';
import { getFullHealth, getMetrics, getConfig } from '../controllers/monitoringController';

const router = Router();

/**
 * @route   GET /api/health/full
 * @desc    Get comprehensive health status of all components
 * @access  Public
 */
router.get('/full', getFullHealth);

/**
 * @route   GET /api/health/metrics
 * @desc    Get memory and CPU metrics of the API process
 * @access  Public (in production, consider authentication)
 */
router.get('/metrics', getMetrics);

/**
 * @route   GET /api/health/config
 * @desc    Get non-sensitive configuration settings
 * @access  Public
 */
router.get('/config', getConfig);

export default router;

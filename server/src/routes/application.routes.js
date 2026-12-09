import { Router } from 'express';
import {
  createApplication,
  deleteApplication,
  getApplication,
  getStats,
  listApplications,
  updateApplication,
} from '../controllers/application.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  applicationIdSchema,
  createApplicationSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from '../validators/application.schemas.js';

export const applicationRouter = Router();

// Every route below needs a logged-in user.
applicationRouter.use(requireAuth);

applicationRouter.get('/', validate({ query: listApplicationsQuerySchema }), listApplications);
applicationRouter.post('/', validate({ body: createApplicationSchema }), createApplication);
// Declared before '/:id' so "stats" isn't treated as an id.
applicationRouter.get('/stats', getStats);
applicationRouter.get('/:id', validate({ params: applicationIdSchema }), getApplication);
applicationRouter.patch(
  '/:id',
  validate({ params: applicationIdSchema, body: updateApplicationSchema }),
  updateApplication,
);
applicationRouter.delete('/:id', validate({ params: applicationIdSchema }), deleteApplication);

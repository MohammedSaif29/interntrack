import { Application, CLOSED_STATUSES, STATUSES } from '../models/Application.js';
import { AppError } from '../utils/AppError.js';

const SORT_ORDERS = {
  updated: { updatedAt: -1 },
  deadline: { deadline: 1, updatedAt: -1 },
  company: { company: 1, updatedAt: -1 },
};
const DAY_MS = 24 * 60 * 60 * 1000;
const UPCOMING_WINDOW_DAYS = 14;
const DASHBOARD_LIST_LIMIT = 5;

/**
 * Loads one application owned by the logged-in user, or throws 404.
 * Someone else's application also gets 404 (not 403), so IDs can't be probed.
 */
async function findOwnApplication(req) {
  const application = await Application.findOne({ _id: req.valid.params.id, user: req.user._id });
  if (!application) throw new AppError(404, 'Application not found.');
  return application;
}

/**
 * Copies validated changes onto a document. Fields the client didn't send are left alone;
 * a field sent as null is removed from the document.
 */
function applyChanges(application, changes) {
  for (const [field, value] of Object.entries(changes)) {
    if (value === undefined) continue;
    application.set(field, value === null ? undefined : value);
  }
}

/** GET /api/applications?status=&sort=&search= */
export async function listApplications(req, res) {
  const { status, sort, search } = req.valid.query;

  const filter = { user: req.user._id };
  if (status) filter.status = status;
  if (search) {
    // Escape regex metacharacters so input like "C++" or "(Go" matches literally
    // instead of throwing or behaving as a pattern.
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { company: { $regex: escaped, $options: 'i' } },
      { role: { $regex: escaped, $options: 'i' } },
    ];
  }

  const applications = await Application.find(filter)
    .select('-statusHistory -notes') // the list view doesn't need them
    .sort(SORT_ORDERS[sort])
    .collation({ locale: 'en', strength: 2 }); // case-insensitive sorting by company

  if (sort === 'deadline') {
    // MongoDB puts documents without a deadline first. Move them to the end;
    // Array#sort is stable, so the dated ones keep their order.
    applications.sort((a, b) => Number(!a.deadline) - Number(!b.deadline));
  }

  res.json({ applications });
}

/** POST /api/applications */
export async function createApplication(req, res) {
  const application = new Application({ user: req.user._id });
  applyChanges(application, req.valid.body);
  application.statusHistory.push({ status: application.status });
  await application.save();

  res.status(201).json({ application });
}

/** GET /api/applications/:id */
export async function getApplication(req, res) {
  const application = await findOwnApplication(req);
  res.json({ application });
}

/** PATCH /api/applications/:id */
export async function updateApplication(req, res) {
  const application = await findOwnApplication(req);
  const previousStatus = application.status;

  applyChanges(application, req.valid.body);
  if (application.status !== previousStatus) {
    application.statusHistory.push({ status: application.status });
  }
  await application.save();

  res.json({ application });
}

/** DELETE /api/applications/:id */
export async function deleteApplication(req, res) {
  const application = await findOwnApplication(req);
  await application.deleteOne();
  res.status(204).end();
}

/** GET /api/applications/stats: the numbers and lists on the dashboard. */
export async function getStats(req, res) {
  const userId = req.user._id;
  // Deadlines are calendar dates stored as midnight UTC, so "today" is measured in UTC too.
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const windowEnd = new Date(today.getTime() + UPCOMING_WINDOW_DAYS * DAY_MS);

  const [countsByStatus, upcoming, recent] = await Promise.all([
    Application.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.find({
      user: userId,
      status: { $nin: CLOSED_STATUSES },
      deadline: { $gte: today, $lte: windowEnd },
    })
      .select('company role status nextStep deadline')
      .sort({ deadline: 1 })
      .limit(DASHBOARD_LIST_LIMIT),
    Application.find({ user: userId })
      .select('company role status updatedAt')
      .sort({ updatedAt: -1 })
      .limit(DASHBOARD_LIST_LIMIT),
  ]);

  // Start every status at 0 so the client always gets all six keys.
  const byStatus = Object.fromEntries(STATUSES.map((status) => [status, 0]));
  for (const { _id: status, count } of countsByStatus) byStatus[status] = count;
  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);

  res.json({ stats: { total, byStatus, upcoming, recent } });
}

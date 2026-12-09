import mongoose from 'mongoose';
import { toPublicJSON } from './toPublicJSON.js';

/** The pipeline an application moves through, in order. */
export const STATUSES = ['wishlist', 'applied', 'oa', 'interview', 'offer', 'rejected'];
export const DEFAULT_STATUS = 'applied';
/**
 * Applications that are over: their deadlines no longer need attention.
 * An offer is not here on purpose, because it usually comes with a date to reply by.
 */
export const CLOSED_STATUSES = ['rejected'];
export const WORK_MODES = ['onsite', 'hybrid', 'remote'];

const statusChangeSchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: String, required: [true, 'Company is required'], trim: true, maxlength: 100 },
    role: { type: String, required: [true, 'Role is required'], trim: true, maxlength: 100 },
    status: { type: String, enum: STATUSES, default: DEFAULT_STATUS },
    location: { type: String, trim: true, maxlength: 100 },
    workMode: { type: String, enum: WORK_MODES },
    stipend: { type: Number, min: 0 }, // per month, in rupees
    jobUrl: { type: String, trim: true, maxlength: 500 },
    appliedOn: { type: Date },
    nextStep: { type: String, trim: true, maxlength: 100 }, // e.g. "Online assessment closes"
    deadline: { type: Date }, // the date of the next step
    notes: { type: String, maxlength: 2000 },
    // Appended to whenever the status changes, to show a timeline on the detail page.
    statusHistory: { type: [statusChangeSchema], default: [] },
  },
  { timestamps: true, toJSON: { transform: toPublicJSON } },
);

// Every query is scoped to one user, so both indexes start with `user`.
// They also cover plain lookups by user, so `user` needs no index of its own.
applicationSchema.index({ user: 1, status: 1 });
applicationSchema.index({ user: 1, deadline: 1 });

export const Application = mongoose.model('Application', applicationSchema);

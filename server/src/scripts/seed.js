/**
 * Creates a demo account with sample applications, so the app has data to look at.
 * Run with `npm run seed`. It only touches the demo account: its old applications are
 * replaced and no other user's data is read or changed.
 */
import bcrypt from 'bcryptjs';
import { connectDatabase } from '../config/db.js';
import { Application } from '../models/Application.js';
import { User } from '../models/User.js';

const DEMO_USER = {
  name: 'Demo Student',
  email: 'demo@interntrack.test',
  password: 'demo-password-2026',
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Midnight UTC, `days` from today: how the API stores calendar dates. */
function daysFromToday(days) {
  const date = new Date(Date.now() + days * DAY_MS);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

// Company names are made up. `path` is every status the application has been through.
const SAMPLES = [
  {
    company: 'Northwind Labs',
    role: 'Backend Developer Intern',
    location: 'Bengaluru',
    workMode: 'hybrid',
    stipend: 30000,
    appliedOn: -12,
    path: ['applied', 'oa', 'interview'],
    nextStep: 'Technical interview, round 2',
    deadline: 2,
    notes: 'Round 1 went well: REST API design and a MongoDB indexing question.',
  },
  {
    company: 'Kestrel Pay',
    role: 'Full Stack Intern',
    location: 'Remote',
    workMode: 'remote',
    stipend: 25000,
    appliedOn: -6,
    path: ['applied', 'oa'],
    nextStep: 'Online assessment closes',
    deadline: 4,
  },
  {
    company: 'Brightline Health',
    role: 'Software Engineering Intern',
    location: 'Hyderabad',
    workMode: 'onsite',
    stipend: 40000,
    appliedOn: -20,
    path: ['applied', 'oa', 'interview', 'offer'],
    nextStep: 'Accept or decline the offer',
    deadline: 9,
    notes: 'Offer letter received. Joining date to be confirmed.',
  },
  {
    company: 'Orbit Logistics',
    role: 'Node.js Intern',
    location: 'Pune',
    workMode: 'onsite',
    stipend: 20000,
    appliedOn: -3,
    path: ['applied'],
  },
  {
    company: 'Cobalt Analytics',
    role: 'Data Engineering Intern',
    location: 'Remote',
    workMode: 'remote',
    appliedOn: -25,
    path: ['applied', 'oa', 'rejected'],
    notes: 'Rejected after the OA. Practise SQL window functions.',
  },
  {
    company: 'Lumen Studio',
    role: 'Frontend Intern (React)',
    location: 'Mumbai',
    workMode: 'hybrid',
    stipend: 22000,
    path: ['wishlist'],
    nextStep: 'Applications close',
    deadline: 6,
  },
  {
    company: 'Tandem Cloud',
    role: 'DevOps Intern',
    location: 'Bengaluru',
    workMode: 'onsite',
    stipend: 35000,
    appliedOn: -9,
    path: ['applied', 'interview'],
    nextStep: 'HR call',
    deadline: 1,
  },
  {
    company: 'Fernway Travel',
    role: 'MERN Stack Intern',
    location: 'Chennai',
    workMode: 'onsite',
    stipend: 15000,
    appliedOn: -15,
    path: ['applied', 'rejected'],
  },
  {
    company: 'Quill Learning',
    role: 'Software Developer Intern',
    location: 'Remote',
    workMode: 'remote',
    path: ['wishlist'],
  },
  {
    company: 'Harbor Fintech',
    role: 'Backend Intern (Go)',
    location: 'Gurugram',
    workMode: 'hybrid',
    stipend: 45000,
    appliedOn: -1,
    path: ['applied'],
    nextStep: 'Expected reply',
    deadline: 12,
  },
];

function toDocument(sample, userId) {
  const { path, appliedOn, deadline, ...fields } = sample;
  // Spread the status changes evenly between the applied date and today.
  const start = appliedOn ?? -2;
  const statusHistory = path.map((status, index) => ({
    status,
    changedAt: daysFromToday(Math.round(start - (start * index) / path.length)),
  }));

  return {
    ...fields,
    user: userId,
    status: path.at(-1),
    statusHistory,
    ...(appliedOn !== undefined && { appliedOn: daysFromToday(appliedOn) }),
    ...(deadline !== undefined && { deadline: daysFromToday(deadline) }),
  };
}

async function seed() {
  const closeDatabase = await connectDatabase();
  try {
    const passwordHash = await bcrypt.hash(DEMO_USER.password, 12);
    const user = await User.findOneAndUpdate(
      { email: DEMO_USER.email },
      { name: DEMO_USER.name, email: DEMO_USER.email, passwordHash },
      { upsert: true, returnDocument: 'after', runValidators: true },
    );

    await Application.deleteMany({ user: user._id });
    await Application.insertMany(SAMPLES.map((sample) => toDocument(sample, user._id)));

    console.log(`Seeded ${SAMPLES.length} applications for the demo account.`);
    console.log(`Log in with ${DEMO_USER.email} / ${DEMO_USER.password}`);
  } finally {
    await closeDatabase();
  }
}

seed().catch((error) => {
  console.error('Seeding failed:', error);
  process.exit(1);
});

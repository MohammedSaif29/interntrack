import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { Application } from '../src/models/Application.js';
import { app, createApplication, daysFromToday, loggedInAgent } from './helpers.js';

const MISSING_ID = '64b7f0c2a1b2c3d4e5f60718';

describe('authentication', () => {
  it('every applications route needs a session', async () => {
    const responses = await Promise.all([
      request(app).get('/api/applications'),
      request(app).post('/api/applications').send({ company: 'A', role: 'B' }),
      request(app).get('/api/applications/stats'),
      request(app).get(`/api/applications/${MISSING_ID}`),
      request(app).patch(`/api/applications/${MISSING_ID}`).send({ company: 'A' }),
      request(app).delete(`/api/applications/${MISSING_ID}`),
    ]);
    for (const res of responses) expect(res.status).toBe(401);
  });
});

describe('POST /api/applications', () => {
  it('creates an application with defaults and a first status-history entry', async () => {
    const agent = await loggedInAgent();
    const res = await agent.post('/api/applications').send({
      company: '  Northwind Labs ',
      role: 'Backend Intern',
      stipend: '25000',
      deadline: daysFromToday(5),
      jobUrl: 'https://careers.example.com/jobs/42',
    });

    expect(res.status).toBe(201);
    const { application } = res.body;
    expect(application).toMatchObject({
      company: 'Northwind Labs',
      role: 'Backend Intern',
      status: 'applied',
      stipend: 25000,
      jobUrl: 'https://careers.example.com/jobs/42',
    });
    expect(application.deadline.slice(0, 10)).toBe(daysFromToday(5));
    expect(application.statusHistory).toHaveLength(1);
    expect(application.statusHistory[0].status).toBe('applied');

    expect(await Application.countDocuments()).toBe(1);
  });

  it('treats blank optional fields as not set', async () => {
    const agent = await loggedInAgent();
    const res = await agent.post('/api/applications').send({
      company: 'Kestrel Pay',
      role: 'SDE Intern',
      location: '  ',
      deadline: '',
      jobUrl: '',
    });

    expect(res.status).toBe(201);
    expect(res.body.application).not.toHaveProperty('location');
    expect(res.body.application).not.toHaveProperty('deadline');
    expect(res.body.application).not.toHaveProperty('jobUrl');
  });

  it('rejects invalid fields with a message for each one', async () => {
    const agent = await loggedInAgent();
    const res = await agent.post('/api/applications').send({
      company: '',
      status: 'hired',
      stipend: -10,
      jobUrl: 'javascript:alert(1)',
      deadline: 'next tuesday',
      workMode: 'moon',
    });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields).sort()).toEqual(
      ['company', 'deadline', 'jobUrl', 'role', 'status', 'stipend', 'workMode'].sort(),
    );
    expect(await Application.countDocuments()).toBe(0);
  });

  it('ignores an attempt to set the owner from the request body', async () => {
    const agent = await loggedInAgent();
    const me = (await agent.get('/api/auth/me')).body.user;

    const created = await createApplication(agent, { user: MISSING_ID });
    expect(created.user).toBe(me.id);
  });
});

describe('GET /api/applications', () => {
  it("lists only the logged-in user's applications", async () => {
    const alice = await loggedInAgent();
    const bob = await loggedInAgent();
    await createApplication(alice, { company: 'Alice Co' });
    await createApplication(bob, { company: 'Bob Co' });

    const res = await alice.get('/api/applications');
    expect(res.status).toBe(200);
    expect(res.body.applications.map((a) => a.company)).toEqual(['Alice Co']);
  });

  it('filters by status', async () => {
    const agent = await loggedInAgent();
    await createApplication(agent, { company: 'A', status: 'interview' });
    await createApplication(agent, { company: 'B', status: 'applied' });

    const res = await agent.get('/api/applications?status=interview');
    expect(res.body.applications.map((a) => a.company)).toEqual(['A']);
  });

  it('searches by company', async () => {
    const agent = await loggedInAgent();
    await createApplication(agent, { company: 'Northwind Labs' });
    await createApplication(agent, { company: 'Other Co' });

    const res = await agent.get('/api/applications?search=north');
    expect(res.status).toBe(200);
    expect(res.body.applications.map((a) => a.company)).toEqual(['Northwind Labs']);
  });

  it('searches by role, ignoring case', async () => {
    const agent = await loggedInAgent();
    await createApplication(agent, { company: 'A', role: 'Backend Intern' });
    await createApplication(agent, { company: 'B', role: 'Product Designer' });

    const res = await agent.get('/api/applications?search=backend');
    expect(res.body.applications.map((a) => a.company)).toEqual(['A']);
  });

  it('searches by company or role together with the status filter', async () => {
    const agent = await loggedInAgent();
    await createApplication(agent, { company: 'Northwind Labs', status: 'interview' });
    await createApplication(agent, { company: 'Northwind Two', status: 'applied' });

    const res = await agent.get('/api/applications?status=interview&search=north');
    expect(res.body.applications.map((a) => a.company)).toEqual(['Northwind Labs']);
  });

  it('returns an empty list when nothing matches', async () => {
    const agent = await loggedInAgent();
    await createApplication(agent, { company: 'Northwind Labs' });

    const res = await agent.get('/api/applications?search=zzz');
    expect(res.status).toBe(200);
    expect(res.body.applications).toEqual([]);
  });

  it('treats regex special characters literally', async () => {
    const agent = await loggedInAgent();
    await createApplication(agent, { company: 'C++ Works' });
    await createApplication(agent, { company: 'Plain Co' });

    const literal = await agent.get('/api/applications?search=C%2B%2B');
    expect(literal.status).toBe(200);
    expect(literal.body.applications.map((a) => a.company)).toEqual(['C++ Works']);

    // A lone "[" is an invalid regex if unescaped; it should just match nothing.
    const metaOnly = await agent.get('/api/applications?search=%5B');
    expect(metaOnly.status).toBe(200);
    expect(metaOnly.body.applications).toEqual([]);
  });

  it("can't find another user's applications by search", async () => {
    const alice = await loggedInAgent();
    const bob = await loggedInAgent();
    await createApplication(bob, { company: 'Shared Name' });

    const res = await alice.get('/api/applications?search=Shared');
    expect(res.status).toBe(200);
    expect(res.body.applications).toEqual([]);
  });

  it('sorts by company, ignoring case', async () => {
    const agent = await loggedInAgent();
    for (const company of ['zeta', 'Alpha', 'beta']) await createApplication(agent, { company });

    const res = await agent.get('/api/applications?sort=company');
    expect(res.body.applications.map((a) => a.company)).toEqual(['Alpha', 'beta', 'zeta']);
  });

  it('sorts by deadline, soonest first, with undated ones last', async () => {
    const agent = await loggedInAgent();
    await createApplication(agent, { company: 'No deadline' });
    await createApplication(agent, { company: 'Later', deadline: daysFromToday(10) });
    await createApplication(agent, { company: 'Sooner', deadline: daysFromToday(2) });

    const res = await agent.get('/api/applications?sort=deadline');
    expect(res.body.applications.map((a) => a.company)).toEqual(['Sooner', 'Later', 'No deadline']);
  });

  it('leaves notes and status history out of the list', async () => {
    const agent = await loggedInAgent();
    await createApplication(agent, { notes: 'Long notes' });

    const [item] = (await agent.get('/api/applications')).body.applications;
    expect(item).not.toHaveProperty('notes');
    expect(item).not.toHaveProperty('statusHistory');
  });

  it('rejects an unknown status or sort (400)', async () => {
    const agent = await loggedInAgent();
    expect((await agent.get('/api/applications?status=hired')).status).toBe(400);
    expect((await agent.get('/api/applications?sort=salary')).status).toBe(400);
  });
});

describe('GET /api/applications/:id', () => {
  it('returns the full application', async () => {
    const agent = await loggedInAgent();
    const created = await createApplication(agent, { notes: 'Referred by a senior' });

    const res = await agent.get(`/api/applications/${created.id}`);
    expect(res.status).toBe(200);
    expect(res.body.application.notes).toBe('Referred by a senior');
  });

  it("answers 404 for someone else's application, so ids can't be probed", async () => {
    const owner = await loggedInAgent();
    const stranger = await loggedInAgent();
    const created = await createApplication(owner);

    const res = await stranger.get(`/api/applications/${created.id}`);
    expect(res.status).toBe(404);
  });

  it('answers 400 for a malformed id and 404 for a missing one', async () => {
    const agent = await loggedInAgent();
    expect((await agent.get('/api/applications/not-an-id')).status).toBe(400);
    expect((await agent.get(`/api/applications/${MISSING_ID}`)).status).toBe(404);
  });
});

describe('PATCH /api/applications/:id', () => {
  it('updates only the fields sent', async () => {
    const agent = await loggedInAgent();
    const created = await createApplication(agent, { location: 'Bengaluru' });

    const res = await agent
      .patch(`/api/applications/${created.id}`)
      .send({ role: 'Frontend Intern' });
    expect(res.status).toBe(200);
    expect(res.body.application).toMatchObject({
      role: 'Frontend Intern',
      company: created.company,
      location: 'Bengaluru',
    });
  });

  it('records each status change in the history, but not repeats', async () => {
    const agent = await loggedInAgent();
    const { id } = await createApplication(agent);

    await agent.patch(`/api/applications/${id}`).send({ status: 'oa' });
    await agent.patch(`/api/applications/${id}`).send({ status: 'interview' });
    const res = await agent
      .patch(`/api/applications/${id}`)
      .send({ status: 'interview', notes: 'R1 done' });

    expect(res.body.application.statusHistory.map((h) => h.status)).toEqual([
      'applied',
      'oa',
      'interview',
    ]);
  });

  it('clears a field sent as null or empty', async () => {
    const agent = await loggedInAgent();
    const { id } = await createApplication(agent, { deadline: daysFromToday(3), location: 'Pune' });

    const res = await agent.patch(`/api/applications/${id}`).send({ deadline: null, location: '' });
    expect(res.status).toBe(200);
    expect(res.body.application).not.toHaveProperty('deadline');
    expect(res.body.application).not.toHaveProperty('location');
  });

  it('refuses an empty update and an empty company', async () => {
    const agent = await loggedInAgent();
    const { id } = await createApplication(agent);

    const empty = await agent.patch(`/api/applications/${id}`).send({});
    expect(empty.status).toBe(400);
    expect(empty.body.error.message).toBe('Send at least one field to update.');

    const blankCompany = await agent.patch(`/api/applications/${id}`).send({ company: ' ' });
    expect(blankCompany.status).toBe(400);
    expect(blankCompany.body.error.fields.company).toBe('Company is required');
  });

  it("can't change someone else's application", async () => {
    const owner = await loggedInAgent();
    const stranger = await loggedInAgent();
    const { id } = await createApplication(owner, { company: 'Original' });

    const res = await stranger.patch(`/api/applications/${id}`).send({ company: 'Hacked' });
    expect(res.status).toBe(404);
    expect((await Application.findById(id)).company).toBe('Original');
  });
});

describe('DELETE /api/applications/:id', () => {
  it('deletes the application', async () => {
    const agent = await loggedInAgent();
    const { id } = await createApplication(agent);

    expect((await agent.delete(`/api/applications/${id}`)).status).toBe(204);
    expect((await agent.get(`/api/applications/${id}`)).status).toBe(404);
  });

  it("can't delete someone else's application", async () => {
    const owner = await loggedInAgent();
    const stranger = await loggedInAgent();
    const { id } = await createApplication(owner);

    expect((await stranger.delete(`/api/applications/${id}`)).status).toBe(404);
    expect(await Application.exists({ _id: id })).toBeTruthy();
  });
});

describe('GET /api/applications/stats', () => {
  it('returns zero counts for every status when there are no applications', async () => {
    const agent = await loggedInAgent();
    const res = await agent.get('/api/applications/stats');

    expect(res.status).toBe(200);
    expect(res.body.stats).toEqual({
      total: 0,
      byStatus: { wishlist: 0, applied: 0, oa: 0, interview: 0, offer: 0, rejected: 0 },
      upcoming: [],
      recent: [],
    });
  });

  it('counts by status and lists open deadlines in the next 14 days, soonest first', async () => {
    const agent = await loggedInAgent();
    const other = await loggedInAgent();
    await createApplication(other, { company: 'Not mine', deadline: daysFromToday(1) });

    await createApplication(agent, {
      company: 'In 6 days',
      status: 'oa',
      deadline: daysFromToday(6),
    });
    await createApplication(agent, {
      company: 'Today',
      status: 'interview',
      deadline: daysFromToday(0),
    });
    await createApplication(agent, { company: 'Too far', deadline: daysFromToday(30) });
    await createApplication(agent, { company: 'Past', deadline: daysFromToday(-2) });
    await createApplication(agent, {
      company: 'Closed',
      status: 'rejected',
      deadline: daysFromToday(3),
    });
    await createApplication(agent, {
      company: 'Offer reply',
      status: 'offer',
      deadline: daysFromToday(4),
    });

    const { stats } = (await agent.get('/api/applications/stats')).body;

    expect(stats.total).toBe(6);
    expect(stats.byStatus).toEqual({
      wishlist: 0,
      applied: 2,
      oa: 1,
      interview: 1,
      offer: 1,
      rejected: 1,
    });
    // Rejected ones drop out; an offer stays because it has a reply-by date.
    expect(stats.upcoming.map((a) => a.company)).toEqual(['Today', 'Offer reply', 'In 6 days']);
    expect(stats.recent).toHaveLength(5);
    expect(stats.recent.map((a) => a.company)).not.toContain('Not mine');
  });
});

import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();

const DAY_MS = 24 * 60 * 60 * 1000;

/** A supertest agent keeps cookies between requests, like a browser does. */
export function newAgent() {
  return request.agent(app);
}

let userCount = 0;

/** Registers a fresh user on the agent (which is then logged in) and returns what was sent. */
export async function registerUser(agent, overrides = {}) {
  userCount += 1;
  const credentials = {
    name: 'Test Student',
    email: `student${userCount}@example.com`,
    password: 'correct-horse-battery',
    ...overrides,
  };
  const res = await agent.post('/api/auth/register').send(credentials);
  return { res, credentials };
}

/** An agent with a logged-in user, ready to call protected routes. */
export async function loggedInAgent() {
  const agent = newAgent();
  const { res } = await registerUser(agent);
  if (res.status !== 201) throw new Error(`Registration failed: ${JSON.stringify(res.body)}`);
  return agent;
}

/** A calendar date `days` from today (UTC), as YYYY-MM-DD, the format a date input sends. */
export function daysFromToday(days) {
  return new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10);
}

export async function createApplication(agent, fields = {}) {
  const res = await agent
    .post('/api/applications')
    .send({ company: 'Northwind Labs', role: 'Backend Intern', ...fields });
  if (res.status !== 201) throw new Error(`Create failed: ${JSON.stringify(res.body)}`);
  return res.body.application;
}

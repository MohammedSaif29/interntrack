import { describe, expect, it } from 'vitest';
import { User } from '../src/models/User.js';
import { SESSION_COOKIE } from '../src/utils/session.js';
import { app, newAgent, registerUser } from './helpers.js';
import request from 'supertest';

function sessionCookie(res) {
  return (res.headers['set-cookie'] ?? []).find((c) => c.startsWith(`${SESSION_COOKIE}=`));
}

describe('POST /api/auth/register', () => {
  it('creates the account, logs the user in and never returns the password hash', async () => {
    const { res, credentials } = await registerUser(newAgent());

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: credentials.name, email: credentials.email });
    expect(res.body.user.id).toEqual(expect.any(String));
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.user).not.toHaveProperty('_id');

    const cookie = sessionCookie(res);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
  });

  it('stores a bcrypt hash, not the password itself', async () => {
    const { credentials } = await registerUser(newAgent());
    const stored = await User.findOne({ email: credentials.email }).select('+passwordHash');

    expect(stored.passwordHash).not.toBe(credentials.password);
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it('trims and lowercases the email', async () => {
    const { res } = await registerUser(newAgent(), { email: '  Saif.M@Example.COM ' });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('saif.m@example.com');
  });

  it('refuses a second account with the same email (409)', async () => {
    await registerUser(newAgent(), { email: 'taken@example.com' });
    const { res } = await registerUser(newAgent(), { email: 'TAKEN@example.com' });

    expect(res.status).toBe(409);
    expect(res.body.error.fields.email).toMatch(/already exists/);
  });

  it('returns a message for every invalid field (400)', async () => {
    const res = await newAgent()
      .post('/api/auth/register')
      .send({ name: '   ', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields).sort()).toEqual(['email', 'name', 'password']);
    expect(res.body.error.fields.password).toBe('Password must be at least 8 characters');
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with the right password', async () => {
    const { credentials } = await registerUser(newAgent());
    const res = await newAgent()
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(credentials.email);
    expect(sessionCookie(res)).toBeDefined();
  });

  it('gives the same 401 for a wrong password and an unknown email', async () => {
    const { credentials } = await registerUser(newAgent());

    const wrongPassword = await newAgent()
      .post('/api/auth/login')
      .send({ email: credentials.email, password: 'not-the-password' });
    const unknownEmail = await newAgent()
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever-123' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.message).toBe(unknownEmail.body.error.message);
    expect(sessionCookie(wrongPassword)).toBeUndefined();
  });
});

describe('session', () => {
  it('GET /api/auth/me returns the logged-in user', async () => {
    const agent = newAgent();
    const { credentials } = await registerUser(agent);

    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(credentials.email);
  });

  it('GET /api/auth/me is 401 without a session', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Please log in to continue.');
  });

  it('rejects a tampered token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${SESSION_COOKIE}=not.a.real-token`);
    expect(res.status).toBe(401);
  });

  it('logout ends the session', async () => {
    const agent = newAgent();
    await registerUser(agent);

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(204);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(401);
  });

  it('a deleted account loses access straight away', async () => {
    const agent = newAgent();
    const { credentials } = await registerUser(agent);
    await User.deleteOne({ email: credentials.email });

    const res = await agent.get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});

describe('error responses', () => {
  it('answers malformed JSON with 400 and the standard error shape', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: { message: 'The request body is not valid JSON.' } });
  });

  it('answers unknown API routes with a JSON 404', async () => {
    const res = await request(app).get('/api/nothing-here');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/No API route/);
  });

  it('reports health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
  });
});

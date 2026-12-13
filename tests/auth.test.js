const request = require('supertest');
const {
  app, connect, disconnect, clearDb,
  createUser, tokenFor
} = require('./helpers');

beforeAll(connect);
afterAll(disconnect);
beforeEach(clearDb);

describe('GET /api/v1/health', () => {
  it('répond OK', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'OK' });
  });
});

describe('POST /auth/register', () => {
  const valid = {
    nom: 'Ali',
    email: 'ali@test.com',
    password: 'password123'
  };

  it('201 : crée le compte, rôle user, sans mot de passe', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...valid, role: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('ali@test.com');
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.password).toBeUndefined();
  });

  it('400 : email invalide / mot de passe trop court', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        nom: 'Ali',
        email: 'oops',
        password: '123'
      });

    expect(res.status).toBe(400);
    expect(res.body.errors.map(e => e.field))
      .toEqual(expect.arrayContaining(['email', 'password']));
  });

  it('409 : email déjà utilisé', async () => {
    await request(app)
      .post('/api/v1/auth/register').send(valid);

    const res = await request(app)
      .post('/api/v1/auth/register').send(valid);

    expect(res.status).toBe(409);
  });
});

describe('POST /auth/login', () => {
  beforeEach(() => createUser({
    email: 'u@test.com',
    password: 'password123'
  }));

  it('200 : renvoie un jeton', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'u@test.com',
        password: 'password123'
      });

    expect(res.status).toBe(200);
    expect(typeof res.body.token).toBe('string');
    expect(res.body.user.password).toBeUndefined();
  });

  it('401 : même message pour mauvais mot de passe et email inconnu', async () => {
    const a = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'u@test.com',
        password: 'mauvais-mdp'
      });

    const b = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'inconnu@test.com',
        password: 'password123'
      });

    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect(a.body.message).toBe(b.body.message);
  });
});

describe('GET /auth/me', () => {
  it('401 sans jeton, 401 avec jeton invalide', async () => {
    expect((await request(app)
      .get('/api/v1/auth/me')).status).toBe(401);

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer pasunjeton');

    expect(res.status).toBe(401);
  });

  it('200 avec un jeton valide', async () => {
    const { token } = await tokenFor();

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('user@test.com');
  });
});

describe('GET /users (RBAC)', () => {
  it('403 pour un user, 200 pour un admin', async () => {
    const u = await tokenFor({ email: 'u@test.com' });
    const a = await tokenFor({
      email: 'a@test.com',
      role: 'admin'
    });

    expect((await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${u.token}`))
      .status).toBe(403);

    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${a.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
  });
});

describe('Erreurs génériques', () => {
  it('404 sur une route inconnue', async () => {
    const res = await request(app)
      .get('/api/v1/nimporte-quoi');

    expect(res.status).toBe(404);
  });

  it('400 sur un JSON mal formé', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{oops');

    expect(res.status).toBe(400);
  });
});
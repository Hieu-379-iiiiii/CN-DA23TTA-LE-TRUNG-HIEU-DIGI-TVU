const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');

let server;
let baseUrl;

test.before(async () => {
  const app = require('../backend/app');
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (!server) return;

  const closed = new Promise((resolve, reject) => {
    server.close(error => (error ? reject(error) : resolve()));
  });
  server.closeAllConnections?.();
  await closed;
});

async function requestJson(path, options) {
  const response = await fetch(`${baseUrl}${path}`, options);
  return { response, body: await response.json() };
}

test('protected post creation rejects unauthenticated requests', async () => {
  const { response, body } = await requestJson('/api/posts', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'Test', content: 'Test content' }),
  });

  assert.equal(response.status, 401);
  assert.deepEqual(body, {
    success: false,
    message: 'Authentication required',
  });
});

test('admin dashboard rejects unauthenticated requests', async () => {
  const { response, body } = await requestJson('/api/dashboard/stats');

  assert.equal(response.status, 401);
  assert.equal(body.success, false);
  assert.equal(body.message, 'Authentication required');
});

test('unknown API paths return the JSON 404 response', async () => {
  const { response, body } = await requestJson('/api/not-a-real-endpoint');

  assert.equal(response.status, 404);
  assert.deepEqual(body, {
    success: false,
    message: 'API endpoint not found',
  });
});

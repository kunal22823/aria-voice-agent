import test from 'node:test';
import assert from 'node:assert';
import express from 'express';
import { corsFor } from './cors.js';

test('only listed origins are allowed', async () => {
  const app = express().use(corsFor('https://web.example/'));
  app.get('/', (req, res) => res.end());
  const server = app.listen(0);
  const allowed = async origin => (await fetch(`http://localhost:${server.address().port}`, { headers: { origin } }))
    .headers.get('access-control-allow-origin');
  try {
    assert.equal(await allowed('https://web.example'), 'https://web.example');
    assert.equal(await allowed('http://localhost:5173'), 'http://localhost:5173');
    assert.equal(await allowed('https://evil.example'), null);
  } finally { server.close(); }
});

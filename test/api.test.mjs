import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from './server.mjs';

let app;
before(async () => {
  app = await startApp(3197);
}, { timeout: 600_000 });
after(async () => app?.stop());

async function call(method, path, body, cookie = `session=${app.token}`) {
  const res = await fetch(app.base + path, {
    method,
    redirect: 'manual',
    headers: { cookie, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => null) };
}
const ok = async (...args) => {
  const r = await call(...args);
  assert.ok(r.status < 300, `${args[0]} ${args[1]} -> ${r.status} ${JSON.stringify(r.data)}`);
  return r.data;
};

test('auth is required', async () => {
  assert.equal((await call('GET', '/api/todos', undefined, '')).status, 401);
  assert.equal((await call('GET', '/todos', undefined, '')).status, 307);
});

test('weeks are calendar weeks, one plan each, at most 5 goals', async () => {
  const plan = await ok('POST', '/api/weekly', { weekStart: '2026-12-14', goals: [] });
  assert.equal(plan.weekStart, '2026-12-14T00:00:00.000Z');
  assert.equal((await call('POST', '/api/weekly', { weekStart: '2026-12-20' })).status, 409);
  const six = Array.from({ length: 6 }, (_, i) => ({ text: `g${i}` }));
  assert.equal((await call('POST', '/api/weekly', { weekStart: '2027-01-04', goals: six })).status, 400);
  assert.equal((await call('PUT', `/api/weekly/${plan._id}`, { goals: six })).status, 400);
});

test('links stay consistent through edits and deletes, progress is computed', async () => {
  const goal = await ok('POST', '/api/goals', { title: 'year' });
  const plan = await ok('POST', '/api/weekly', {
    weekStart: '2027-02-01',
    goalId: goal._id,
    goals: [{ text: 'A' }, { text: 'B' }],
  });
  const base = { weeklyPlanId: plan._id, goalId: goal._id };
  const t1 = await ok('POST', '/api/todos', { ...base, title: 't1', weeklyGoalIndex: 1, status: 'done', dueDate: '2027-02-03' });
  const t2 = await ok('POST', '/api/todos', { ...base, title: 't2' });
  assert.ok(t2.order > t1.order);
  assert.equal(t1.dayOfWeek, 3);
  assert.equal((await ok('GET', `/api/weekly/${plan._id}`)).goals[1].done, true);
  assert.equal((await ok('GET', '/api/goals')).find((g) => g._id === goal._id).progress, 50);

  await ok('PUT', `/api/weekly/${plan._id}`, { goals: [{ text: 'B', done: true, from: 1 }, { text: 'C', from: null }] });
  assert.equal((await ok('GET', `/api/todos/${t1._id}`)).weeklyGoalIndex, 0);

  const cleared = await ok('PUT', `/api/todos/${t1._id}`, {
    dueDate: null, weeklyPlanId: null, weeklyGoalIndex: null, goalId: null,
  });
  for (const key of ['dueDate', 'dayOfWeek', 'weeklyPlanId', 'weeklyGoalIndex', 'goalId']) {
    assert.equal(cleared[key] ?? null, null, key);
  }

  const other = await ok('POST', '/api/weekly', { weekStart: '2027-02-08' });
  assert.equal((await call('PUT', `/api/weekly/${other._id}`, { weekStart: '2027-02-01' })).status, 409);
  await ok('DELETE', `/api/weekly/${plan._id}`);
  assert.equal((await ok('GET', `/api/todos/${t2._id}`)).weeklyPlanId ?? null, null);
  await ok('DELETE', `/api/goals/${goal._id}`);
  assert.equal((await ok('GET', `/api/todos/${t2._id}`)).goalId ?? null, null);
});

test('PATCH moves a card and rejects bad ids', async () => {
  const todo = await ok('POST', '/api/todos', { title: 'move me' });
  const moved = await ok('PATCH', `/api/todos/${todo._id}`, { status: 'doing', order: 'a5' });
  assert.deepEqual([moved.status, moved.order], ['doing', 'a5']);
  assert.equal((await call('GET', '/api/todos/nope')).status, 400);
});

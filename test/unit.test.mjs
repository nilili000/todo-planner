import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentWeekKey, mondayOf, isPastDue, remapGoalIndices } from '../lib/utils.ts';
import { columnCards, nextOrderKey, planMove } from '../lib/order.ts';

test('Seoul Monday just after midnight stays in its own week', () => {
  process.env.TZ = 'Asia/Seoul';
  assert.equal(currentWeekKey(new Date('2026-12-13T15:30:00Z')), '2026-12-14');
  assert.equal(mondayOf('2026-12-20'), '2026-12-14');
  assert.equal(mondayOf('2026-12-14'), '2026-12-14');
});

test('due today is not overdue, yesterday is', () => {
  assert.equal(isPastDue('2026-12-14T00:00:00.000Z', '2026-12-14'), false);
  assert.equal(isPastDue('2026-12-13T00:00:00.000Z', '2026-12-14'), true);
});

test('new order key is greater than every existing key', () => {
  const keys = ['a1', 'a0', 'a2', 'Zz'];
  assert.ok(keys.every((k) => nextOrderKey(keys) > k));
});

const card = (id, order, priority = 'medium', status = 'todo') => ({ _id: id, order, priority, status });

test('high priority is pinned above the rest of its column', () => {
  const cards = [card('a', 'a0'), card('b', 'a1', 'low'), card('h', 'a2', 'high')];
  assert.deepEqual(columnCards(cards, 'todo').map((c) => c._id), ['h', 'a', 'b']);
});

test('planMove handles down, up, pinned group, columns and no-ops', () => {
  const cards = [card('a', 'a0'), card('b', 'a1'), card('c', 'a2'), card('h', 'a3', 'high'), card('d', 'a0', 'medium', 'done')];
  assert.deepEqual(planMove(cards, 'a', 'b'), { status: 'todo', prevOrder: 'a1', nextOrder: 'a2' });
  assert.deepEqual(planMove(cards, 'c', 'b'), { status: 'todo', prevOrder: 'a0', nextOrder: 'a1' });
  assert.deepEqual(planMove(cards, 'c', 'h'), { status: 'todo', prevOrder: null, nextOrder: 'a0' });
  assert.deepEqual(planMove(cards, 'a', 'done'), { status: 'done', prevOrder: 'a0', nextOrder: null });
  assert.equal(planMove(cards, 'h', 'b'), null);
  assert.equal(planMove(cards, 'c', 'todo'), null);
});

test('goal edits move links by original position, even with duplicates', () => {
  assert.deepEqual(remapGoalIndices(3, [0, 2]), [0, null, 1]);
  assert.deepEqual(remapGoalIndices(3, [0, 1, null]), [0, 1, null]);
  assert.deepEqual(remapGoalIndices(2, [1]), [null, 0]);
});

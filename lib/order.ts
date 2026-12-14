import { generateKeyBetween } from 'fractional-indexing';
import type { Todo, TodoStatus } from '@/types';

type Card = Pick<Todo, '_id' | 'status' | 'priority' | 'order'>;

const byOrder = (a: { order: string }, b: { order: string }) =>
  a.order < b.order ? -1 : a.order > b.order ? 1 : 0;

const isHigh = (t: Card) => t.priority === 'high';

/** 컬럼 표시 순서: 우선순위 높음을 상단에 고정하고, 그 안에서는 order 순 */
export function columnCards<T extends Card>(todos: T[], status: TodoStatus): T[] {
  return todos
    .filter((t) => t.status === status)
    .sort((a, b) => Number(isHigh(b)) - Number(isHigh(a)) || byOrder(a, b));
}

/** 기존의 모든 키보다 뒤에 오는 키 */
export function nextOrderKey(existing: string[]): string {
  const last = existing.reduce<string | null>((max, k) => (max === null || k > max ? k : max), null);
  return generateKeyBetween(last, null);
}

export interface Move {
  status: TodoStatus;
  prevOrder: string | null;
  nextOrder: string | null;
}

/** 드롭 결과를 계산한다. 위치가 그대로면 null. */
export function planMove(todos: Card[], activeId: string, overId: string): Move | null {
  const active = todos.find((t) => t._id === activeId);
  if (!active || activeId === overId) return null;
  const over = todos.find((t) => t._id === overId);
  const status = over ? over.status : (overId as TodoStatus);

  // order 키는 같은 우선순위 그룹(높음 / 그 외) 안에서만 의미가 있다.
  const column = columnCards(todos, status);
  const sameGroup = column.filter((t) => isHigh(t) === isHigh(active));
  const group = sameGroup.filter((t) => t._id !== activeId);

  let index = group.length;
  if (over && isHigh(over) === isHigh(active)) {
    const movingDown =
      active.status === status &&
      column.findIndex((t) => t._id === activeId) < column.findIndex((t) => t._id === overId);
    index = group.findIndex((t) => t._id === overId) + (movingDown ? 1 : 0);
  } else if (over && !isHigh(active)) {
    index = 0;
  }

  if (active.status === status && sameGroup.findIndex((t) => t._id === activeId) === index) return null;

  const prevOrder = group[index - 1]?.order ?? null;
  // 키가 겹친 데이터가 있어도 실패하지 않도록 prev보다 큰 첫 키를 고른다.
  const nextOrder = group.slice(index).find((t) => prevOrder === null || t.order > prevOrder)?.order ?? null;
  return { status, prevOrder, nextOrder };
}

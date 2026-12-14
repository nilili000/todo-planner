// 날짜는 "달력 날짜"로 다룬다. 저장은 UTC 자정, 비교는 YYYY-MM-DD 문자열.
// 브라우저의 "오늘"만 로컬 시간대를 쓴다.

export function toDateKey(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

export function addDays(dateKey: string, days: number): string {
  const d = new Date(`${dateKey.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 주어진 날짜가 속한 주의 월요일 */
export function mondayOf(dateKey: string): string {
  const day = new Date(`${dateKey.slice(0, 10)}T00:00:00Z`).getUTCDay();
  return addDays(dateKey, day === 0 ? -6 : 1 - day);
}

export function currentWeekKey(now: Date = new Date()): string {
  return mondayOf(toDateKey(now));
}

export function formatDayKey(dateKey: string): string {
  const [, m, d] = dateKey.slice(0, 10).split('-');
  return `${Number(m)}/${Number(d)}`;
}

export function formatWeekRange(weekStart: string): string {
  return `${formatDayKey(weekStart)} ~ ${formatDayKey(addDays(weekStart, 6))}`;
}

export function isPastDue(dueDate: string, today: string = toDateKey(new Date())): boolean {
  return dueDate.slice(0, 10) < today;
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
}

/**
 * 주간 목표를 편집했을 때 기존 인덱스가 어디로 가는지 계산한다.
 * from은 새 목록의 각 항목이 원래 있던 위치(새 항목은 null). 결과의 null은 삭제.
 */
export function remapGoalIndices(beforeCount: number, from: (number | null | undefined)[]): (number | null)[] {
  return Array.from({ length: beforeCount }, (_, i) => {
    const j = from.indexOf(i);
    return j === -1 ? null : j;
  });
}

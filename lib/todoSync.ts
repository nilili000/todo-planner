import WeeklyPlan from '@/models/WeeklyPlan';

export async function syncWeeklyGoalDone(
  weeklyPlanId: string | undefined | null,
  weeklyGoalIndex: number | undefined | null,
  status: 'todo' | 'doing' | 'done',
  userId: string
): Promise<void> {
  if (!weeklyPlanId || weeklyGoalIndex === undefined || weeklyGoalIndex === null) return;
  const plan = await WeeklyPlan.findOne({ _id: weeklyPlanId, userId }).select('goals').lean();
  if (!plan) return;
  if (weeklyGoalIndex < 0 || weeklyGoalIndex >= plan.goals.length) return;
  const nextDone = status === 'done';
  await WeeklyPlan.findOneAndUpdate(
    { _id: weeklyPlanId, userId },
    { $set: { [`goals.${weeklyGoalIndex}.done`]: nextDone } }
  );
}

/** 빈 값은 연결 해제(null)로, 마감일은 요일까지 함께 맞춘다. */
export function normalizeTodoData(body: Record<string, unknown>): Record<string, unknown> {
  const data = { ...body };
  delete data.userId;
  for (const key of ['dueDate', 'weeklyPlanId', 'weeklyGoalIndex', 'goalId']) {
    if (data[key] === '') data[key] = null;
  }
  if (data.weeklyPlanId === null) data.weeklyGoalIndex = null;
  if (data.dueDate === null) data.dayOfWeek = null;
  if (data.dueDate) {
    const date = new Date(data.dueDate as string);
    if (!isNaN(date.getTime())) data.dayOfWeek = date.getUTCDay();
  }
  return data;
}

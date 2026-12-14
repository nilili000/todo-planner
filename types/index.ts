export interface Goal {
  _id: string;
  title: string;
  description: string;
  progress: number;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyGoal {
  text: string;
  done: boolean;
  from?: number | null; // 편집 요청에서만 사용: 원래 위치
}

export interface WeeklyPlan {
  _id: string;
  weekStart: string;
  goals: WeeklyGoal[];
  memo: string;
  retrospective: string;
  goalId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TodoStatus = 'todo' | 'doing' | 'done';
export type TodoPriority = 'high' | 'medium' | 'low';

export interface Todo {
  _id: string;
  title: string;
  description?: string;
  status: TodoStatus;
  priority: TodoPriority;
  // null은 연결 해제
  dueDate?: string | null;
  dayOfWeek?: number | null;
  order: string;
  weeklyPlanId?: string | null;
  weeklyGoalIndex?: number | null;
  goalId?: string | null;
  createdAt: string;
  updatedAt: string;
}

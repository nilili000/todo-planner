import { StateCreator } from 'zustand';
import { Goal, Todo } from '@/types';
import { api } from '@/lib/api';

export interface GoalSlice {
  goals: Goal[];
  goalsLoading: boolean;
  fetchGoals: () => Promise<void>;
  addGoal: (goal: Omit<Goal, '_id' | 'progress' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateGoal: (id: string, data: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
}

export const createGoalSlice: StateCreator<GoalSlice> = (set) => ({
  goals: [],
  goalsLoading: false,
  fetchGoals: async () => {
    set({ goalsLoading: true });
    try {
      set({ goals: await api<Goal[]>('/api/goals') });
    } finally {
      set({ goalsLoading: false });
    }
  },
  addGoal: async (goal) => {
    const data = await api<Goal>('/api/goals', 'POST', goal);
    set((state) => ({ goals: [data, ...state.goals] }));
  },
  updateGoal: async (id, data) => {
    const updated = await api<Goal>(`/api/goals/${id}`, 'PUT', data);
    // progress는 목록 조회 때 계산되므로 기존 값을 유지한다.
    set((state) => ({ goals: state.goals.map((g) => (g._id === id ? { ...updated, progress: g.progress } : g)) }));
  },
  deleteGoal: async (id) => {
    await api(`/api/goals/${id}`, 'DELETE');
    set((state) => ({
      goals: state.goals.filter((g) => g._id !== id),
      todos: (state as unknown as { todos: Todo[] }).todos.map((t) => (t.goalId === id ? { ...t, goalId: null } : t)),
    }));
  },
});

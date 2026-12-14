import { StateCreator } from 'zustand';
import { Todo, WeeklyPlan } from '@/types';
import { api } from '@/lib/api';

export interface WeeklySlice {
  weeklyPlans: WeeklyPlan[];
  currentWeeklyPlan: WeeklyPlan | null;
  weeklyLoading: boolean;
  fetchWeeklyPlans: () => Promise<void>;
  fetchWeeklyPlan: (id: string) => Promise<void>;
  addWeeklyPlan: (plan: Partial<WeeklyPlan>) => Promise<WeeklyPlan>;
  updateWeeklyPlan: (id: string, data: Partial<WeeklyPlan>) => Promise<void>;
  deleteWeeklyPlan: (id: string) => Promise<void>;
  toggleWeeklyGoal: (id: string, index: number) => Promise<void>;
}

const replace = (state: WeeklySlice, updated: WeeklyPlan) => ({
  weeklyPlans: state.weeklyPlans.map((p) => (p._id === updated._id ? updated : p)),
  currentWeeklyPlan: state.currentWeeklyPlan?._id === updated._id ? updated : state.currentWeeklyPlan,
});

export const createWeeklySlice: StateCreator<WeeklySlice> = (set) => ({
  weeklyPlans: [],
  currentWeeklyPlan: null,
  weeklyLoading: false,
  fetchWeeklyPlans: async () => {
    set({ weeklyLoading: true });
    try {
      set({ weeklyPlans: await api<WeeklyPlan[]>('/api/weekly') });
    } finally {
      set({ weeklyLoading: false });
    }
  },
  fetchWeeklyPlan: async (id) => {
    set({ currentWeeklyPlan: await api<WeeklyPlan>(`/api/weekly/${id}`) });
  },
  addWeeklyPlan: async (plan) => {
    const data = await api<WeeklyPlan>('/api/weekly', 'POST', plan);
    set((state) => ({
      weeklyPlans: [...state.weeklyPlans, data].sort((a, b) => b.weekStart.localeCompare(a.weekStart)),
    }));
    return data;
  },
  updateWeeklyPlan: async (id, data) => {
    const updated = await api<WeeklyPlan>(`/api/weekly/${id}`, 'PUT', data);
    set((state) => replace(state, updated));
  },
  deleteWeeklyPlan: async (id) => {
    await api(`/api/weekly/${id}`, 'DELETE');
    set((state) => ({
      weeklyPlans: state.weeklyPlans.filter((p) => p._id !== id),
      currentWeeklyPlan: state.currentWeeklyPlan?._id === id ? null : state.currentWeeklyPlan,
      todos: (state as unknown as { todos: Todo[] }).todos.map((t) =>
        t.weeklyPlanId === id ? { ...t, weeklyPlanId: null, weeklyGoalIndex: null } : t
      ),
    }));
  },
  toggleWeeklyGoal: async (id, index) => {
    const updated = await api<WeeklyPlan>(`/api/weekly/${id}`, 'PATCH', { goalIndex: index });
    set((state) => replace(state, updated));
  },
});

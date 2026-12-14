import { StateCreator } from 'zustand';
import { generateKeyBetween } from 'fractional-indexing';
import { Todo, TodoStatus, WeeklyPlan } from '@/types';
import { api } from '@/lib/api';

export interface TodoSlice {
  todos: Todo[];
  todosLoading: boolean;
  fetchTodos: (filters?: { status?: string; weeklyPlanId?: string; goalId?: string }) => Promise<void>;
  addTodo: (todo: Partial<Todo>) => Promise<void>;
  updateTodo: (id: string, data: Partial<Todo>) => Promise<void>;
  deleteTodo: (id: string) => Promise<void>;
  reorderTodo: (id: string, newStatus: TodoStatus, prevOrder: string | null, nextOrder: string | null) => Promise<void>;
}

type WeeklyStateLike = {
  weeklyPlans: WeeklyPlan[];
  currentWeeklyPlan: WeeklyPlan | null;
};

export const createTodoSlice: StateCreator<TodoSlice> = (set, get) => {
  // 할 일 변경은 연결된 주간 목표의 완료 여부를 바꿀 수 있다.
  const refreshWeeklyPlan = async (weeklyPlanId: string | null | undefined) => {
    if (!weeklyPlanId) return;
    const updated = await api<WeeklyPlan>(`/api/weekly/${weeklyPlanId}`);
    const state = get() as unknown as WeeklyStateLike;
    set({
      weeklyPlans: state.weeklyPlans.map((p) => (p._id === weeklyPlanId ? updated : p)),
      currentWeeklyPlan: state.currentWeeklyPlan?._id === weeklyPlanId ? updated : state.currentWeeklyPlan,
    } as unknown as Partial<TodoSlice>);
  };

  return {
    todos: [],
    todosLoading: false,
    fetchTodos: async (filters) => {
      set({ todosLoading: true });
      try {
        set({ todos: await api<Todo[]>(`/api/todos?${new URLSearchParams(filters)}`) });
      } finally {
        set({ todosLoading: false });
      }
    },
    addTodo: async (todo) => {
      const data = await api<Todo>('/api/todos', 'POST', todo);
      set((state) => ({ todos: [...state.todos, data] }));
      await refreshWeeklyPlan(data.weeklyPlanId);
    },
    updateTodo: async (id, data) => {
      const updated = await api<Todo>(`/api/todos/${id}`, 'PUT', data);
      set((state) => ({ todos: state.todos.map((t) => (t._id === id ? updated : t)) }));
      await refreshWeeklyPlan(updated.weeklyPlanId);
    },
    deleteTodo: async (id) => {
      const previous = get().todos.find((t) => t._id === id);
      await api(`/api/todos/${id}`, 'DELETE');
      set((state) => ({ todos: state.todos.filter((t) => t._id !== id) }));
      await refreshWeeklyPlan(previous?.weeklyPlanId);
    },
    reorderTodo: async (id, newStatus, prevOrder, nextOrder) => {
      const previous = get().todos.find((t) => t._id === id);
      if (!previous) return;
      const newOrder = generateKeyBetween(prevOrder, nextOrder);
      const apply = (status: TodoStatus, order: string) =>
        set((state) => ({ todos: state.todos.map((t) => (t._id === id ? { ...t, status, order } : t)) }));
      apply(newStatus, newOrder);
      try {
        await api(`/api/todos/${id}`, 'PATCH', { status: newStatus, order: newOrder });
      } catch (err) {
        apply(previous.status, previous.order);
        throw err;
      }
      // 주간 목표에 연동된 카드만 주간 계획을 다시 읽는다.
      if (typeof previous.weeklyGoalIndex === 'number') await refreshWeeklyPlan(previous.weeklyPlanId);
    },
  };
};

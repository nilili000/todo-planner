'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useStore } from '@/store';
import Header from '@/components/layout/Header';
import WeeklyGoalItem from '@/components/weekly/WeeklyGoalItem';
import WeekGrid from '@/components/weekly/WeekGrid';
import ProgressBar from '@/components/weekly/ProgressBar';
import WeeklyNotes from '@/components/weekly/WeeklyNotes';
import TodoForm from '@/components/todos/TodoForm';
import Modal from '@/components/shared/Modal';
import { addDays, formatWeekRange } from '@/lib/utils';

export default function WeeklyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    currentWeeklyPlan, fetchWeeklyPlan, toggleWeeklyGoal, updateWeeklyPlan,
    weeklyPlans, fetchWeeklyPlans, todos, fetchTodos, addTodo, goals, fetchGoals,
  } = useStore();
  const [newTodoDate, setNewTodoDate] = useState<string | null>(null);

  useEffect(() => {
    if (id) {
      fetchWeeklyPlan(id);
      fetchTodos({ weeklyPlanId: id });
      fetchWeeklyPlans();
      fetchGoals();
    }
  }, [id, fetchWeeklyPlan, fetchTodos, fetchWeeklyPlans, fetchGoals]);

  if (!currentWeeklyPlan || currentWeeklyPlan._id !== id) {
    return (
      <div>
        <Header title="주간 계획" />
        <div className="p-6 text-center text-gray-400">불러오는 중...</div>
      </div>
    );
  }

  const weekStart = currentWeeklyPlan.weekStart.slice(0, 10);
  const planTodos = todos.filter((t) => t.weeklyPlanId === id);
  const doneCount = currentWeeklyPlan.goals.filter((g) => g.done).length;
  const progress = currentWeeklyPlan.goals.length > 0
    ? Math.round((doneCount / currentWeeklyPlan.goals.length) * 100)
    : 0;

  return (
    <div>
      <Header title={`${formatWeekRange(weekStart)} 주간 계획`} />
      <div className="p-6 space-y-6">

        {/* 진행률 */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-3">주간 진행률</h3>
          <ProgressBar value={progress} label={`${doneCount}/${currentWeeklyPlan.goals.length} 완료`} />
        </div>

        {/* 주간 목표 */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-3">이번 주 목표</h3>
          {currentWeeklyPlan.goals.length === 0 ? (
            <p className="text-sm text-gray-400">등록된 목표가 없습니다.</p>
          ) : (
            <div className="space-y-2">
              {currentWeeklyPlan.goals.map((goal, i) => (
                <WeeklyGoalItem
                  key={i}
                  text={goal.text}
                  done={goal.done}
                  onToggle={() => toggleWeeklyGoal(id, i)}
                />
              ))}
            </div>
          )}
        </div>

        {/* 요일별 할일 */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-4">요일별 할 일</h3>
          <WeekGrid todos={planTodos} onDayClick={(i) => setNewTodoDate(addDays(weekStart, i))} />
        </div>

        {/* 메모 & 회고 */}
        <WeeklyNotes key={id} plan={currentWeeklyPlan} onSave={(data) => updateWeeklyPlan(id, data)} />

      </div>

      <Modal isOpen={newTodoDate !== null} onClose={() => setNewTodoDate(null)} title="새 할 일">
        <TodoForm
          goals={goals}
          weeklyPlans={weeklyPlans}
          todos={planTodos}
          initial={{ dueDate: newTodoDate, weeklyPlanId: id, goalId: currentWeeklyPlan.goalId }}
          onSubmit={async (data) => {
            await addTodo(data);
            setNewTodoDate(null);
          }}
          onCancel={() => setNewTodoDate(null)}
        />
      </Modal>
    </div>
  );
}

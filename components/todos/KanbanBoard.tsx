'use client';
import { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core';
import { useStore } from '@/store';
import { Todo, TodoStatus } from '@/types';
import KanbanColumn from './KanbanColumn';
import TodoCard from './TodoCard';
import { columnCards, planMove } from '@/lib/order';

const STATUSES: TodoStatus[] = ['todo', 'doing', 'done'];

interface KanbanBoardProps {
  onEdit: (todo: Todo) => void;
}

export default function KanbanBoard({ onEdit }: KanbanBoardProps) {
  const { todos, reorderTodo, deleteTodo } = useStore();
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const activeTodo = activeId ? todos.find((t) => t._id === activeId) : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (!over) return;
    const move = planMove(todos, active.id as string, over.id as string);
    if (move) reorderTodo(active.id as string, move.status, move.prevOrder, move.nextOrder);
  };

  const handleDelete = (id: string) => {
    if (confirm('이 할 일을 삭제하시겠습니까?')) deleteTodo(id);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {STATUSES.map((status) => (
          <KanbanColumn
            key={status}
            status={status}
            todos={columnCards(todos, status)}
            onEdit={onEdit}
            onDelete={handleDelete}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTodo && (
          <TodoCard
            todo={activeTodo}
            onEdit={() => {}}
            onDelete={() => {}}
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}

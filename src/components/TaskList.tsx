import { Task } from '../types/task';
import TaskItem from './TaskItem';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';

interface TaskListProps {
  tasks: Task[];
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onEdit: (task: Task) => void;
  selectedTaskId: number | null;
  onTaskSelect: (id: number | null) => void;
  onReorder?: (taskIds: number[]) => void;
}

export default function TaskList({ tasks, onToggle, onDelete, onEdit, selectedTaskId, onTaskSelect, onReorder }: TaskListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id && onReorder) {
      const oldIndex = tasks.findIndex((task) => task.id === active.id);
      const newIndex = tasks.findIndex((task) => task.id === over.id);

      const newTasks = arrayMove(tasks, oldIndex, newIndex);
      const taskIds = newTasks.map((task) => task.id);
      onReorder(taskIds);
    }
  };

  if (tasks.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-linear-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900 mb-4">
          <span className="text-4xl">☕</span>
        </div>
        <p className="text-xl font-semibold text-gray-600 dark:text-gray-400 mb-2">暇かな？</p>
        <p className="text-sm text-gray-500 dark:text-gray-500">お茶でも飲んでのんびりしましょう</p>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      autoScroll={false}
    >
      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-4">
          {tasks.map((task, index) => (
            <div
              key={task.id}
              className="animate-in fade-in slide-in-from-bottom-4"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <TaskItem
                task={task}
                onToggle={onToggle}
                onDelete={onDelete}
                onEdit={onEdit}
                isSelected={selectedTaskId === task.id}
                onSelect={() => onTaskSelect(selectedTaskId === task.id ? null : task.id)}
              />
            </div>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}



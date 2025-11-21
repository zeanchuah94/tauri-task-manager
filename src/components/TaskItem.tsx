import { Task } from '../types/task';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface TaskItemProps {
  task: Task;
  onToggle: (id: number) => void;
  onDelete: (id: number) => void;
  onEdit: (task: Task) => void;
  isSelected: boolean;
  onSelect: () => void;
}

export default function TaskItem({ task, onToggle, onDelete, onEdit, isSelected, onSelect }: TaskItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  const priorityColors = {
    low: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    high: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return date.toLocaleDateString('ja-JP', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const priorityLabels = {
    low: '低',
    medium: '中',
    high: '高',
  };

  const handleCardClick = (e: React.MouseEvent) => {
    // ボタンやその他のクリック可能な要素をクリックした場合は無視
    const target = e.target as HTMLElement;
    if (target.tagName === 'BUTTON' || target.closest('button')) {
      return;
    }
    
    // ドラッグハンドルもクリックされ・ドラッグ中の場合は無視
    if (target.closest('[data-drag-handle]') || isDragging) {
      return;
    }

    onSelect(); // 選択状態を切り替え（完了状態は変更しない）
  };

  return (
    <div 
      ref={setNodeRef}
      style={style}
      {...attributes}
      onClick={handleCardClick}
      className={`group relative p-5 rounded-2xl border-2 transition-all duration-300 ${
        isDragging
          ? 'shadow-2xl scale-105 z-50 cursor-grabbing'
          : isSelected
            ? 'bg-gray-100 dark:bg-gray-800/60 border-gray-300 dark:border-gray-600 shadow-lg shadow-gray-300/40 dark:shadow-gray-900/40'
            : task.completed 
              ? 'bg-linear-to-br from-gray-50 to-gray-100 dark:from-gray-800/50 dark:to-gray-900/50 border-gray-200 dark:border-gray-800 opacity-75' 
              : 'bg-white/80 dark:bg-gray-800/50 backdrop-blur-sm border-gray-200 dark:border-gray-800 shadow-lg shadow-gray-200/30 dark:shadow-gray-900/30 hover:shadow-xl hover:shadow-gray-300/40 dark:hover:shadow-gray-900/50 hover:-translate-y-1 hover:border-gray-300 dark:hover:border-gray-700'
      }`}
    >
      <div className="flex gap-4 items-stretch">
        {/* ドラッグハンドル */}
        <div
          {...listeners}
          data-drag-handle
          className="flex items-center justify-center w-8 cursor-grab active:cursor-grabbing text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 transition-colors self-stretch border-r border-dashed border-gray-200 dark:border-gray-700"
          onClick={(e) => e.stopPropagation()}
        >
          <svg
            className="w-5 h-5"
            fill="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="9" cy="5" r="1.5" />
            <circle cx="9" cy="12" r="1.5" />
            <circle cx="9" cy="19" r="1.5" />
            <circle cx="15" cy="5" r="1.5" />
            <circle cx="15" cy="12" r="1.5" />
            <circle cx="15" cy="19" r="1.5" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-col gap-4 mb-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2 flex-wrap">
                <h3 className={`font-bold text-lg sm:text-xl ${
                  task.completed 
                    ? 'text-gray-600 dark:text-gray-300' 
                    : 'text-gray-900 dark:text-white'
                } transition-all duration-200`}>
                  {task.title}
                </h3>
                <span className={`px-3 py-1 text-xs font-bold rounded-lg ${priorityColors[task.priority]} transition-all duration-200`}>
                  {priorityLabels[task.priority]}
                </span>
              </div>
              {task.description && (
                <p className={`text-sm leading-relaxed mb-3 ${
                  task.completed 
                    ? 'text-gray-500 dark:text-gray-400' 
                    : 'text-gray-600 dark:text-gray-300'
                } transition-all duration-200`}>
                  {task.description}
                </p>
              )}
              {task.dueDate && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    📅 期限: {formatDate(task.dueDate)}
                  </span>
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {task.completed ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Revert button clicked for task id:', task.id);
                    onToggle(task.id);
                  }}
                  className="px-3 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800/50 transition-all duration-200 hover:scale-105 active:scale-95 flex items-center justify-center min-w-[88px]"
                  title="戻す"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                    />
                  </svg>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('Complete button clicked for task id:', task.id);
                    onToggle(task.id);
                  }}
                  className="px-3 py-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-950/50 transition-all duration-200 hover:scale-105 active:scale-95 text-center min-w-[88px]"
                >
                  完了
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onEdit(task);
                }}
                className="px-3 py-2 text-xs font-semibold text-blue-600 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-all duration-200 hover:scale-105 active:scale-95 text-center min-w-[88px]"
              >
                編集
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('Delete button clicked for task id:', task.id);
                  onDelete(task.id);
                }}
                className="px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 rounded-lg hover:bg-red-100 dark:hover:bg-red-950/50 transition-all duration-200 hover:scale-105 active:scale-95 text-center min-w-[88px]"
              >
                削除
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}



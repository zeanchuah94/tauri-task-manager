import { useState, useEffect } from 'react';
import { Task, TaskInput } from '../types/task';

interface TaskFormProps {
  onSubmit: (task: TaskInput) => void;
  onCancel?: () => void;
  initialTask?: Task | null;
}

export default function TaskForm({ onSubmit, onCancel, initialTask }: TaskFormProps) {
  // 今日の日付をYYYY-MM-DD形式で取得
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDate, setDueDate] = useState(getTodayDate());

  useEffect(() => {
    if (initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description);
      setPriority(initialTask.priority);
      setDueDate(initialTask.dueDate || getTodayDate());
    } else {
      // 新規作成時は今日の日付を設定
      setDueDate(getTodayDate());
    }
  }, [initialTask]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSubmit({
        title: title.trim(),
        description: description.trim(),
        priority,
        dueDate: dueDate || null,
        completed: initialTask?.completed || false,
        order: 0
    });

    // フォームをリセット（新規作成の場合のみ）
    if (!initialTask) {
      setTitle('');
      setDescription('');
      setPriority('medium');
      setDueDate(getTodayDate());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white/80 dark:bg-gray-800/50 backdrop-blur-sm p-6 sm:p-8 rounded-2xl shadow-xl shadow-gray-200/50 dark:shadow-gray-900/50 border border-gray-100 dark:border-gray-800 transition-all duration-300 hover:shadow-2xl hover:shadow-gray-300/50 dark:hover:shadow-gray-900/70 relative">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            initialTask 
              ? 'bg-gradient-to-br from-indigo-500 to-purple-600' 
              : 'bg-gradient-to-br from-blue-500 to-indigo-600'
          } shadow-lg`}>
            <span className="text-white text-lg font-bold">{initialTask ? '✎' : '+'}</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {initialTask ? '編集' : '新しいタスク'}
          </h2>
        </div>
        {onCancel && !initialTask && (
          <button
            type="button"
            onClick={onCancel}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-200"
            aria-label="閉じる"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
      
      <div className="space-y-5">
        <div>
          <label htmlFor="title" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
            タスク名 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder=""
            required
            className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-900/50 dark:text-white transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500"
          />
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
            詳細
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder=""
            rows={4}
            className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-900/50 dark:text-white transition-all duration-200 resize-none placeholder:text-gray-400 dark:placeholder:text-gray-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              優先度
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPriority('high')}
                className={`px-4 py-2 rounded-lg font-medium text-xs transition-all duration-200 ${
                  priority === 'high'
                    ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 border-2 border-red-500 dark:border-red-400 shadow-md'
                    : 'bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 hover:bg-red-100 dark:hover:bg-red-950/50'
                }`}
              >
                高
              </button>
              <button
                type="button"
                onClick={() => setPriority('medium')}
                className={`px-4 py-2 rounded-lg font-medium text-xs transition-all duration-200 ${
                  priority === 'medium'
                    ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 border-2 border-yellow-500 dark:border-yellow-400 shadow-md'
                    : 'bg-yellow-50 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-900/50 hover:bg-yellow-100 dark:hover:bg-yellow-950/50'
                }`}
              >
                中
              </button>
              <button
                type="button"
                onClick={() => setPriority('low')}
                className={`px-4 py-2 rounded-lg font-medium text-xs transition-all duration-200 ${
                  priority === 'low'
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 border-2 border-blue-500 dark:border-blue-400 shadow-md'
                    : 'bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/50 hover:bg-blue-100 dark:hover:bg-blue-950/50'
                }`}
              >
                低
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="dueDate" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              期限
            </label>
            <input
              type="date"
              id="dueDate"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 dark:border-gray-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-900/50 dark:text-white transition-all duration-200 cursor-pointer"
            />
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            className="flex-1 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-200 shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 hover:-translate-y-0.5 active:translate-y-0"
          >
            {initialTask ? '更新' : '追加'}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-6 py-3 border-2 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-all duration-200 hover:border-gray-300 dark:hover:border-gray-600"
            >
              キャンセル
            </button>
          )}
        </div>
      </div>
    </form>
  );
}



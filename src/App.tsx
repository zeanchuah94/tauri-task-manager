import { useState, useEffect, useRef } from "react";
import "./App.css";
import { Task, TaskInput } from "./types/task";
import { getAllTasks, createTask, updateTask, deleteTask, toggleTaskComplete, updateTaskOrder } from "./utils/database";
import TaskForm from "./components/TaskForm";
import TaskList from "./components/TaskList";

function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filter, setFilter] = useState<'active' | 'completed'>('active');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'low' | 'medium' | 'high'>('all');
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    // localStorageからダークモードの設定を読み込む
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('darkMode');
      const isDark = saved ? saved === 'true' : false;
      // 初期状態を即座に適用
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return isDark;
    }
    return false;
  });
  const taskListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadTasks();
  }, []);

  useEffect(() => {
    // ダークモードをhtml要素に適用
    if (typeof window !== 'undefined') {
      if (isDarkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      // localStorageに保存
      localStorage.setItem('darkMode', String(isDarkMode));
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    const newState = !isDarkMode;
    setIsDarkMode(newState);
    // 即座にクラスを適用（useEffectの前に実行）
    if (typeof window !== 'undefined') {
      if (newState) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  };

  const loadTasks = async () => {
    try {
      setLoading(true);
      const allTasks = await getAllTasks();
      setTasks(allTasks);
    } catch (error) {
      alert(`タスクの読み込みに失敗しました: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (taskInput: TaskInput) => {
    try {
      await createTask(taskInput);
      await loadTasks();
      setIsFormOpen(false); // タスク作成後にフォームを閉じる
    } catch (error) {
      alert(`タスクの作成に失敗しました: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handleUpdateTask = async (taskInput: TaskInput) => {
    if (!editingTask) return;
    try {
      await updateTask(editingTask.id, taskInput);
      setEditingTask(null);
      await loadTasks();
    } catch (error) {
      console.error('タスクの更新に失敗しました:', error);
    }
  };

  const handleToggleComplete = async (id: number) => {
    try {
      await toggleTaskComplete(id);
      await loadTasks();
    } catch (error) {
      console.error('タスクの状態更新に失敗しました:', error);
    }
  };

  const handleDeleteTask = async (id: number) => {
    // Tauriアプリではwindow.confirmが正しく動作しないため、
    // 直接削除を実行（誤削除を防ぐため、後でカスタムモーダルに置き換え可能）
    try {
      await deleteTask(id);
      await loadTasks();
    } catch (error) {
      console.error('タスクの削除に失敗しました:', error);
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setIsFormOpen(true); // 編集時はフォームを開く
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingTask(null);
    setIsFormOpen(false); // 編集キャンセル時にフォームを閉じる
  };

  const handleReorder = async (taskIds: number[]) => {
    try {
      // ローカル状態を即座に更新（UIの応答性を向上、スクロール位置を保持）
      setTasks(prevTasks => {
        const prevMap = new Map(prevTasks.map(task => [task.id, task]));
        
        // フィルタリングされたタスクの順序を更新
        const reorderedFilteredTasks = taskIds
          .map(id => prevMap.get(id))
          .filter((task): task is Task => task !== undefined);
        
        // フィルタリングされていないタスク（別の状態のタスク）を取得
        const filteredTaskIds = new Set(taskIds);
        const otherTasks = prevTasks.filter(task => !filteredTaskIds.has(task.id));
        
        // 並び替えられたフィルタリングされたタスクと、その他のタスクを結合
        // フィルタリングされたタスクの順序を保持しつつ、その他のタスクも含める
        const updatedTasks = [...reorderedFilteredTasks, ...otherTasks];
        
        // バックグラウンドでデータベースを更新（非同期で実行）
        const allTaskIds = updatedTasks.map(task => task.id);
        updateTaskOrder(allTaskIds).catch(error => {
          console.error('タスクの並び替えに失敗しました:', error);
          loadTasks();
        });
        
        return updatedTasks;
      });
    } catch (error) {
      console.error('タスクの並び替えに失敗しました:', error);
      // エラーが発生した場合は、データベースから再読み込み
      await loadTasks();
      alert(`タスクの並び替えに失敗しました: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const handleStatClick = (filterType: 'active' | 'completed') => {
    setFilter(filterType);
    setPriorityFilter('all'); // 優先度フィルターをリセット
    
    // 状態更新後にスクロール
    setTimeout(() => {
      taskListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleAddTaskClick = () => {
    setIsFormOpen(true);
    // フォームが展開されるまで少し待ってからスクロール
    setTimeout(() => {
      const formElement = document.getElementById('task-form-container');
      formElement?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const filteredTasks = tasks.filter(task => {
    // 完了状態でフィルタリング
    if (filter === 'active' && task.completed) return false;
    if (filter === 'completed' && !task.completed) return false;
    
    // 「進行中」タブが選択されている場合のみ、優先度でフィルタリング
    if (filter === 'active' && priorityFilter !== 'all') {
      return task.priority === priorityFilter;
    }
    
    return true;
  });

  const stats = {
    total: tasks.length,
    active: tasks.filter(t => !t.completed).length,
    completed: tasks.filter(t => t.completed).length,
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 via-white to-gray-100 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-8">
        {/* ヘッダー */}
        <div className="mb-10 sm:mb-12">
          <div className="flex items-center justify-between mb-3">
            <h3 className="flex items-center gap-3">
              <span className="text-3xl sm:text-3xl font-extrabold bg-linear-to-r from-gray-900 via-gray-800 to-gray-900 dark:from-white dark:via-gray-100 dark:to-white bg-clip-text text-transparent">
                やること一覧
              </span>
            </h3>
            {/* ダークモードトグルボタン */}
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800/50 transition-all duration-200 hover:scale-110 active:scale-95"
              title={isDarkMode ? 'ライトモードに切り替え' : 'ダークモードに切り替え'}
            >
              {isDarkMode ? (
                // 太陽アイコン（ライトモードに切り替え）
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                  />
                </svg>
              ) : (
                // 月アイコン（ダークモードに切り替え）
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* 統計情報 */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-8">
          <div 
            onClick={handleAddTaskClick}
            className="group relative bg-linear-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30 backdrop-blur-sm p-6 rounded-2xl shadow-lg shadow-purple-200/50 dark:shadow-purple-900/50 border border-purple-100 dark:border-purple-900/50 hover:shadow-xl hover:shadow-purple-300/50 dark:hover:shadow-purple-900/70 transition-all duration-300 hover:-translate-y-1 cursor-pointer active:scale-95"
          >
            <div className="absolute top-0 right-0 w-20 h-20 bg-linear-to-br from-purple-200 to-pink-200 dark:from-purple-800 dark:to-pink-800 rounded-2xl opacity-50 blur-xl"></div>
            <p className="text-sm font-medium text-purple-600 dark:text-purple-400 mb-2">タスク追加</p>
            <div className="flex items-center gap-2">
              <svg className="w-8 h-8 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
          </div>
          <div 
            onClick={() => handleStatClick('active')}
            className="group relative bg-linear-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 backdrop-blur-sm p-6 rounded-2xl shadow-lg shadow-blue-200/50 dark:shadow-blue-900/50 border border-blue-100 dark:border-blue-900/50 hover:shadow-xl hover:shadow-blue-300/50 dark:hover:shadow-blue-900/70 transition-all duration-300 hover:-translate-y-1 cursor-pointer active:scale-95"
          >
            <div className="absolute top-0 right-0 w-20 h-20 bg-linear-to-br from-blue-200 to-indigo-200 dark:from-blue-800 dark:to-indigo-800 rounded-2xl opacity-50 blur-xl"></div>
            <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-2">進行中</p>
            <p className="text-3xl sm:text-4xl font-bold text-blue-600 dark:text-blue-400">{stats.active}</p>
          </div>
          <div 
            onClick={() => handleStatClick('completed')}
            className="group relative bg-linear-to-br from-emerald-50 to-green-50 dark:from-emerald-950/30 dark:to-green-950/30 backdrop-blur-sm p-6 rounded-2xl shadow-lg shadow-emerald-200/50 dark:shadow-emerald-900/50 border border-emerald-100 dark:border-emerald-900/50 hover:shadow-xl hover:shadow-emerald-300/50 dark:hover:shadow-emerald-900/70 transition-all duration-300 hover:-translate-y-1 cursor-pointer active:scale-95"
          >
            <div className="absolute top-0 right-0 w-20 h-20 bg-linear-to-br from-emerald-200 to-green-200 dark:from-emerald-800 dark:to-green-800 rounded-2xl opacity-50 blur-xl"></div>
            <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400 mb-2">完了</p>
            <p className="text-3xl sm:text-4xl font-bold text-emerald-600 dark:text-emerald-400">{stats.completed}</p>
          </div>
        </div>

        {/* タスクフォーム */}
        <div id="task-form-container" className="mb-8">
          {editingTask ? (
            // 編集時は常に表示
            <TaskForm
              onSubmit={handleUpdateTask}
              onCancel={handleCancelEdit}
              initialTask={editingTask}
            />
          ) : (
            // 新規作成時はトグル形式
            <div className="bg-white/80 dark:bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-xl shadow-gray-200/50 dark:shadow-gray-900/50 border border-gray-100 dark:border-gray-800 overflow-hidden transition-all duration-300">
              {isFormOpen ? (
                <TaskForm
                  onSubmit={handleCreateTask}
                  onCancel={() => setIsFormOpen(false)}
                  initialTask={null}
                />
              ) : (
                <button
                  onClick={() => setIsFormOpen(true)}
                  className="w-full p-6 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-all duration-200 group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-linear-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-200">
                      <span className="text-white text-lg font-bold">+</span>
                    </div>
                    <div className="text-left">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">新しいタスクを追加</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">クリックしてタスクを追加</p>
                    </div>
                  </div>
                  <svg className="w-6 h-6 text-gray-400 dark:text-gray-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              )}
            </div>
          )}
        </div>

        {/* フィルター */}
        <div className="mb-6">
          <div className="flex gap-3 mb-4">
            <button
              onClick={() => {
                setFilter('active');
                setPriorityFilter('all'); // タブ切り替え時に優先度フィルターをリセット
              }}
              className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
                filter === 'active'
                  ? 'bg-linear-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/40 scale-105'
                  : 'bg-white dark:bg-gray-800/50 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              進行中
            </button>
            <button
              onClick={() => {
                setFilter('completed');
                setPriorityFilter('all'); // タブ切り替え時に優先度フィルターをリセット
              }}
              className={`px-5 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 ${
                filter === 'completed'
                  ? 'bg-linear-to-r from-emerald-600 to-green-600 text-white shadow-lg shadow-emerald-500/40 scale-105'
                  : 'bg-white dark:bg-gray-800/50 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              完了
            </button>
          </div>
          
          {/* 優先度フィルター（進行中タブが選択されている時のみ表示） */}
          {filter === 'active' && (
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => {
                  // トグル: 同じ優先度をクリックしたらフィルター解除、違う優先度ならその優先度に設定
                  setPriorityFilter(priorityFilter === 'high' ? 'all' : 'high');
                }}
                className={`px-4 py-2 rounded-lg font-medium text-xs transition-all duration-200 ${
                  priorityFilter === 'high'
                    ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 border-2 border-red-500 dark:border-red-400 shadow-md'
                    : 'bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/50 hover:bg-red-100 dark:hover:bg-red-950/50'
                }`}
              >
                高
              </button>
              <button
                onClick={() => {
                  // トグル: 同じ優先度をクリックしたらフィルター解除、違う優先度ならその優先度に設定
                  setPriorityFilter(priorityFilter === 'medium' ? 'all' : 'medium');
                }}
                className={`px-4 py-2 rounded-lg font-medium text-xs transition-all duration-200 ${
                  priorityFilter === 'medium'
                    ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300 border-2 border-yellow-500 dark:border-yellow-400 shadow-md'
                    : 'bg-yellow-50 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-900/50 hover:bg-yellow-100 dark:hover:bg-yellow-950/50'
                }`}
              >
                中
              </button>
              <button
                onClick={() => {
                  // トグル: 同じ優先度をクリックしたらフィルター解除、違う優先度ならその優先度に設定
                  setPriorityFilter(priorityFilter === 'low' ? 'all' : 'low');
                }}
                className={`px-4 py-2 rounded-lg font-medium text-xs transition-all duration-200 ${
                  priorityFilter === 'low'
                    ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 border-2 border-blue-500 dark:border-blue-400 shadow-md'
                    : 'bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/50 hover:bg-blue-100 dark:hover:bg-blue-950/50'
                }`}
              >
                低
              </button>
            </div>
          )}
        </div>

        {/* タスクリスト */}
        <div ref={taskListRef}>
          {loading ? (
            <div className="text-center py-16">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-gray-300 border-t-blue-600 dark:border-gray-700 dark:border-t-blue-400"></div>
              <p className="text-gray-500 dark:text-gray-400 mt-4">読み込み中...</p>
            </div>
          ) : (
          <TaskList
            tasks={filteredTasks}
            onToggle={handleToggleComplete}
            onDelete={handleDeleteTask}
            onEdit={handleEditTask}
            selectedTaskId={selectedTaskId}
            onTaskSelect={setSelectedTaskId}
            onReorder={handleReorder}
          />
          )}
        </div>
      </div>
    </div>
  );
}

export default App;

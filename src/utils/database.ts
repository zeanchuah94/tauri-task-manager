import Database from '@tauri-apps/plugin-sql';
import { Task, TaskInput } from '../types/task';

let db: Database | null = null;

export async function initDatabase(): Promise<Database> {
  if (db) return db;
  
  db = await Database.load('sqlite:tasks.db');
  
  // テーブルを作成
  // title タスクタイトル
  // description タスク詳細
  // completed タスク完了フラグ
  // priority タスク優先度
  // dueDate タスク期限
  // order タスク順序
  // createdAt タスク作成日時
  // updatedAt タスク更新日時
  await db.execute(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      priority TEXT NOT NULL DEFAULT 'medium',
      dueDate TEXT,
      "order" INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    )
  `);

  // 既存のタスクにorder値を設定（orderが0のタスクに対してidをorderとして設定）
  await db.execute(`
    UPDATE tasks 
    SET "order" = id 
    WHERE "order" = 0 OR "order" IS NULL
  `);
  
  return db;
}

export async function getAllTasks(): Promise<Task[]> {
  const database = await initDatabase();
  const result = await database.select<Task[]>('SELECT * FROM tasks ORDER BY "order" ASC, createdAt DESC');
  
  // 結果が配列でない場合の処理
  if (!Array.isArray(result)) {
    return [];
  }
  
  return result.map(task => ({
    ...task,
    completed: Boolean(task.completed),
    order: task.order ?? task.id ?? 0
  }));
}

export async function createTask(task: TaskInput): Promise<Task> {
  const database = await initDatabase();
  const now = new Date().toISOString();
  
  try {
    // 新しいタスクのorder値を決定（既存の最大order値 + 1、またはidを使用）
    const maxOrderResult = await database.select<{ max_order: number }[]>('SELECT MAX("order") as max_order FROM tasks');
    const maxOrder = maxOrderResult && Array.isArray(maxOrderResult) && maxOrderResult.length > 0 
      ? (maxOrderResult[0].max_order ?? 0) 
      : 0;
    const newOrder = maxOrder + 1;
    
    const result = await database.execute(
      'INSERT INTO tasks (title, description, completed, priority, dueDate, "order", createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [task.title, task.description, task.completed ? 1 : 0, task.priority, task.dueDate || null, task.order ?? newOrder, now, now]
    );
    
    // lastInsertIdの取得方法を確認（複数の可能性を試す）
    let lastInsertId: number | undefined;
    
    if (typeof result === 'object' && result !== null) {
      lastInsertId = (result as any).lastInsertId 
        || (result as any).last_insert_rowid 
        || (result as any).lastInsertRowid
        || (result as any).last_insert_id;
    }
    
    console.log('Extracted lastInsertId:', lastInsertId);
    
    // lastInsertIdが取得できないなら最新のタスクを取得
    if (!lastInsertId) {
      const allTasks = await database.select<Task[]>('SELECT * FROM tasks ORDER BY id DESC LIMIT 1');
      if (Array.isArray(allTasks) && allTasks.length > 0) {
        return {
          ...allTasks[0],
          completed: Boolean(allTasks[0].completed)
        };
      }
      throw new Error('Failed to get lastInsertId and could not fetch latest task');
    }
    
    const tasks = await database.select<Task[]>('SELECT * FROM tasks WHERE id = ?', [lastInsertId]);
    
    if (!Array.isArray(tasks) || tasks.length === 0) {
      throw new Error('Failed to retrieve created task');
    }
    
    return {
      ...tasks[0],
      completed: Boolean(tasks[0].completed)
    };
  } catch (error) {
    throw error;
  }
}

export async function updateTask(id: number, task: Partial<TaskInput>): Promise<Task> {
  const database = await initDatabase();
  const now = new Date().toISOString();
  
  const updates: string[] = [];
  const values: any[] = [];
  
  if (task.title !== undefined) {
    updates.push('title = ?');
    values.push(task.title);
  }
  if (task.description !== undefined) {
    updates.push('description = ?');
    values.push(task.description);
  }
  if (task.completed !== undefined) {
    updates.push('completed = ?');
    values.push(task.completed ? 1 : 0);
  }
  if (task.priority !== undefined) {
    updates.push('priority = ?');
    values.push(task.priority);
  }
  if (task.dueDate !== undefined) {
    updates.push('dueDate = ?');
    values.push(task.dueDate);
  }
  if (task.order !== undefined) {
    updates.push('"order" = ?');
    values.push(task.order);
  }
  
  updates.push('updatedAt = ?');
  values.push(now);
  values.push(id);
  
  await database.execute(
    `UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`,
    values
  );
  
  const tasks = await database.select<Task[]>('SELECT * FROM tasks WHERE id = ?', [id]);
  
  if (!Array.isArray(tasks) || tasks.length === 0) {
    throw new Error('Task not found after update');
  }
  
  return {
    ...tasks[0],
    completed: Boolean(tasks[0].completed),
    order: tasks[0].order ?? tasks[0].id ?? 0
  };
}

export async function updateTaskOrder(taskIds: number[]): Promise<void> {
  const database = await initDatabase();
  const now = new Date().toISOString();
  
  // トランザクション的に各タスクのorderを更新
  for (let i = 0; i < taskIds.length; i++) {
    await database.execute(
      'UPDATE tasks SET "order" = ?, updatedAt = ? WHERE id = ?',
      [i + 1, now, taskIds[i]]
    );
  }
}

export async function deleteTask(id: number): Promise<void> {
  try {
    const database = await initDatabase();
    console.log('Deleting task with id:', id);
    
    // 削除前にタスクが存在するか確認
    const tasks = await database.select<Task[]>('SELECT * FROM tasks WHERE id = ?', [id]);
    if (!Array.isArray(tasks) || tasks.length === 0) {
      throw new Error(`Task with id ${id} not found`);
    }
    
    // タスクを削除
    const result = await database.execute('DELETE FROM tasks WHERE id = ?', [id]);
    console.log('Delete result:', result);
    
    // 削除が成功したか確認
    const verifyTasks = await database.select<Task[]>('SELECT * FROM tasks WHERE id = ?', [id]);
    if (Array.isArray(verifyTasks) && verifyTasks.length > 0) {
      throw new Error('Task was not deleted successfully');
    }
    
    console.log('Task deleted successfully');
  } catch (error) {
    console.error('Error deleting task:', error);
    throw error;
  }
}

export async function toggleTaskComplete(id: number): Promise<Task> {
  const database = await initDatabase();
  const tasks = await database.select<Task[]>('SELECT * FROM tasks WHERE id = ?', [id]);
  
  if (!Array.isArray(tasks) || tasks.length === 0) {
    throw new Error('Task not found');
  }
  
  const task = tasks[0];
  return updateTask(id, { completed: !Boolean(task.completed) });
}



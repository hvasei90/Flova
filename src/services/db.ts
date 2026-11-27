import { Category, TaskItem, TimeSession, UserPreferences, WorkspaceBackup } from '../types/flowtask';

const DB_NAME = 'flowtask_db';
const DB_VERSION = 1;

const STORE_TASKS = 'tasks';
const STORE_CATEGORIES = 'categories';
const STORE_SESSIONS = 'timeSessions';
const STORE_PREFS = 'preferences';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TASKS)) {
        const taskStore = db.createObjectStore(STORE_TASKS, { keyPath: 'id' });
        taskStore.createIndex('dueDate', 'dueDate', { unique: false });
        taskStore.createIndex('status', 'status', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_CATEGORIES)) {
        db.createObjectStore(STORE_CATEGORIES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
        const sessionStore = db.createObjectStore(STORE_SESSIONS, { keyPath: 'id' });
        sessionStore.createIndex('taskId', 'taskId', { unique: false });
        sessionStore.createIndex('startedAt', 'startedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_PREFS)) {
        db.createObjectStore(STORE_PREFS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });

  return dbPromise;
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error(`Failed reading ${storeName}`));
  });
}

async function putInStore<T>(storeName: string, value: T): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed writing to ${storeName}`));
  });
}

async function deleteFromStore(storeName: string, key: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed deleting from ${storeName}`));
  });
}

async function clearStore(storeName: string): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`Failed clearing ${storeName}`));
  });
}

export const dbService = {
  async getPreferences(): Promise<UserPreferences | null> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PREFS, 'readonly');
      const req = tx.objectStore(STORE_PREFS).get('user_prefs');
      req.onsuccess = () => resolve((req.result as UserPreferences) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Failed reading preferences'));
    });
  },

  async savePreferences(prefs: UserPreferences): Promise<void> {
    await putInStore(STORE_PREFS, prefs);
  },

  async getTasks(): Promise<TaskItem[]> {
    return getAllFromStore<TaskItem>(STORE_TASKS);
  },

  async saveTask(task: TaskItem): Promise<void> {
    await putInStore(STORE_TASKS, task);
  },

  async saveTasksBatch(tasks: TaskItem[]): Promise<void> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_TASKS, 'readwrite');
      const store = tx.objectStore(STORE_TASKS);
      for (const t of tasks) store.put(t);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed saving task batch'));
    });
  },

  async deleteTask(id: string): Promise<void> {
    await deleteFromStore(STORE_TASKS, id);
  },

  async getCategories(): Promise<Category[]> {
    return getAllFromStore<Category>(STORE_CATEGORIES);
  },

  async saveCategory(category: Category): Promise<void> {
    await putInStore(STORE_CATEGORIES, category);
  },

  async saveCategoriesBatch(categories: Category[]): Promise<void> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CATEGORIES, 'readwrite');
      const store = tx.objectStore(STORE_CATEGORIES);
      for (const c of categories) store.put(c);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed saving categories'));
    });
  },

  async getSessions(): Promise<TimeSession[]> {
    return getAllFromStore<TimeSession>(STORE_SESSIONS);
  },

  async saveSession(session: TimeSession): Promise<void> {
    await putInStore(STORE_SESSIONS, session);
  },

  async saveSessionsBatch(sessions: TimeSession[]): Promise<void> {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SESSIONS, 'readwrite');
      const store = tx.objectStore(STORE_SESSIONS);
      for (const s of sessions) store.put(s);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed saving sessions'));
    });
  },

  async deleteSession(id: string): Promise<void> {
    await deleteFromStore(STORE_SESSIONS, id);
  },

  async clearSampleData(): Promise<void> {
    const [tasks, sessions] = await Promise.all([this.getTasks(), this.getSessions()]);
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORE_TASKS, STORE_SESSIONS], 'readwrite');
      const tStore = tx.objectStore(STORE_TASKS);
      const sStore = tx.objectStore(STORE_SESSIONS);
      for (const t of tasks) {
        if (t.isSample) tStore.delete(t.id);
      }
      for (const s of sessions) {
        if (s.isSample) sStore.delete(s.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed clearing sample data'));
    });
  },

  async resetAll(): Promise<void> {
    await Promise.all([
      clearStore(STORE_TASKS),
      clearStore(STORE_CATEGORIES),
      clearStore(STORE_SESSIONS),
      clearStore(STORE_PREFS),
    ]);
  },

  async exportBackup(): Promise<WorkspaceBackup> {
    const [tasks, categories, timeSessions, preferences] = await Promise.all([
      this.getTasks(),
      this.getCategories(),
      this.getSessions(),
      this.getPreferences(),
    ]);
    if (!preferences) {
      throw new Error('Preferences not initialized');
    }
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      tasks,
      categories,
      timeSessions,
      preferences,
    };
  },

  async importBackup(backup: WorkspaceBackup): Promise<void> {
    if (
      !backup ||
      typeof backup !== 'object' ||
      !Array.isArray(backup.tasks) ||
      !Array.isArray(backup.categories) ||
      !Array.isArray(backup.timeSessions) ||
      !backup.preferences
    ) {
      throw new Error('Invalid backup structure');
    }

    await this.resetAll();
    await Promise.all([
      this.saveTasksBatch(backup.tasks),
      this.saveCategoriesBatch(backup.categories),
      this.saveSessionsBatch(backup.timeSessions),
      this.savePreferences({ ...backup.preferences, id: 'user_prefs' }),
    ]);
  },
};

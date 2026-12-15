import type { HistoryItem, GenerationSettings } from '../types';

const DATABASE = 'anime2real_history_v1';
const STORE = 'history';

// No cloud account or API key is stored with images. Resolve writes only after
// transaction completion so quota/permission failures are visible to the UI.
const openHistory = (): Promise<IDBDatabase> => new Promise((resolve, reject) => {
  const request = indexedDB.open(DATABASE, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

async function runRequest<T>(mode: IDBTransactionMode, request: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openHistory();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const result = request(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(result.result);
      transaction.onabort = () => reject(transaction.error ?? new Error('History transaction aborted'));
      transaction.onerror = () => reject(transaction.error);
    });
  } finally { db.close(); }
}

export async function saveLocalHistoryItem(generatedImage: string, originalMimeType: string, settings: GenerationSettings): Promise<HistoryItem> {
  const item: HistoryItem = {
    id: crypto.randomUUID(), timestamp: Date.now(), generatedImage, originalMimeType, settings,
  };
  await runRequest('readwrite', store => store.put(item));
  return item;
}

export async function getLocalHistory(): Promise<HistoryItem[]> {
  const items = await runRequest<HistoryItem[]>('readonly', store => store.getAll());
  return items.sort((a, b) => b.timestamp - a.timestamp);
}

export async function deleteLocalHistoryItem(id: string): Promise<void> {
  await runRequest('readwrite', store => store.delete(id));
}

export async function clearLocalHistory(): Promise<void> {
  await runRequest('readwrite', store => store.clear());
}

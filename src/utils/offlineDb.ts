import { EncyclopediaSection, ReadingPosition } from '../types/encyclopedia';

const DB_NAME = 'HorizonsModernEgyptDB';
const DB_VERSION = 1;
const STORE_SECTIONS = 'offline_sections';
const STORE_META = 'user_meta';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SECTIONS)) {
        db.createObjectStore(STORE_SECTIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveSectionOffline(section: EncyclopediaSection): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SECTIONS, 'readwrite');
      tx.objectStore(STORE_SECTIONS).put({
        ...section,
        savedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    localStorage.setItem(`offline_sec_${section.id}`, '1');
  }
}

export async function saveAllSectionsOffline(sections: EncyclopediaSection[]): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SECTIONS, 'readwrite');
      const store = tx.objectStore(STORE_SECTIONS);
      const now = Date.now();
      for (const s of sections) {
        store.put({ ...s, savedAt: now });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    sections.forEach((s) => localStorage.setItem(`offline_sec_${s.id}`, '1'));
  }
}

export async function getOfflineSectionIds(): Promise<string[]> {
  try {
    const db = await openDatabase();
    return await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(STORE_SECTIONS, 'readonly');
      const req = tx.objectStore(STORE_SECTIONS).getAllKeys();
      req.onsuccess = () => resolve((req.result as string[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith('offline_sec_'))
      .map((k) => k.replace('offline_sec_', ''));
  }
}

export async function saveReadingPosition(pos: ReadingPosition): Promise<void> {
  try {
    localStorage.setItem('horizons_last_position', JSON.stringify(pos));
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put({ key: 'last_position', value: pos });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // localStorage already updated
  }
}

export async function loadReadingPosition(): Promise<ReadingPosition | null> {
  try {
    const db = await openDatabase();
    const res = await new Promise<ReadingPosition | null>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get('last_position');
      req.onsuccess = () => resolve(req.result?.value ?? null);
      req.onerror = () => reject(req.error);
    });
    if (res) return res;
  } catch {
    // fallback
  }
  const raw = localStorage.getItem('horizons_last_position');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ReadingPosition;
  } catch {
    return null;
  }
}

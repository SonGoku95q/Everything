import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useApp } from '@/lib/store';

/**
 * Loads data from the database, and reloads it when the screen regains focus
 * or when anything in the app writes data (the store's `version` changes).
 */
export function useData<T>(loader: (db: SQLiteDatabase) => Promise<T>, deps: unknown[] = []) {
  const db = useSQLiteContext();
  const version = useApp((s) => s.version);
  const [data, setData] = useState<T | undefined>(undefined);
  const loaderRef = useRef(loader);
  // Keep the latest loader without making it a dependency (runs before the effects below).
  useLayoutEffect(() => {
    loaderRef.current = loader;
  });
  const alive = useRef(true);

  const reload = useCallback(async () => {
    try {
      const result = await loaderRef.current(db);
      if (alive.current) setData(result);
    } catch (e) {
      console.warn('Failed to load data', e);
    }
  }, [db]);

  useEffect(() => {
    alive.current = true;
    reload();
    return () => {
      alive.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload, version, ...deps]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return { data, reload };
}

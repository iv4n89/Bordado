import { Preferences } from '@capacitor/preferences';
import { useCallback, useEffect, useState } from 'react';

// Todo se guarda en el teléfono (SharedPreferences en Android, localStorage en el navegador)

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const { value } = await Preferences.get({ key });
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function write<T>(key: string, value: T) {
  await Preferences.set({ key, value: JSON.stringify(value) });
}

/** Estado guardado: se carga al montar y se guarda en cada cambio. */
export function useStored<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(fallback);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    read(key, fallback).then((v) => {
      if (live) {
        setValue(v);
        setReady(true);
      }
    });
    return () => {
      live = false;
    };
    // fallback solo cuenta la primera vez
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback(
    (next: T | ((v: T) => T)) => {
      setValue((prev) => {
        const v = typeof next === 'function' ? (next as (v: T) => T)(prev) : next;
        void write(key, v);
        return v;
      });
    },
    [key],
  );
  return [value, set, ready] as const;
}

/** Pasos terminados de cada práctica: { flor: [0, 1, 2] } */
export const PROGRESS_KEY = 'puntadas.progress.v1';
export type Progress = Record<string, number[]>;

/** Píxeles por milímetro de esta pantalla, calibrados con una tarjeta. */
export const CALIBRATION_KEY = 'puntadas.pxPerMm.v1';
/**
 * Lado corto de una tarjeta bancaria o de identidad (ISO 7810 ID-1: 85,60 × 53,98 mm).
 * Se usa el corto porque el largo no cabe a lo ancho en la mayoría de móviles.
 */
export const CARD_MM = 53.98;

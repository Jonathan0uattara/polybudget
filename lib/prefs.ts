"use client";
import { useCallback, useEffect, useState } from "react";

/**
 * Préférences d’affichage propres à l’appareil (non synchronisées dans Firestore).
 * Un changement fait dans Réglages se répercute tout de suite sur l’accueil.
 */
export type WeatherPref = "open" | "folded" | "hidden";

const KEY = "pb-weather";
const EVENT = "pb-weather-change";

function read(): WeatherPref {
  try {
    const v = localStorage.getItem(KEY);
    return v === "folded" || v === "hidden" ? v : "open";
  } catch {
    return "open";
  }
}

export function useWeatherPref(): [WeatherPref, (v: WeatherPref) => void] {
  const [value, setValue] = useState<WeatherPref>("open");

  useEffect(() => {
    setValue(read());
    const sync = () => setValue(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const update = useCallback((v: WeatherPref) => {
    setValue(v);
    try { localStorage.setItem(KEY, v); } catch {}
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [value, update];
}

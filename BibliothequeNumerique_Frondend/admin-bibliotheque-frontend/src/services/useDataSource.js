import { useEffect, useMemo, useState } from "react";

function safeParse(json, fallback) {
  try {
    return JSON.parse(json);
  } catch {
    return fallback;
  }
}

export function useDataSource(key, initialData) {
  const storageKey = useMemo(() => `bn_${key}`, [key]);
  const [data, setData] = useState(() => {
    if (typeof window === "undefined") return initialData;
    const saved = window.localStorage.getItem(storageKey);
    return saved ? safeParse(saved, initialData) : initialData;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(storageKey, JSON.stringify(data));
  }, [data, storageKey]);

  function reset() {
    setData(initialData);
  }

  return { data, setData, reset };
}

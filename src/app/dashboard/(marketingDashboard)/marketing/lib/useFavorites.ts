"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "marketingFavorites";

export const useFavorites = () => {
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setFavorites(JSON.parse(raw));
    } catch {
      setFavorites([]);
    }
  }, []);

  const persist = (next: string[]) => {
    setFavorites(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const isFavorite = useCallback((href: string) => favorites.includes(href), [favorites]);

  const toggleFavorite = useCallback(
    (href: string) => {
      persist(favorites.includes(href) ? favorites.filter((f) => f !== href) : [...favorites, href]);
    },
    [favorites]
  );

  return { favorites, isFavorite, toggleFavorite };
};

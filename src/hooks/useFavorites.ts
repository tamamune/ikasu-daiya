import { useState, useEffect } from 'react';
import { Station, FavoriteStation, BoundType, BOUND_CONFIG } from '../types/gtfs';

const STORAGE_KEY = 'hakodate_tram_favorites_v2';

// 初期デフォルトのお気に入り（函館駅前からの各方面）
const DEFAULT_FAVORITES: FavoriteStation[] = [
  {
    id: 'DY17_yunokawa',
    stationId: 'DY17',
    bound: 'yunokawa',
    stationName: '函館駅前',
    stationCode: 'DY17',
    boundTitle: '湯の川 方面'
  },
  {
    id: 'DY17_yachigashira',
    stationId: 'DY17',
    bound: 'yachigashira',
    stationName: '函館駅前',
    stationCode: 'DY17',
    boundTitle: '谷地頭 方面'
  },
  {
    id: 'DY17_dokku',
    stationId: 'DY17',
    bound: 'dokku',
    stationName: '函館駅前',
    stationCode: 'DY17',
    boundTitle: '函館どつく前 方面'
  }
];

export const useFavorites = () => {
  const [favorites, setFavorites] = useState<FavoriteStation[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load favorites', e);
    }
    return DEFAULT_FAVORITES;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch (e) {
      console.error('Failed to save favorites', e);
    }
  }, [favorites]);

  const isFavorite = (stationId: string, bound: BoundType): boolean => {
    return favorites.some(f => f.stationId === stationId && f.bound === bound);
  };

  const toggleFavorite = (station: Station, bound: BoundType) => {
    const id = `${station.id}_${bound}`;
    setFavorites(prev => {
      const exists = prev.some(f => f.id === id);
      if (exists) {
        return prev.filter(f => f.id !== id);
      } else {
        const boundTitle = BOUND_CONFIG[bound].name;
        return [
          ...prev,
          {
            id,
            stationId: station.id,
            bound,
            stationName: station.name,
            stationCode: station.code,
            boundTitle
          }
        ];
      }
    });
  };

  const removeFavorite = (id: string) => {
    setFavorites(prev => prev.filter(f => f.id !== id));
  };

  return {
    favorites,
    isFavorite,
    toggleFavorite,
    removeFavorite
  };
};

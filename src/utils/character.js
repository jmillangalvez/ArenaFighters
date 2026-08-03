import { statLabels } from '../constants/game';

export function getCharacterStats(stats = {}) {
  return [
    ['HP', stats.health ?? 100],
    ['Strength', stats.strength ?? 20],
    ['Speed', stats.speed ?? 50],
    ['Agility', stats.agility ?? 10],
    ['Mana', stats.mana ?? 100],
    ['Intelligence', stats.intelligence ?? 20],
  ];
}

export function formatItemBonuses(attributes = {}) {
  return Object.entries(attributes)
    .filter(([key, value]) => statLabels[key] && Number.isFinite(value) && value !== 0)
    .map(([key, value]) => `${value > 0 ? '+' : ''}${value} ${statLabels[key]}`)
    .join(' · ');
}

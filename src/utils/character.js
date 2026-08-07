import { statLabels } from '../constants/game';
import { translate } from '../i18n/i18n';

export function getCharacterStats(stats = {}, t = translate) {
  return [
    [t('stat.health'), stats.health ?? 100],
    [t('stat.strength'), stats.strength ?? 20],
    [t('stat.speed'), stats.speed ?? 50],
    [t('stat.agility'), stats.agility ?? 10],
    [t('stat.mana'), stats.mana ?? 100],
    [t('stat.intelligence'), stats.intelligence ?? 20],
  ];
}

export function formatItemBonuses(attributes = {}, t = translate) {
  return Object.entries(attributes)
    .filter(([key, value]) => statLabels[key] && Number.isFinite(value) && value !== 0)
    .map(([key, value]) => `${value > 0 ? '+' : ''}${value} ${t(statLabels[key])}`)
    .join(' · ');
}

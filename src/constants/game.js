import { palette } from '../theme/palette';

export const fighterClasses = [
  { id: 'warrior', labelKey: 'class.warrior', color: palette.black, symbol: 'W' },
  { id: 'assassin', labelKey: 'class.assassin', color: palette.charcoal, symbol: 'A' },
  { id: 'mage', labelKey: 'class.mage', color: palette.muted, symbol: 'M' },
  { id: 'archer', labelKey: 'class.archer', color: palette.red, symbol: 'A' },
];

export const statLabels = {
  health: 'stat.health',
  strength: 'stat.strength',
  speed: 'stat.speed',
  agility: 'stat.agility',
  mana: 'stat.mana',
  intelligence: 'stat.intelligence',
};

export const equipmentSlots = [
  ['weapon', 'gear.weapon'],
  ['skill', 'gear.skill'],
  ['armor', 'gear.armor'],
  ['accessory', 'gear.accessory'],
];

export const rarityColors = {
  Common: palette.rarityCommon,
  Rare: palette.rarityRare,
  Epic: palette.rarityEpic,
  Legendary: palette.rarityLegendary,
  Unique: palette.red,
};

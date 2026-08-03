import { palette } from '../theme/palette';

export const fighterClasses = [
  { id: 'warrior', label: 'Warrior', color: palette.black, symbol: 'W' },
  { id: 'assassin', label: 'Assassin', color: palette.charcoal, symbol: 'A' },
  { id: 'mage', label: 'Mage', color: palette.muted, symbol: 'M' },
  { id: 'archer', label: 'Archer', color: palette.red, symbol: 'A' },
];

export const statLabels = {
  health: 'HP',
  strength: 'Strength',
  speed: 'Speed',
  agility: 'Agility',
  mana: 'Mana',
  intelligence: 'Intelligence',
};

export const equipmentSlots = [
  ['weapon', 'Weapon'],
  ['skill', 'Skill'],
  ['armor', 'Armor'],
  ['accessory', 'Accessory'],
];

export const rarityColors = {
  Common: palette.rarityCommon,
  Rare: palette.rarityRare,
  Epic: palette.rarityEpic,
  Legendary: palette.rarityLegendary,
  Unique: palette.red,
};

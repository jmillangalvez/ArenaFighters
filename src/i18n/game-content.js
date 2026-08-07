const generatedItemPattern = /^shop-(warrior|assassin|mage|archer)-(common|rare|epic)-(\d+)$/;
const fixedCombatEffects = {
  'starter-warrior-skill': { type: 'boost', stat: 'strength', amount: 6, duration: 2 },
  'starter-assassin-skill': { type: 'boost', stat: 'agility', amount: 5, duration: 2 },
  'starter-mage-skill': { type: 'damage', amount: 30 },
  'starter-archer-skill': { type: 'damage', amount: 25 },
  'warrior-round-shield': { type: 'damage', amount: 20 },
  'warrior-tower-shield': { type: 'boost', stat: 'strength', amount: 8, duration: 2 },
};

function getGeneratedItem(item) {
  const match = item?.id?.match(generatedItemPattern);
  if (!match) return null;
  return { fighterClass: match[1], rarity: match[2], index: match[3] };
}

export function getItemName(item, t) {
  if (!item) return '';
  const fixedKey = `item.name.${item.id}`;
  const fixedName = t(fixedKey);
  if (fixedName !== fixedKey) return fixedName;

  const generated = getGeneratedItem(item);
  if (!generated) return item.name || '';
  return t(`item.generated.${item.gear || 'accessory'}`, {
    rarity: t(`rarity.${generated.rarity}.feminine`),
    className: t(`classNoun.${generated.fighterClass}`),
    index: generated.index,
  });
}

export function getItemEffect(item, t) {
  if (!item) return '';
  const effect = item.combatEffect || (typeof item.combat_effect === 'object' ? item.combat_effect : null) || fixedCombatEffects[item.id];
  if (effect?.type === 'damage') return t('item.effect.damage', { amount: effect.amount });
  if (effect?.type === 'boost') return t('item.effect.boost', {
    amount: effect.amount,
    count: effect.duration,
    duration: effect.duration,
    stat: t(`stat.${effect.stat}`),
  });

  const generated = getGeneratedItem(item);
  if (!generated) return item.effect || '';
  const isSkill = item.gear === 'skill';
  return t(isSkill ? 'item.effect.technique' : 'item.effect.gear', {
    rarity: t(`rarity.${generated.rarity}.${isSkill ? 'feminine' : 'masculine'}`).toLocaleLowerCase(),
    className: t(`classNoun.${generated.fighterClass}`),
  });
}

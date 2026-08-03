# Story 2: MVP Combat Stat Formulas

## Description

The six character stats have clear, shared MVP rules for automatic arena battles. Equipment bonuses and temporary Skill boosts feed into these same rules.

## Acceptance Criteria

- HP is the fighter's maximum health; damage cannot reduce current HP below zero.
- Strength is the damage of a normal attack.
- Speed determines first attacker; a tie gives the player first action.
- Agility is the percentage chance to evade a normal attack. An evaded normal attack deals zero damage.
- Mana is the resource required to use a Skill and cannot become negative.
- Intelligence increases a Skill's damage or temporary stat boost by its Intelligence percentage.
- A fighter uses an equipped Skill when it is off cooldown and affordable; otherwise the fighter makes a normal attack.
- Skill cooldowns and temporary boosts are measured in completed turns.
- Item bonuses and active boosts are included when the relevant stat is evaluated.
- Agility and Intelligence retain their existing upgrade caps of 30 and 50 respectively.

## Notes

- Critical hits, mitigation, elemental effects, and special item effects are intentionally outside the MVP formulas.

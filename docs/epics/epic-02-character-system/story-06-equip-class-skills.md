# Story 6: Equip Class Skills

## Description

Players equip one compatible class Skill in the Skill slot alongside their other gear.

## Acceptance Criteria

- Every newly created fighter receives and equips one class-specific starter Skill.
- Tapping the Skill slot opens the same selection experience used for other gear slots.
- Only Skills owned by the player that match their fighter class are available for selection.
- Each Skill displays its class, rarity, mana cost, cooldown, and effect description.
- A Skill does not grant HP, Strength, Speed, Agility, Mana, or Intelligence bonuses.
- The currently equipped Skill is fixed at the top of the selection screen; alternatives remain scrollable below it.
- Selecting an alternative Skill and confirming with `Equip Skill` replaces the equipped Skill while keeping the previous one in inventory.
- Players cannot clear the Skill slot through this flow.
- The backend validates the selected Skill's ownership, gear type, and class compatibility.

## Notes

- Skills are currently descriptive equipment. Their effects, mana use, cooldown processing, active/passive behavior, and ways to acquire more Skills will be added with later battle and shop work.

# Story 3: Battle Action Replay

## Description

Players watch the server-calculated battle unfold on one fixed battle screen. The screen visualises every saved action without changing the outcome.

## Acceptance Criteria

- After the introduction countdown, the battle screen shows the player at the top and the opponent at the bottom, separated by a centre divider.
- Each fighter displays name, class, level, HP bar, Mana bar, Strength, Speed, Agility, Intelligence, and four square equipment slots.
- HP and Mana values update after every saved action and never exceed their displayed maximum values.
- The action panel has a fixed height and shows the current turn number and a concise action message.
- A normal attack message identifies the attacker and damage dealt; an evaded attack explains that the target evaded.
- A Skill message identifies the fighter and Skill used.
- Skill Mana consumption, cooldown badges, damage, and temporary stat boosts are represented during replay.
- The first action is preceded by `The battle starts now!`; subsequent actions use a readable fixed interval.
- Dynamic messages, buffs, and cooldowns do not shift the surrounding battle layout.
- Replay reads the stored action sequence only and does not calculate, alter, or award the battle outcome on the device.

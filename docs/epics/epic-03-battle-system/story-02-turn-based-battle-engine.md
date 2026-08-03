# Story 2: Server-Side Turn-Based Battle Engine

## Description

The backend resolves an automatic battle between the player and a matchmade opponent. It produces an ordered action log that the client replays visually.

## Acceptance Criteria

- The authenticated player's current effective stats and equipped Skill are used to start the battle against the selected opponent.
- The fighter with the higher Speed acts first each turn. If Speed is tied, the player acts first.
- A turn contains one action from each living fighter, in the established order.
- On an action, a fighter uses their equipped Skill when it is off cooldown and they have enough Mana; otherwise they use a normal attack.
- A normal attack deals damage equal to the attacker's current Strength.
- Agility is the percentage chance to evade a normal attack. A successful evade prevents all damage from that attack.
- A Skill either deals direct damage or temporarily boosts one stat. Starter skills have one of these two effects.
- Intelligence increases every Skill damage or temporary stat boost by the fighter's Intelligence percentage.
- Using a Skill spends its Mana cost and starts its cooldown. Cooldowns are measured in completed turns, not seconds.
- A temporary stat boost lasts for its stated number of completed turns.
- Damage cannot reduce HP below zero and Mana cannot become negative.
- The battle ends when one fighter reaches zero HP. A 100-turn limit prevents an unresolved battle from running indefinitely; if reached, the fighter with more remaining HP wins, or the battle is a draw when HP is equal.
- The server returns the first attacker, every action in order, current HP/Mana/cooldown/buff state after each action, and the final winner or draw result.
- The battle engine produces a deterministic winner or draw used by the settlement flow in Story 4.

## Starter Skill Effects

| Class | Skill | Effect |
| --- | --- | --- |
| Warrior | Defensive Strike | Gain 6 Strength for 2 turns |
| Assassin | Quick Step | Gain 5 Agility for 2 turns |
| Mage | Arcane Spark | Deal 30 Skill damage |
| Archer | Aimed Shot | Deal 25 Skill damage |

## Notes

- The test inventory also contains Shield Bash (20 Skill damage) and Battle Cry (+8 Strength for 2 turns).
- Client replay and settlement are documented separately so the battle rules can evolve independently.

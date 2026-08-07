const MAX_TURNS = 100;

function currentStat(fighter, stat) {
  return fighter.stats[stat] + fighter.buffs
    .filter((buff) => buff.stat === stat)
    .reduce((total, buff) => total + buff.amount, 0);
}

function scaleSkillAmount(fighter, amount) {
  return Math.max(1, Math.round(amount * (1 + (currentStat(fighter, 'intelligence') / 100))));
}

function snapshot(fighter) {
  return {
    hp: fighter.hp,
    mana: fighter.mana,
    cooldown: fighter.cooldown,
    buffs: fighter.buffs.map(({ stat, amount, remainingTurns }) => ({ stat, amount, remainingTurns })),
  };
}

function createFighter(id, combatant) {
  return {
    id,
    name: combatant.name,
    stats: { ...combatant.stats },
    hp: combatant.stats.health,
    mana: combatant.stats.mana,
    skill: combatant.skill?.combatEffect ? combatant.skill : null,
    cooldown: 0,
    buffs: [],
  };
}

function performAction(actor, target, random) {
  const skill = actor.skill;
  if (skill && actor.cooldown === 0 && actor.mana >= skill.mana_cost) {
    actor.mana -= skill.mana_cost;
    actor.cooldown = skill.cooldown;
    if (skill.combatEffect.type === 'damage') {
      const damage = scaleSkillAmount(actor, skill.combatEffect.amount);
      target.hp = Math.max(0, target.hp - damage);
      return { type: 'skill', skill: skill.name, skillId: skill.id, damage, dodged: false };
    }

    const amount = scaleSkillAmount(actor, skill.combatEffect.amount);
    actor.buffs.push({ stat: skill.combatEffect.stat, amount, remainingTurns: skill.combatEffect.duration, fresh: true });
    return { type: 'skill', skill: skill.name, skillId: skill.id, damage: 0, dodged: false, boost: { stat: skill.combatEffect.stat, amount, duration: skill.combatEffect.duration } };
  }

  const dodged = random() * 100 < Math.max(0, Math.min(currentStat(target, 'agility'), 100));
  const damage = dodged ? 0 : currentStat(actor, 'strength');
  target.hp = Math.max(0, target.hp - damage);
  return { type: 'attack', damage, dodged };
}

function advanceTurnState(fighters, cooldownsAtTurnStart) {
  fighters.forEach((fighter) => {
    if (cooldownsAtTurnStart[fighter.id] > 0) fighter.cooldown = Math.max(0, fighter.cooldown - 1);
    fighter.buffs = fighter.buffs
      .map((buff) => buff.fresh ? { ...buff, fresh: false } : { ...buff, remainingTurns: buff.remainingTurns - 1 })
      .filter((buff) => buff.remainingTurns > 0);
  });
}

export function simulateBattle({ player, opponent, random = Math.random }) {
  const fighters = [createFighter('player', player), createFighter('opponent', opponent)];
  const [playerFighter, opponentFighter] = fighters;
  const order = currentStat(playerFighter, 'speed') >= currentStat(opponentFighter, 'speed') ? fighters : [opponentFighter, playerFighter];
  const turns = [];

  for (let turn = 1; turn <= MAX_TURNS && playerFighter.hp > 0 && opponentFighter.hp > 0; turn += 1) {
    const cooldownsAtTurnStart = Object.fromEntries(fighters.map((fighter) => [fighter.id, fighter.cooldown]));
    for (const actor of order) {
      const target = actor.id === 'player' ? opponentFighter : playerFighter;
      if (actor.hp <= 0 || target.hp <= 0) break;
      const action = performAction(actor, target, random);
      turns.push({ turn, actor: actor.id, target: target.id, ...action, state: { player: snapshot(playerFighter), opponent: snapshot(opponentFighter) } });
    }
    advanceTurnState(fighters, cooldownsAtTurnStart);
  }

  const winner = playerFighter.hp === opponentFighter.hp ? null : (playerFighter.hp > opponentFighter.hp ? 'player' : 'opponent');
  return {
    firstAttacker: order[0].id,
    turns,
    winner,
    reason: winner ? (playerFighter.hp === 0 || opponentFighter.hp === 0 ? 'defeated' : 'turn-limit') : 'draw',
    finalState: { player: snapshot(playerFighter), opponent: snapshot(opponentFighter) },
  };
}

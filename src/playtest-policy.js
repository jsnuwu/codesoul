const playtestDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angleDistance = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

function move(state, target, visits, name, extra = []) {
  const { player } = state;
  const angle = Math.atan2(target.y - player.y, target.x - player.x);
  const recency = direction => {
    const x = Math.round(player.x + Math.cos(direction.angle) * .8);
    const y = Math.round(player.y + Math.sin(direction.angle) * .8);
    return visits.get(state.area + '/' + x + '/' + y) ?? 0;
  };
  const ranked = state.directions
    .filter(direction => direction.free)
    .map(direction => ({ direction, cost: angleDistance(direction.angle, angle) + Math.min(.95, recency(direction) * .15) }))
    .sort((a, b) => a.cost - b.cost);
  const best = ranked[0]?.direction;
  return best
    ? { name, keys: [...best.keys, ...extra], ms: extra.length ? 360 : 190 }
    : { name: 'Kein freier Schritt im Nahbereich', keys: [], ms: 160 };
}

export function chooseAction(state, visits, strategy = 'weiter') {
  const { player, weapon, shrine, foes, exits } = state;
  const foe = [...foes].sort((a, b) => playtestDistance(a, player) - playtestDistance(b, player))[0];
  const gap = foe ? playtestDistance(foe, player) : Infinity;
  const unsafe = foe && gap < 4.1 && (foe.ready || foe.windup > 0);
  if (state.menu) return { name: 'Menü schließen', keys: ['Escape'], ms: 100 };
  if (player.potion || player.recovery > 0) return { name: 'Animation abwarten', keys: [], ms: 130 };
  if (foe && gap < 3.1 && (foe.lunge || foe.windup > 0 && foe.windup < .28) && player.stamina >= 27) {
    return move(state, { x: 2 * player.x - foe.x, y: 2 * player.y - foe.y }, visits, 'Gegnerischem Hieb ausweichen', [' ']);
  }
  if (state.healing && player.hp < player.hpMax * .48 && (!unsafe || gap >= 2.8)) {
    return { name: 'Heiltrank nutzen', keys: ['x'], ms: 320 };
  }
  if ((!shrine.active || strategy === 'rasten' && player.hp < player.hpMax * .68) && !unsafe) {
    if (playtestDistance(player, shrine) < 1.24 && state.prompt.includes('Rast')) {
      return { name: 'Am Rastschrein interagieren', keys: ['e'], ms: 160 };
    }
    if (playtestDistance(player, shrine) >= 1.02) return move(state, shrine, visits, 'Rastschrein suchen');
  }
  if (foe && (gap < 2.01 || strategy === 'kämpfen' && gap < 5.2)) {
    const angle = Math.atan2(foe.y - player.y, foe.x - player.x);
    if (gap < weapon.reach - .10 && player.stamina >= weapon.cost && angleDistance(angle, player.aim) < .76) {
      return { name: 'Gegner angreifen', keys: ['j'], ms: 230 };
    }
    if (gap >= weapon.reach - .10 || angleDistance(angle, player.aim) >= .76) {
      const alignment = move(state, foe, visits, 'Auf Gegner ausrichten');
      return { ...alignment, ms: gap < 1.3 ? 45 : alignment.ms };
    }
  }
  const next = exits.find(exit => exit.destination === (state.area === 'meadow' ? 'ford' : 'kessel'));
  if (!next) return { name: 'Umgebung beobachten', keys: [], ms: 140 };
  if (playtestDistance(player, next) < .9) return { name: 'Gebietsübergang benutzen', keys: ['e'], ms: 350 };
  return move(state, next, visits, 'In Richtung ' + next.label + ' gehen');
}

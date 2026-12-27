import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import {
  apply,
  newRoom,
  player,
  kill,
  isWolf,
  detectVictory,
  configErrors,
  playerView,
  narratorView,
  publicView,
  upgrade,
  monkeyVerdict,
  actorPool,
  type Room,
  type Action,
} from '../lib/werewolf/engine';
import {
  ROLES,
  recommended,
  roleIds,
  defaultVariants,
  makeDeck,
  assessBalance,
  spareRoles,
  suggestSwap,
  sameDeck,
  type RoleId,
} from '../lib/werewolf/roles';
import { handleWerewolf, roomCode, type LgStore } from '../lib/werewolf/api';
import { CardRevealTimer } from '../lib/werewolf/card-reveal';
function setup(roles: RoleId[] = ['wolf', 'witch', 'cupid', 'hunter', 'villager']): Room {
  let g = newRoom('ABC234', roles.length);
  g.players = roles.map((r, i) => player(`p${i}`, `Joueur ${i}`));
  g.config.counts = {};
  for (const r of roles) g.config.counts[r] = (g.config.counts[r] ?? 0) + 1;
  g.config.seatsConfirmed = true;
  g = apply(g, { type: 'start' });
  g.players.forEach((p, i) => {
    p.role = roles[i];
    p.originalRole = roles[i];
    p.camp = ROLES[roles[i]].camp;
    p.read = true;
  });
  return g;
}
function night(g: Room, choices: Partial<Record<RoleId, Partial<Action>>> = {}) {
  g = apply(g, { type: 'sleep' });
  let guard = 0;
  while (g.steps[g.cursor]) {
    assert.ok(guard++ < 25);
    const s = g.steps[g.cursor];
    g = apply(g, { type: 'step', key: s.key, ...(choices[s.role] ?? { none: true }) });
    if (g.loversPending) g = apply(g, { type: 'loversReady' });
  }
  return apply(g, { type: 'resolveNight' });
}
function wake(g: Room) {
  while (g.interrupts.length) g = apply(g, { type: 'interrupt', none: true, targets: [] });
  if (g.pending.length || g.reveal?.grace) g = apply(g, { type: 'reveal' });
  return apply(g, { type: 'wake' });
}
function morning(g: Room) {
  return g.phase === 'discovery' || g.voteClosed ? wake(night(g)) : g;
}
function vote(g: Room, id: string) {
  return apply(apply(morning(g), { type: 'voteOpen' }), { type: 'vote', mode: 'eliminate', id });
}
test('personal card opens immediately, closes at 3000 ms, reopens and ignores taps while open', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let opened = 0,
    completed = 0;
  const card = new CardRevealTimer(
    () => opened++,
    () => completed++,
  );
  card.open();
  assert.equal(opened, 1);
  card.open();
  assert.equal(opened, 1);
  t.mock.timers.tick(2999);
  assert.equal(completed, 0);
  t.mock.timers.tick(1);
  assert.equal(completed, 1);
  card.open();
  assert.equal(opened, 2);
  t.mock.timers.tick(3000);
  assert.equal(completed, 2);
});
test('background/unmount cancellation never acknowledges or leaves a stale card timer', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let completed = 0;
  const card = new CardRevealTimer(
    () => {},
    () => completed++,
  );
  card.open();
  t.mock.timers.tick(1200);
  card.cancel();
  t.mock.timers.tick(5000);
  assert.equal(completed, 0);
  card.open();
  t.mock.timers.tick(3000);
  assert.equal(completed, 1);
  card.open();
  card.cancel();
  t.mock.timers.tick(3000);
  assert.equal(completed, 1);
});
function assertAwakeAndSecret(g: Room) {
  assert.equal(g.phase, 'resolution');
  assert.equal(narratorView(g).phase, 'resolution');
  for (const p of g.players) {
    const v = playerView(g, p.id);
    assert.equal(v.phase, 'day');
    assert.equal(v.awakening, true);
    assert.equal(v.ambient.color, '#ffffff');
    assert.equal(v.reveal, null);
    assert.equal('interrupt' in v, false);
    assert.equal('pending' in v, false);
    assert.equal('history' in v, false);
    for (const d of g.pending) {
      assert.equal(v.players.find((p) => p.id === d.id)?.alive, true);
      assert.equal(v.players.find((p) => p.id === d.id)?.role, null);
    }
  }
}
test('night Hunter wakes every player before the shot, then stays awake until narrator reveal', () => {
  let g = night(setup(), { wolf: { targets: ['p3'] } });
  assertAwakeAndSecret(g);
  assert.equal(narratorView(g).interrupt?.id, 'p3');
  const restored = JSON.parse(JSON.stringify(g));
  assertAwakeAndSecret(restored);
  delete restored.villageAwake;
  assertAwakeAndSecret(restored); // existing rooms from the old version
  g = apply(restored, { type: 'interrupt', targets: ['p4'] });
  assertAwakeAndSecret(g);
  assert.deepEqual(
    g.pending.map((d) => d.id),
    ['p3', 'p4'],
  );
  assert.equal(g.pending[1].reason, 'tir du Chasseur');
  g = apply(g, { type: 'reveal' });
  assert.equal(playerView(g, 'p2').reveal?.deaths.length, 2);
  g = apply(g, { type: 'wake' });
  assert.equal(g.day, 1);
  g = apply(g, { type: 'sleep' });
  assert.equal(playerView(g, 'p2').phase, 'night');
  assert.equal(playerView(g, 'p2').awakening, false);
});
test('day-vote Hunter remains awake; declining a shot is supported', () => {
  let g = vote(setup(), 'p3');
  assertAwakeAndSecret(g);
  g = apply(g, { type: 'interrupt', none: true });
  assertAwakeAndSecret(g);
  assert.equal(g.pending.length, 1);
  g = wake(g);
  assert.equal(g.day, 1);
  assert.equal(g.phase, 'day');
});
test('night Hunter can shoot a second Hunter without ever putting the village back to sleep', () => {
  let g = setup(['wolf', 'hunter', 'seer', 'villager', 'villager']);
  // The narrator correction API supports unusual/house-rule duplicates; normal compositions stay unique.
  g = apply(g, { type: 'correct', id: 'p3', role: 'hunter' });
  g = night(g, { wolf: { targets: ['p1'] } });
  assertAwakeAndSecret(g);
  g = apply(g, { type: 'interrupt', targets: ['p3'] });
  assertAwakeAndSecret(g);
  assert.equal(g.interrupts[0].id, 'p3');
  assert.equal(detectVictory(g), null);
  g = apply(g, { type: 'interrupt', targets: ['p0'] });
  assertAwakeAndSecret(g);
  assert.deepEqual(
    g.pending.map((d) => d.id),
    ['p1', 'p3', 'p0'],
  );
  assert.equal(detectVictory(g)?.camp, 'Le Village');
  assert.throws(() => apply(g, { type: 'win' }));
  g = wake(g);
  g = apply(g, { type: 'win' });
  assert.equal(g.winner?.camp, 'Le Village');
});
test('multiple nocturnal deaths, a Hunter shot and lovers resolve before the victory/reveal', () => {
  let g = night(setup(['wolf', 'hunter', 'cupid', 'witch', 'villager', 'villager']), {
    cupid: { targets: ['p0', 'p5'] },
    wolf: { targets: ['p1'] },
    witch: { targets: ['p4'] },
  });
  assertAwakeAndSecret(g);
  assert.deepEqual(
    g.pending.map((d) => d.id),
    ['p1', 'p4'],
  );
  g = apply(g, { type: 'interrupt', targets: ['p0'] });
  assertAwakeAndSecret(g);
  assert.deepEqual(
    g.pending.map((d) => d.id),
    ['p1', 'p4', 'p0', 'p5'],
  );
  assert.equal(g.pending[3].linked, 'p0');
  assert.equal(detectVictory(g)?.camp, 'Le Village');
  g = wake(g);
  g = apply(g, { type: 'win' });
  assert.equal(g.winner?.camp, 'Le Village');
});
test('Hunter shooting the Ancien still strips village powers and resolves the graced Idiot', () => {
  let g = setup(['wolf', 'hunter', 'elder', 'idiot', 'seer']);
  g = wake(vote(g, 'p3'));
  g = night(g, { wolf: { targets: ['p1'] } });
  assertAwakeAndSecret(g);
  g = apply(g, { type: 'interrupt', targets: ['p2'] });
  assert.equal(g.players[3].alive, false);
  assert.equal(g.players[4].power, false);
  assert.deepEqual(
    g.pending.map((d) => d.id),
    ['p1', 'p2', 'p3'],
  );
  assert.equal(playerView(g, 'p0').phase, 'day');
  assert.equal(g.interrupts.length, 0);
});
test('ordinary night resolution is still asleep and does not leak pending deaths', () => {
  const g = night(setup(), { wolf: { targets: ['p4'] } });
  const v = playerView(g, 'p4');
  assert.equal(v.phase, 'night');
  assert.equal(v.awakening, false);
  assert.equal(v.me.alive, true);
  assert.equal(v.reveal, null);
});
test('27 complete role definitions and recommended compositions for 5 through 20 players', () => {
  assert.equal(roleIds.length, 27);
  for (const id of roleIds)
    for (const key of ['power', 'limits', 'interactions', 'goal', 'timing'] as const)
      assert.ok(ROLES[id][key].length > 15);
  for (let n = 5; n <= 20; n++) {
    for (const random of [false, true]) {
      const c = recommended(n, random);
      assert.equal(
        Object.values(c).reduce((a, b) => a + (b ?? 0), 0),
        n,
      );
      assert.ok(c.wolf);
      assert.equal(assessBalance(c, n).verdict, 'balanced');
      assert.deepEqual(assessBalance(c, n).locked, []);
    }
  }
});
test('configuration enforces exact counts, pairing, unique reserves and seat confirmation', () => {
  let g = newRoom('ABC234', 5);
  assert.ok(configErrors(g).length);
  g.players = Array.from({ length: 5 }, (_, i) => player(`p${i}`, String(i)));
  g.config.seatsConfirmed = true;
  assert.equal(configErrors(g).length, 0);
  g.config.counts = { wolf: 1, sisters: 1, witch: 1, hunter: 1, thief: 1 };
  assert.ok(configErrors(g).some((x) => x.includes('deux cartes')));
  g.config.counts = { wolf: 1, witch: 1, seer: 1, hunter: 1, thief: 1 };
  g.config.counts.seer = 2;
  assert.ok(configErrors(g).some((x) => x.includes('unique')));
  assert.throws(() => apply(g, { type: 'start' }));
});
test('Cupidon causes a single immediate linked death and hunter chains are resolved before victory', () => {
  let g = night(setup(), { cupid: { targets: ['p2', 'p3'] }, wolf: { targets: ['p2'] } });
  assert.deepEqual(
    g.pending.map((d) => d.id),
    ['p2', 'p3'],
  );
  assert.equal(g.pending[1].linked, 'p2');
  assert.equal(g.interrupts[0].kind, 'hunter');
  assert.equal(detectVictory(g), null);
  const privateView = playerView(g, 'p4');
  assert.equal(privateView.players[2].alive, true);
  assert.equal(privateView.players[2].role, null);
  assert.equal(privateView.reveal, null);
  g = apply(g, { type: 'interrupt', targets: ['p0'] });
  assert.equal(detectVictory(g)?.camp, 'Le Village');
  assert.throws(() => apply(g, { type: 'win' }));
  g = wake(g);
  g = apply(g, { type: 'win' });
  assert.equal(g.phase, 'end');
});
test('witch supports no potion, life only, death only, both; spent potions are persistent', () => {
  for (const mode of ['none', 'life', 'death', 'both']) {
    let g = night(setup(['wolf', 'witch', 'seer', 'villager', 'villager']), {
      wolf: { targets: ['p3'] },
      witch:
        mode === 'none'
          ? { none: true }
          : {
              life: ['life', 'both'].includes(mode),
              targets: ['death', 'both'].includes(mode) ? ['p4'] : [],
            },
    });
    assert.equal(g.players[3].alive, ['life', 'both'].includes(mode));
    assert.equal(g.players[4].alive, !['death', 'both'].includes(mode));
    assert.equal(g.potions.life, !['life', 'both'].includes(mode));
    assert.equal(g.potions.death, !['death', 'both'].includes(mode));
    g = wake(g);
    const restored = JSON.parse(JSON.stringify(g));
    assert.deepEqual(restored.potions, g.potions);
  }
});
test('witch dual-potion variant is enforced and potion cannot be used twice', () => {
  let g = setup(['wolf', 'witch', 'seer', 'villager', 'villager']);
  g.config.variants.doublePotion = false;
  assert.throws(
    () => night(g, { wolf: { targets: ['p3'] }, witch: { life: true, targets: ['p4'] } }),
    /deux potions/,
  );
  g = night(g, { wolf: { targets: ['p3'] }, witch: { life: true, targets: [] } });
  g = wake(g);
  assert.throws(
    () => night(g, { wolf: { targets: ['p3'] }, witch: { life: true, targets: [] } }),
    /déjà utilisée/,
  );
});
test('Salvateur blocks wolf attacks and repeated protection is configurable', () => {
  let g = night(setup(['wolf', 'protector', 'seer', 'villager', 'villager']), {
    protector: { targets: ['p3'] },
    wolf: { targets: ['p3'] },
  });
  assert.equal(g.pending.length, 0);
  g = wake(g);
  assert.throws(() => night(g, { protector: { targets: ['p3'] } }), /nuit précédente/);
  g.config.variants.repeatProtection = true;
  g = night(g, { protector: { targets: ['p3'] }, wolf: { targets: ['p3'] } });
  assert.equal(g.pending.length, 0);
});
test('one charm per night, no self/repeat charm, cumulative list and piper victory', () => {
  let g = setup(['wolf', 'piper', 'seer', 'villager', 'villager']);
  assert.throws(() => night(g, { piper: { targets: ['p2', 'p3'] } }), /1 joueur/);
  assert.throws(() => night(g, { piper: { targets: ['p1'] } }), /autre joueur/);
  g = wake(night(g, { piper: { targets: ['p0'] } }));
  assert.throws(() => night(g, { piper: { targets: ['p0'] } }), /déjà charmé/);
  for (const id of ['p2', 'p3', 'p4']) g = wake(night(g, { piper: { targets: [id] } }));
  assert.equal(g.players.filter((p) => p.charmed).length, 4);
  assert.equal(detectVictory(g)?.camp, 'Le Joueur de Flûte');
  g = apply(g, { type: 'win' });
  assert.equal(g.winner?.ids[0], 'p1');
});
test('opposing lovers, White Wolf and Angel have distinct victory conditions', () => {
  let g = setup(['wolf', 'cupid', 'seer', 'villager', 'villager']);
  g.lovers = ['p0', 'p3'];
  for (const id of ['p1', 'p2', 'p4']) kill(g, id, 'vote');
  g.phase = 'resolution';
  g = wake(g);
  assert.equal(detectVictory(g)?.camp, 'Les Amoureux');
  g = setup(['wolf', 'whitewolf', 'seer', 'villager', 'villager']);
  for (const id of ['p0', 'p2', 'p3', 'p4']) kill(g, id, 'vote');
  g.phase = 'resolution';
  g = wake(g);
  assert.equal(detectVictory(g)?.camp, 'Le Loup Blanc');
  g = vote(setup(['wolf', 'angel', 'seer', 'villager', 'villager']), 'p1');
  assert.equal(detectVictory(g)?.camp, 'L’Ange');
  g = wake(vote(setup(['wolf', 'angel', 'seer', 'villager', 'villager']), 'p3'));
  assert.equal(g.players[1].role, 'villager');
  assert.equal(g.players[1].camp, 'village');
});
test('infection is conditional, retains power and does not consume a failed attempt', () => {
  for (const saved of [false, true]) {
    let g = night(setup(['infect', 'witch', 'seer', 'protector', 'villager']), {
      wolf: { targets: ['p2'] },
      infect: { infect: true },
      witch: saved ? { life: true, targets: [] } : { none: true },
    });
    assert.equal(g.players[2].alive, true);
    assert.equal(g.players[2].role, 'seer');
    assert.equal(g.players[2].camp, saved ? 'village' : 'wolves');
    assert.equal(g.infectUsed, !saved);
  }
  let g = night(setup(['infect', 'witch', 'seer', 'protector', 'villager']), {
    protector: { targets: ['p2'] },
    wolf: { targets: ['p2'] },
    infect: { infect: true },
  });
  assert.equal(g.infectUsed, false);
  assert.equal(g.players[2].camp, 'village');
});
test('wild child transforms after model death; fox and bear use living seat neighbors', () => {
  let g = night(setup(['wolf', 'wild', 'fox', 'bear', 'villager', 'villager']), {
    wild: { targets: ['p4'] },
    fox: { targets: ['p5'] },
    wolf: { targets: ['p4'] },
  });
  assert.equal(g.players[1].camp, 'wolves');
  assert.equal(g.players[2].power, true);
  g = wake(g);
  assert.match(g.history.map((e) => e.text).join('\n'), /devient Loup/);
  assert.equal(g.announcement, 'L’Ours ne grogne pas.');
  g = night(g, { fox: { targets: ['p3'] } });
  assert.equal(g.players[2].power, false);
});
test('Ancien resists one effective attack, but Village death strips powers and kills a graced Idiot', () => {
  let g = night(setup(['wolf', 'elder', 'witch', 'idiot', 'hunter']), { wolf: { targets: ['p1'] } });
  assert.equal(g.players[1].alive, true);
  g = wake(g);
  g = night(g, { wolf: { targets: ['p1'] } });
  assert.equal(g.players[1].alive, false);
  assert.equal(g.players[4].power, true);
  g = setup(['wolf', 'elder', 'witch', 'idiot', 'hunter']);
  g = wake(vote(g, 'p3'));
  assert.equal(g.players[3].alive, true);
  assert.equal(g.players[3].graced, true);
  g = vote(g, 'p1');
  assert.equal(g.players[3].alive, false);
  assert.equal(g.players[4].power, false);
  assert.equal(g.interrupts.length, 0);
});
test('Chevalier selects next clockwise wolf and schedules death one night later', () => {
  let g = night(setup(['wolf', 'knight', 'seer', 'wolf', 'villager']), { wolf: { targets: ['p1'] } });
  assert.deepEqual(g.deferred, [{ id: 'p3', due: 2 }]);
  assert.equal(g.players[3].alive, true);
  g = wake(g);
  g = night(g);
  assert.equal(g.players[3].alive, false);
  assert.equal(g.pending[0].reason, 'épée rouillée');
});
test('Scapegoat tie and voting restriction, plus sisters passive timing', () => {
  let g = setup(['wolf', 'scapegoat', 'sisters', 'sisters', 'villager']);
  g = apply(apply(morning(g), { type: 'voteOpen' }), { type: 'vote', mode: 'tie' });
  assert.equal(g.interrupts[0].kind, 'scapegoat');
  g = apply(g, { type: 'interrupt', targets: [] });
  g = wake(g);
  g = wake(night(g));
  assert.deepEqual(g.voters, []);
  assert.throws(() => vote(g, 'p0'), /Aucun joueur/);
  g = apply(g, { type: 'sleep' });
  assert.ok(!g.steps.some((s) => s.role === 'sisters'));
});
test('Voleur swaps private cards and transfers the night call exactly once', () => {
  let g = apply(setup(['wolf', 'thief', 'seer', 'hunter', 'villager']), { type: 'sleep' });
  assert.throws(() => apply(g, { type: 'step', key: 'thief', targets: ['p1'] }));
  g = apply(g, { type: 'step', key: 'thief', targets: ['p2'] });
  assert.equal(playerView(g, 'p1').me.role, 'seer');
  assert.equal(playerView(g, 'p2').me.role, 'thief');
  assert.deepEqual(g.steps[g.cursor].actors, ['p1']);
  assert.equal(g.steps[g.cursor].role, 'seer');
  assert.equal(g.steps.filter((s) => s.role === 'thief').length, 1);
});
test('night steps cannot be skipped silently; rewind restores potions, targets and audit', () => {
  let g = apply(setup(['wolf', 'witch', 'seer', 'villager', 'villager']), { type: 'sleep' });
  assert.throws(() => apply(g, { type: 'step', key: 'seer' }), /Aucun choix/);
  g = apply(g, { type: 'step', key: 'seer', targets: ['p0'] });
  g = apply(g, { type: 'step', key: 'wolf', targets: ['p3'] });
  g = apply(g, { type: 'step', key: 'witch', life: true, targets: [] });
  assert.equal(g.potions.life, false);
  g = apply(g, { type: 'rewind', index: 1 });
  assert.equal(g.wolfTarget, null);
  assert.equal(g.potions.life, true);
  assert.equal(g.steps[g.cursor].role, 'wolf');
  assert.ok(g.history.some((e) => e.label === 'Correction'));
  g = apply(g, { type: 'step', key: 'wolf', targets: ['p4'] });
  g = apply(g, { type: 'undo' });
  assert.equal(g.wolfTarget, null);
  assert.equal(g.steps[g.cursor].role, 'wolf');
});
test('winner calculation handles hostile solitary roles and does not use parity alone', () => {
  let g = morning(setup(['wolf', 'witch', 'piper', 'villager', 'villager']));
  g.players[3].alive = false;
  g.players[4].alive = false;
  assert.equal(detectVictory(g), null);
  g.players[0].alive = false;
  assert.equal(detectVictory(g), null);
  g.players[2].alive = false;
  assert.equal(detectVictory(g)?.camp, 'Le Village');
  g = morning(setup(['wolf', 'witch', 'cupid', 'villager', 'villager']));
  g.lovers = ['p1', 'p0'];
  g.players[1].alive = false;
  g.players[2].alive = false;
  g.players[3].alive = false;
  g.players[4].alive = false;
  assert.equal(detectVictory(g)?.camp, 'Les Loups-Garous');
});
test('complete games with 5 and 10 players can resolve, reveal and replay', () => {
  for (const n of [5, 10]) {
    const roles: RoleId[] = ['wolf', ...Array(n - 1).fill('villager')];
    let g = setup(roles);
    for (let round = 0; round < 20 && !detectVictory(g); round++) {
      g = night(g, { wolf: { targets: [g.players.find((p) => p.alive && !isWolf(p))!.id] } });
      g = wake(g);
      if (detectVictory(g)) break;
      const target = n === 5 ? 'p0' : g.players.find((p) => p.alive && !isWolf(p))!.id;
      g = wake(vote(g, target));
    }
    assert.ok(detectVictory(g));
    const ids = g.players.map((p) => p.id);
    g = apply(g, { type: 'win' });
    assert.equal(g.phase, 'end');
    g = apply(g, { type: 'restart' });
    assert.deepEqual(
      g.players.map((p) => p.id),
      ids,
    );
    assert.ok(g.players.every((p) => !p.role && p.alive));
  }
});
function store() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../drizzle/0001_tough_prism.sql', import.meta.url), 'utf8'));
  const wrapper: LgStore = {
    prepare: (sql) => ({
      bind: (...args: unknown[]) => ({
        first: async <T>() => (db.prepare(sql).get(...(args as any[])) ?? null) as T | null,
        all: async <T>() => ({ results: db.prepare(sql).all(...(args as any[])) as T[] }),
        run: async () => ({
          meta: { changes: Number(db.prepare(sql).run(...(args as any[])).changes) },
        }),
      }),
    }),
  };
  return { db, wrapper };
}
function request(b: any, cookie = '', method = 'POST') {
  const url =
    method === 'GET'
      ? `https://party.test/api/werewolf?code=${b.code}&session=${b.session}`
      : 'https://party.test/api/werewolf';
  return new Request(url, {
    method,
    headers: { 'content-type': 'application/json', origin: 'https://party.test', cookie },
    ...(method === 'POST' ? { body: JSON.stringify(b) } : {}),
  });
}
test('server authentication, private projections, idempotency, recovery, transfer and expiry', async () => {
  const { db, wrapper } = store();
  async function call(b: any, cookie = '', method = 'POST') {
    const res = await handleWerewolf(request(b, cookie, method), wrapper);
    return {
      res,
      data: await res.json(),
      cookie: res.headers.get('set-cookie')?.split(';')[0] ?? cookie,
    };
  }
  let host = await call({ operation: 'create', expected: 5 });
  assert.equal(host.res.status, 201);
  assert.match(host.res.headers.get('set-cookie')!, /HttpOnly/);
  const code = host.data.code,
    pin = host.data.pin;
  assert.match(pin, /^[A-HJ-NP-Z2-9]{12}$/);
  assert.equal((await call({ operation: 'recover', code, pin: '1234' })).res.status, 400);
  const clients = [];
  for (let i = 0; i < 5; i++) {
    const c = await call({ operation: 'join', code, name: `Alice ${i}` });
    assert.equal(c.res.status, 200);
    clients.push(c);
    assert.ok(!('pin' in c.data));
    assert.ok(!('full' in c.data));
  }
  assert.equal((await call({ operation: 'join', code, name: 'alice 0' })).res.status, 409);
  host = await call(host.data, host.cookie, 'GET');
  const command = (action: any, view = host.data) => ({
    operation: 'action',
    code,
    session: view.session,
    revision: view.revision,
    requestId: crypto.randomUUID(),
    action,
  });
  assert.equal(
    (await call(command({ type: 'start' }, clients[0].data), clients[0].cookie)).res.status,
    403,
  );
  host = await call(command({ type: 'config', seatsConfirmed: true }), host.cookie);
  const start = command({ type: 'start' });
  host = await call(start, host.cookie);
  assert.equal(host.data.phase, 'discovery');
  assert.equal(
    (await call(command({ type: 'remove', id: clients[0].data.you }), host.cookie)).res.status,
    400,
  );
  const rev = host.data.revision;
  const again = await call(start, host.cookie);
  assert.equal(again.data.revision, rev);
  assert.deepEqual(
    again.data.full.map((p: any) => p.role),
    host.data.full.map((p: any) => p.role),
  );
  const pov = await call(clients[0].data, clients[0].cookie, 'GET');
  assert.ok(pov.data.me.role);
  assert.ok(pov.data.players.every((p: any) => p.role === null));
  for (const secret of ['auth', 'pinHash', 'salt', 'transfers', 'history', 'full', 'config', 'lovers'])
    assert.ok(!(secret in pov.data));
  // One hour asleep: offline is not a revoked seat. Even after losing the
  // browser's room pointer, a matching session cookie restores this seat.
  db.prepare('UPDATE lg_presence SET seen_at=? WHERE session=?')
    .run(Date.now() - 3_700_000, clients[0].data.session);
  assert.ok(!(await call(host.data, host.cookie, 'GET')).data.online.includes(pov.data.you));
  const resumed = await call({ operation: 'join', code, name: 'Alice 0' }, clients[0].cookie);
  assert.equal(resumed.data.session, clients[0].data.session);
  assert.equal(resumed.data.me.role, pov.data.me.role);
  assert.ok(resumed.data.online.includes(pov.data.you));
  assert.equal((await call({ operation: 'join', code, name: 'Alice 0' }, clients[1].cookie)).res.status, 409);
  assert.equal((await call(clients[0].data, '', 'GET')).data.missingCookie, true);
  const old = { operation:'acknowledge', code, session: pov.data.session,
    requestId: crypto.randomUUID(), dealId: 'earlier-deal' };
  assert.equal((await call(old, clients[0].cookie)).res.status, 409);
  assert.equal((await call(clients[0].data, clients[0].cookie, 'GET')).data.me.read, false);
  const forged = await call(
    { ...clients[0].data, session: host.data.session },
    clients[0].cookie,
    'GET',
  );
  assert.equal(forged.res.status, 401);
  const recovered = await call({ operation: 'recover', code, pin });
  assert.equal(recovered.res.status, 200);
  assert.deepEqual(recovered.data.full, host.data.full);
  assert.equal((await call(host.data, host.cookie, 'GET')).res.status, 401);
  host = recovered;
  const transfer = command({ type: 'transfer', id: clients[0].data.you });
  host = await call(transfer, host.cookie);
  const moved = await call({ operation: 'join', code, name: 'Alice 0' });
  assert.equal(moved.res.status, 200);
  assert.equal(moved.data.you, clients[0].data.you);
  assert.equal(moved.data.me.role, pov.data.me.role);
  assert.equal((await call(clients[0].data, clients[0].cookie, 'GET')).res.status, 401);
  const same = await call(moved.data, moved.cookie, 'GET');
  assert.equal(same.data.me.role, moved.data.me.role);
  const bad = request({ operation: 'create', expected: 5 });
  bad.headers.set('origin', 'https://evil.test');
  assert.equal((await handleWerewolf(bad, wrapper)).status, 403);
  const wrong = {
    operation: 'recover',
    code,
    pin: pin === 'AAAAAAAAAAAA' ? 'BBBBBBBBBBBB' : 'AAAAAAAAAAAA',
    browser: '1'.repeat(32),
  };
  for (let i = 0; i < 5; i++) assert.equal((await call(wrong)).res.status, 403);
  assert.equal((await call(wrong)).res.status, 429);
  assert.equal(
    (await call({ ...wrong, browser: '2'.repeat(32), pin: pin.match(/.{4}/g).join('-').toLowerCase() }))
      .res.status,
    200,
  );
  db.prepare('UPDATE lg_rooms SET updated_at=?').run(Date.now() - 8 * 86400000);
  assert.equal((await call(moved.data, moved.cookie, 'GET')).res.status, 404);
  db.close();
});

// Real Request/Response and SQLite boundaries, with independent client credentials.
test('5 and 10 authenticated clients complete a game; 20 simultaneous card confirmations merge safely', async () => {
  for (const count of [5, 10, 20]) {
    const { db, wrapper } = store();
    type Client = { data: any; cookie: string };
    async function call(b: any, cookie = '', method = 'POST'): Promise<Client> {
      const res = await handleWerewolf(request(b, cookie, method), wrapper);
      const data = await res.json();
      assert.ok(res.ok, `${res.status}: ${JSON.stringify(data)}`);
      return { data, cookie: res.headers.get('set-cookie')?.split(';')[0] ?? cookie };
    }
    let host = await call({ operation: 'create', expected: count });
    const code = host.data.code;
    const clients: Client[] = [];
    for (let i = 0; i < count; i++)
      clients.push(await call({ operation: 'join', code, name: `Participant ${i + 1}` }));
    async function act(action: any) {
      host = await call(host.data, host.cookie, 'GET');
      host = await call(
        {
          operation: 'action',
          code,
          session: host.data.session,
          revision: host.data.revision,
          requestId: crypto.randomUUID(),
          action,
        },
        host.cookie,
      );
    }
    await act({
      type: 'config',
      counts: { wolf: count === 5 ? 1 : 2, villager: count - (count === 5 ? 1 : 2) },
      seatsConfirmed: true,
    });
    await act({ type: 'start' });
    const assigned = host.data.full.map((p: any) => ({ id: p.id, role: p.role }));
    const stale = host.data.revision;
    await Promise.all(
      clients.map((c) =>
        call(
          {
            operation: 'acknowledge',
            code,
            session: c.data.session,
            revision: stale,
            requestId: crypto.randomUUID(),
          },
          c.cookie,
        ),
      ),
    );
    host = await call(host.data, host.cookie, 'GET');
    assert.ok(host.data.full.every((p: any) => p.read));
    assert.deepEqual(
      host.data.full.map((p: any) => ({ id: p.id, role: p.role })),
      assigned,
    );
    if (count === 20) {
      db.close();
      continue;
    }
    let rounds = 0;
    while (!host.data.victory) {
      assert.ok(rounds++ < 20);
      await act({ type: 'sleep' });
      const victim = host.data.full.find((p: any) => p.alive && p.camp === 'village');
      await act({ type: 'step', key: 'wolf', targets: [victim.id] });
      await act({ type: 'resolveNight' });
      const privateState = await call(clients[0].data, clients[0].cookie, 'GET');
      assert.equal(privateState.data.reveal, null);
      assert.equal(privateState.data.players.find((p: any) => p.id === victim.id).role, null);
      await act({ type: 'reveal' });
      await act({ type: 'wake' });
      if (host.data.victory) break;
      const condemned = host.data.full.find(
        (p: any) => p.alive && p.camp === (count === 5 ? 'wolves' : 'village'),
      );
      await act({ type: 'voteOpen' });
      await act({ type: 'vote', mode: 'eliminate', id: condemned.id });
      await act({ type: 'reveal' });
      await act({ type: 'wake' });
    }
    assert.equal(host.data.victory.camp, count === 5 ? 'Le Village' : 'Les Loups-Garous');
    await act({ type: 'win' });
    for (const c of clients) {
      const end = await call(c.data, c.cookie, 'GET');
      assert.equal(end.data.phase, 'end');
      assert.equal(end.data.final.players.length, count);
      assert.ok(!('full' in end.data));
    }
    await act({ type: 'restart' });
    assert.equal(host.data.code, code);
    assert.ok(host.data.full.every((p: any) => !p.role && p.alive && !p.read));
    db.close();
  }
});

test('night victory waits for pending attacks: a charmer killed that night cannot win early', () => {
  let g = setup(['wolf', 'piper', 'seer', 'villager', 'villager']);
  for (const id of ['p0', 'p2', 'p3']) g.players.find((p) => p.id === id)!.charmed = true;
  g = apply(g, { type: 'sleep' });
  while (g.steps[g.cursor]) {
    const s = g.steps[g.cursor];
    g = apply(g, {
      type: 'step',
      key: s.key,
      ...(s.role === 'wolf'
        ? { targets: ['p1'] }
        : s.role === 'piper'
          ? { targets: ['p4'] }
          : { none: true }),
    });
  }
  assert.equal(detectVictory(g), null);
  assert.throws(() => apply(g, { type: 'win' }));
  g = apply(g, { type: 'resolveNight' });
  assert.equal(g.players[1].alive, false);
  assert.notEqual(detectVictory(g)?.camp, 'Le Joueur de Flûte');
});

test('Cupid signal is private, explicit, repeatable after cooldown and expires', () => {
  let g = apply(setup(), { type: 'sleep' });
  assert.throws(() => apply(g, { type: 'notifyLovers' }));
  g = apply(g, { type: 'step', key: 'cupid', targets: ['p1', 'p4'] });
  assert.equal(playerView(g, 'p1').loversSignal, null);
  g = apply(g, { type: 'notifyLovers' });
  const signal = g.loversSignal!;
  for (const id of ['p1', 'p4'])
    assert.deepEqual(playerView(g, id).loversSignal, { id: signal.id, at: signal.at });
  for (const id of ['p0', 'p2', 'p3']) assert.equal(playerView(g, id).loversSignal, null);
  assert.equal('targets' in playerView(g, 'p1').loversSignal!, false);
  assert.throws(() => apply(g, { type: 'notifyLovers' }));
  g.loversSignal!.at -= 6000;
  g = apply(g, { type: 'notifyLovers' });
  assert.notEqual(g.loversSignal!.id, signal.id);
  g.loversSignal!.at -= 31000;
  assert.equal(playerView(g, 'p1').loversSignal, null);
  g = apply(g, { type: 'notifyLovers' });
  const changed = structuredClone(g);
  changed.lovers = ['p1', 'p3'];
  assert.equal(playerView(changed, 'p1').loversSignal, null);
  const day = structuredClone(g);
  day.phase = 'day';
  assert.equal(playerView(day, 'p1').loversSignal, null);
  assert.throws(() => apply(day, { type: 'notifyLovers' }));
  g.players[1].alive = false;
  assert.throws(() => apply(g, { type: 'notifyLovers' }));
  const old = structuredClone(g);
  delete old.loversSignal;
  assert.equal(playerView(old, 'p4').loversSignal, null);
});

for (const count of [15, 18]) {
  test(`Ange au premier vote et suivi des appels à ${count} joueurs`, () => {
    const roles: RoleId[] = ['angel', 'seer', 'witch', 'wolf', 'wolf', 'wolf'];
    while (roles.length < count) roles.push('villager');
    let g = wake(night(setup(roles)));
    g = vote(g, 'p0');
    assert.match(narratorView(g).victory?.reason ?? '', /Joueur 0.*premier vote/);
    assert.equal(playerView(g, 'p1').reveal, null);
    g = wake(g);
    assert.equal(narratorView(g).victory?.camp, 'L’Ange');
  });
}

test('infected Angel belongs only to wolves and survives first vote as a wolf', () => {
  let g = wake(
    night(setup(['wolf', 'infect', 'angel', 'villager', 'villager']), {
      wolf: { targets: ['p2'] },
      infect: { infect: true },
    }),
  );
  g = wake(vote(g, 'p0'));
  assert.equal(g.players[2].camp, 'wolves');
  g = wake(vote(g, 'p1'));
  g = wake(vote(g, 'p2'));
  assert.equal(detectVictory(g)?.camp, 'Le Village');
  assert.ok(!detectVictory(g)!.ids.includes('p2'));
});
test('custom calls must respect seer and fox before the pack', () => {
  for (const r of ['seer', 'fox'] as const) {
    const g = setup();
    const order = g.config.order.filter((x) => x !== r);
    order.push(r);
    g.config.order = order;
    assert.ok(configErrors(g).some((e) => e.includes(ROLES[r].name)));
  }
});
test('poison fires hunter, empty potions and dead actors skip their calls, fox can pass', () => {
  let g = night(setup(['wolf', 'witch', 'hunter', 'fox', 'seer', 'infect']), {
    witch: { targets: ['p2'] },
  });
  assert.equal(g.interrupts[0]?.id, 'p2');
  g = wake(g);
  g.potions = { life: false, death: false };
  g.players[4].alive = false;
  g.players[5].alive = false;
  g = apply(g, { type: 'sleep' });
  assert.ok(!g.steps.some((s) => ['witch', 'seer'].includes(s.role)));
  g = apply(g, { type: 'step', key: 'fox', none: true });
  g = apply(g, { type: 'step', key: 'wolf', targets: ['p3'] });
  assert.equal(g.steps[g.cursor], undefined);
});
test('final wolf and villager die together, restart clears powers and ties can be resolved', () => {
  let g = setup(['wolf', 'hunter', 'witch', 'seer', 'villager']);
  g = apply(morning(g), { type: 'voteOpen' });
  assert.throws(() => apply(g, { type: 'vote', mode: 'tie' }));
  g = wake(apply(g, { type: 'vote', mode: 'none' }));
  for (const p of g.players.slice(2)) p.alive = false;
  g = vote(g, 'p1');
  g = apply(g, { type: 'interrupt', targets: ['p0'] });
  g = wake(g);
  assert.equal(detectVictory(g)?.camp, 'Aucun survivant');
  g = apply(g, { type: 'win' });
  g = apply(g, { type: 'restart' });
  assert.equal(g.thiefDone, false);
  assert.equal(g.infectUsed, false);
  assert.deepEqual(g.lovers, []);
  assert.ok(g.players.every((p) => p.alive && !p.role));
});

test('nightly thief acts first, passes the card twice and may keep it', () => {
  let g = setup(['wolf', 'thief', 'seer', 'hunter', 'villager']);
  for (const [actor, target] of [
    ['p1', 'p2'],
    ['p2', 'p3'],
    ['p3', ''],
    ['p3', 'p1'],
  ]) {
    g = apply(g, { type: 'sleep' });
    assert.equal(g.steps[0].role, 'thief');
    assert.deepEqual(g.steps[0].actors, [actor]);
    g = apply(g, { type: 'step', key: 'thief', ...(target ? { targets: [target] } : { none: true }) });
    while (g.steps[g.cursor]) {
      const step = g.steps[g.cursor];
      assert.notEqual(step.role, 'thief');
      g = apply(g, { type: 'step', key: step.key, none: true });
    }
    g = wake(apply(g, { type: 'resolveNight' }));
  }
});

// ---- Version 13 : nouveaux rôles ----
test('Marionnettiste: first pack attack destroys the puppet, mute is announced, second attack kills', () => {
  let g = setup(['wolf', 'puppeteer', 'seer', 'villager', 'villager']);
  g = night(g, { wolf: { targets: ['p1'] } });
  assert.equal(g.pending.length, 0);
  assert.equal(g.players[1].alive, true);
  assert.equal(g.players[1].mute, true);
  g = wake(g);
  assert.match(g.announcement, /marionnette de Joueur 1/);
  assert.equal(publicView(g).players[1].mute, true);
  g = night(g, { wolf: { targets: ['p1'] } });
  assert.equal(g.players[1].alive, false);
  // poison kills directly
  let h = setup(['wolf', 'puppeteer', 'witch', 'villager', 'villager']);
  h = night(h, { wolf: { targets: ['p3'] }, witch: { targets: ['p1'] } });
  assert.equal(h.players[1].alive, false);
  // a witch save leaves the puppet intact
  let k = setup(['wolf', 'puppeteer', 'witch', 'villager', 'villager']);
  k = night(k, { wolf: { targets: ['p1'] }, witch: { life: true, targets: [] } });
  assert.equal(k.players[1].mute, false);
  assert.equal(k.players[1].elderHits, 0);
});
test('Colosse: killed by the pack, takes a wolf with him, or dies alone on a villager', () => {
  let g = setup(['wolf', 'colossus', 'seer', 'villager', 'wolf', 'villager']);
  g = night(g, { wolf: { targets: ['p1'] } });
  assert.equal(narratorView(g).interrupt?.kind, 'colossus');
  assert.equal(playerView(g, 'p2').awakening, true);
  g = apply(g, { type: 'interrupt', targets: ['p4'] });
  assert.deepEqual(
    g.pending.map((d) => d.id),
    ['p1', 'p4'],
  );
  assert.equal(g.pending[1].reason, 'emporté par le Colosse');
  let h = setup(['wolf', 'colossus', 'seer', 'villager', 'wolf', 'villager']);
  h = night(h, { wolf: { targets: ['p1'] } });
  h = apply(h, { type: 'interrupt', targets: ['p3'] });
  assert.deepEqual(
    h.pending.map((d) => d.id),
    ['p1'],
  );
  assert.equal(h.players[3].alive, true);
  let v = setup(['wolf', 'colossus', 'seer', 'villager', 'wolf', 'villager']);
  v = vote(v, 'p1');
  assert.equal(v.interrupts.length, 0);
});
test('Singe Savant: chain on villagers, dies on wolf or wild child, becomes villager on an active solo', () => {
  const roles: RoleId[] = [
    'wolf',
    'monkey',
    'seer',
    'villager',
    'wild',
    'angel',
    'hunter',
    'witch',
    'villager',
    'villager',
  ];
  let g = night(setup(roles), { monkey: { targets: ['p2', 'p3', 'p0'] } });
  assert.equal(g.players[1].alive, false);
  assert.equal(g.pending[0].reason, 'curiosité du Singe Savant');
  assert.throws(() => night(setup(roles), { monkey: { targets: ['p0', 'p2'] } }), /chaîne s’arrête/);
  let w = night(setup(roles), { monkey: { targets: ['p4'] } });
  assert.equal(w.players[1].alive, false);
  let a = night(setup(roles), { monkey: { targets: ['p2', 'p5'] } });
  assert.equal(a.players[1].alive, true);
  assert.equal(a.players[1].role, 'villager');
  // once used, no more calls
  let u = night(setup(roles), { monkey: { targets: ['p2'] } });
  u = wake(u);
  u = apply(u, { type: 'sleep' });
  assert.ok(!u.steps.some((s) => s.role === 'monkey'));
  // passing keeps the power
  let p = night(setup(roles));
  p = wake(p);
  p = apply(p, { type: 'sleep' });
  assert.ok(p.steps.some((s) => s.role === 'monkey'));
  // an Angel already turned villager counts as village
  const angel = player('x', 'x');
  angel.role = 'villager';
  angel.camp = 'village';
  assert.equal(monkeyVerdict(angel), 'village');
});
test('Juge Bègue: one immediate second vote after an elimination, never twice', () => {
  let g = setup(['wolf', 'judge', 'seer', 'villager', 'villager', 'villager', 'wolf', 'hunter']);
  assert.throws(() => apply(g, { type: 'judge' }));
  g = vote(g, 'p3');
  assert.equal(narratorView(g).judgeAvailable, true);
  g = apply(g, { type: 'reveal' });
  g = apply(g, { type: 'judge' });
  assert.equal(g.phase, 'vote');
  assert.equal(publicView(g).secondVote, true);
  g = apply(g, { type: 'vote', mode: 'eliminate', id: 'p4' });
  assert.equal(narratorView(g).judgeAvailable, false);
  g = wake(g);
  assert.throws(() => apply(g, { type: 'judge' }));
  // no elimination -> no signal
  let h = setup(['wolf', 'judge', 'seer', 'villager', 'villager', 'villager', 'wolf', 'hunter']);
  h = apply(apply(morning(h), { type: 'voteOpen' }), { type: 'vote', mode: 'none' });
  assert.throws(() => apply(h, { type: 'judge' }));
  // Hunter shot must be resolved first
  let k = setup(['wolf', 'judge', 'seer', 'villager', 'villager', 'villager', 'wolf', 'hunter']);
  k = vote(k, 'p7');
  assert.throws(() => apply(k, { type: 'judge' }), /conséquences/);
});
test('Servante Dévouée: takes the voted role secretly, changes camp on a wolf, steals the Hunter shot', () => {
  let g = setup(['wolf', 'servant', 'seer', 'villager', 'villager', 'wolf', 'hunter', 'villager']);
  g = vote(g, 'p0');
  assert.equal(narratorView(g).servantAvailable, true);
  g = apply(g, { type: 'servant' });
  assert.equal(g.players[1].role, 'wolf');
  assert.equal(g.players[1].camp, 'wolves');
  assert.equal(isWolf(g.players[1]), true);
  g = apply(g, { type: 'reveal' });
  const shown = playerView(g, 'p2').reveal!.deaths[0];
  assert.equal(shown.role, null);
  assert.equal(shown.takenBy, 'Joueur 1');
  assert.equal(g.players[0].publicRole, null);
  let h = setup(['wolf', 'servant', 'seer', 'villager', 'villager', 'wolf', 'hunter', 'villager']);
  h = vote(h, 'p6');
  assert.equal(h.interrupts.length, 1);
  h = apply(h, { type: 'servant' });
  assert.equal(h.interrupts.length, 0);
  assert.equal(h.players[1].role, 'hunter');
  h = wake(h);
  assert.throws(() => apply(h, { type: 'servant' }));
  // not after a night death
  let n = night(
    setup(['wolf', 'servant', 'seer', 'villager', 'villager', 'wolf', 'hunter', 'villager']),
    { wolf: { targets: ['p3'] } },
  );
  assert.throws(() => apply(n, { type: 'servant' }));
});
test('Comédien: 3 reserved roles, one per night, borrowed call placed in order, then simple villager', () => {
  const roles: RoleId[] = [
    'wolf',
    'actor',
    'hunter',
    'villager',
    'villager',
    'wolf',
    'villager',
    'villager',
    'villager',
    'villager',
  ];
  let g = newRoom('ABC234', 10);
  g.players = roles.map((r, i) => player(`p${i}`, `Joueur ${i}`));
  g.config.counts = { wolf: 2, actor: 1, hunter: 1, villager: 6 };
  g.config.seatsConfirmed = true;
  assert.ok(configErrors(g).some((e) => /Comédien/.test(e)));
  g = apply(g, { type: 'config', actorRoles: ['seer', 'witch', 'hunter'] });
  assert.ok(configErrors(g).some((e) => /ne peut pas/.test(e)));
  g = apply(g, { type: 'config', actorRoles: ['seer', 'witch', 'monkey'] });
  assert.deepEqual(configErrors(g), []);
  g = apply(g, { type: 'start' });
  g.players.forEach((p, i) => {
    p.role = roles[i];
    p.originalRole = roles[i];
    p.camp = ROLES[roles[i]].camp;
    p.read = true;
  });
  g = apply(g, { type: 'sleep' });
  assert.equal(g.steps[0].role, 'actor');
  g = apply(g, { type: 'step', key: 'actor', role: 'seer' });
  assert.deepEqual(
    g.steps.map((s) => s.key),
    ['actor', 'actor-seer', 'wolf'],
  );
  g = apply(g, { type: 'step', key: 'actor-seer', targets: ['p0'] });
  assert.match(g.history.at(-1)!.text, /Loup-Garou/);
  g = apply(g, { type: 'step', key: 'wolf', targets: ['p3'] });
  g = apply(g, { type: 'resolveNight' });
  g = wake(g);
  assert.deepEqual(narratorView(g).actorCards, ['witch', 'monkey']);
  g = apply(g, { type: 'sleep' });
  assert.throws(() => apply(g, { type: 'step', key: 'actor', role: 'seer' }), /plus disponible/);
  g = apply(g, { type: 'step', key: 'actor', role: 'witch' });
  assert.ok(g.steps.some((s) => s.key === 'actor-witch'));
  g = apply(g, { type: 'step', key: 'wolf', targets: ['p4'] });
  g = apply(g, { type: 'step', key: 'actor-witch', life: true, targets: [] });
  g = apply(g, { type: 'resolveNight' });
  assert.equal(g.players[4].alive, true);
  g = wake(g);
  g = apply(g, { type: 'sleep' });
  g = apply(g, { type: 'step', key: 'actor', none: true });
  g = apply(g, { type: 'step', key: 'wolf', none: true });
  g = apply(g, { type: 'resolveNight' });
  g = wake(g);
  assert.equal(g.players[1].role, 'villager');
  g = apply(g, { type: 'sleep' });
  assert.ok(!g.steps.some((s) => s.role === 'actor'));
});
test('rooms saved by version 12 gain the new calls in a valid order', () => {
  const g = newRoom('ABC234', 8);
  g.config.order = [
    'thief',
    'cupid',
    'wild',
    'sisters',
    'protector',
    'seer',
    'fox',
    'wolf',
    'infect',
    'whitewolf',
    'witch',
    'piper',
  ];
  upgrade(g);
  assert.equal(g.config.order.length, 14);
  assert.equal(g.config.order[1], 'actor');
  assert.ok(g.config.order.indexOf('monkey') < g.config.order.indexOf('wolf'));
});
test('balance strip: recommended compositions stay readable, extremes are flagged', async () => {
  const { assessBalance } = await import('../lib/werewolf/roles');
  for (let n = 8; n <= 20; n++)
    assert.match(assessBalance(recommended(n), n).verdict, /balanced|slight/, `n=${n}`);
  assert.match(assessBalance({ wolf: 4, villager: 4 }, 8).verdict, /wolves/);
  assert.match(
    assessBalance(
      { wolf: 1, seer: 1, witch: 1, protector: 1, hunter: 1, elder: 1, fox: 1, villager: 3 },
      10,
    ).verdict,
    /village/,
  );
  assert.equal(assessBalance({ villager: 5 }, 5).label, 'Composition impossible');
  assert.deepEqual(assessBalance({ wolf: 1, actor: 1, villager: 3 }, 5).locked, ['actor']);
});
test('Comédien mode libre : tous les rôles débloqués et absents de la table, cadenas sous le minimum', () => {
  const roles: RoleId[] = [
    'wolf',
    'actor',
    'seer',
    'villager',
    'villager',
    'wolf',
    'villager',
    'villager',
    'villager',
    'villager',
  ];
  let g = newRoom('ABC234', 10);
  g.players = roles.map((r, i) => player(`p${i}`, `Joueur ${i}`));
  g.config.counts = { wolf: 2, actor: 1, seer: 1, villager: 6 };
  g.config.seatsConfirmed = true;
  g = apply(g, { type: 'config', actorMode: 'free' });
  assert.equal(g.config.actorMode, 'free');
  assert.deepEqual(actorPool(g), ['protector', 'fox', 'witch', 'girl', 'bear', 'monkey']);
  assert.deepEqual(configErrors(g), []);
  g = apply(g, { type: 'start' });
  assert.deepEqual(g.actorCards, ['protector', 'fox', 'witch', 'girl', 'bear', 'monkey']);
  let s = newRoom('ABC234', 6);
  s.config.counts = { wolf: 1, actor: 1, seer: 1, witch: 1, villager: 2 };
  s.config.actorMode = 'free';
  assert.deepEqual(actorPool(s), ['protector']);
  assert.ok(configErrors(s).some((e) => /au moins 3 rôles/.test(e)));
  s = apply(s, { type: 'config', actorMode: 'reserved' });
  s.config.actorRoles = ['protector', 'girl', 'bear'];
  assert.ok(configErrors(s).some((e) => /cadenas/.test(e)));
});

test('Nuit 1 obligatoire, Jour 1 au premier réveil, un vote ordinaire par jour', () => {
  let g = setup();
  g.players[0].read = false;
  assert.throws(() => apply(g, { type: 'sleep' }), /découvert/);
  g.players[0].read = true;
  assert.throws(() => apply(g, { type: 'voteOpen' }));
  assert.equal(apply(g, { type: 'day' }).phase, 'night');
  g = wake(night(g));
  assert.equal(g.day, 1);
  g = apply(g, { type: 'voteOpen' });
  g = apply(g, { type: 'voteCancel' });
  g = wake(apply(apply(g, { type: 'voteOpen' }), { type: 'vote', mode: 'none' }));
  assert.throws(() => apply(g, { type: 'voteOpen' }), /terminé/);
  g = wake(night(g));
  assert.equal(g.day, 2);
  assert.equal(apply(g, { type: 'voteOpen' }).phase, 'vote');
});
test('Cupidon : reconnaissance privée avant le prochain appel, y compris après reconnexion', () => {
  let g = apply(setup(), { type: 'sleep' });
  const color = g.ambient.color;
  g = apply(g, { type: 'step', key: 'cupid', targets: ['p1', 'p2'] });
  g = JSON.parse(JSON.stringify(g));
  assert.equal(narratorView(g).step, null);
  assert.equal(g.ambient.color, color);
  assert.throws(() => apply(g, { type: 'step', key: 'wolf', none: true }), /reconnaître/);
  assert.equal(playerView(g, 'p1').loversSignal, null);
  assert.ok(!('loversPending' in playerView(g, 'p1')));
  g = apply(g, { type: 'loversReady' });
  assert.equal(narratorView(g).step?.role, 'wolf');
  assert.throws(() => apply(g, { type: 'notifyLovers' }));
});

test('The four presets can start a room at each supported size, with reserves and legal pairs', () => {
  for (let n = 5; n <= 20; n++) {
    for (const style of ['classic', 'advice', 'random', 'expert'] as const) {
      if (style === 'expert' && n < 8) continue;
      const g = newRoom('ABC234', n);
      g.players = Array.from({ length: n }, (_, i) => player('p' + i, 'Joueur ' + i));
      const cards = makeDeck(style, n, g.config.counts, defaultVariants);
      if (style === 'random' || style === 'expert')
        assert.ok(!sameDeck(cards, g.config.counts), style + ' ' + n);
      const room = apply(g, {
        type: 'config',
        counts: cards,
        actorRoles: cards.actor ? spareRoles(cards, n) : [],
        seatsConfirmed: true,
      });
      const b = assessBalance(cards, n);
      assert.equal(b.label, 'Équilibré', style + ' ' + n);
      assert.deepEqual(b.locked, []);
      assert.deepEqual(configErrors(room), []);
      assert.equal(apply(room, { type: 'start' }).phase, 'discovery');
    }
  }
});
test('Camp estimates account for repeated protection, investigations and changing sides', () => {
  const c = { wolf: 2, seer: 1, protector: 1, witch: 1, villager: 3 };
  assert.ok(
    assessBalance(c, 8, { ...defaultVariants, repeatProtection: true }).index >
      assessBalance(c, 8).index,
  );
  assert.ok(
    assessBalance({ ...c, bear: 1, fox: 1, villager: 1 }, 8).reasons.some((r) =>
      r.includes('recoupent'),
    ),
  );
  const pair = { wolf: 2, infect: 1, wild: 1, villager: 9 };
  assert.ok(assessBalance(pair, 13).index < assessBalance({ ...pair, infect: 0, wolf: 3 }, 13).index);
  assert.ok(!assessBalance({ wolf: 2 }, 8).complete);
});
test('Swap improves the estimate without changing the table size or the original selection', () => {
  const c = { wolf: 1, seer: 1, witch: 1, villager: 5 };
  const s = suggestSwap(c, 8, defaultVariants);
  assert.ok(s);
  assert.equal(s.balance.label, 'Équilibré');
  assert.equal(s.counts.wolf, 2);
  assert.equal(c.wolf, 1);
  assert.equal(suggestSwap({ wolf: 2 }, 8, defaultVariants), undefined);
});

test('single character substitutions and adjacent swaps cannot lead to another new room', () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let n = 0; n < 32; n++) {
    const code = roomCode(new Uint8Array([n, 3, 7, 9, 20]));
    function valid(s: string) {
      return (
        s ===
        roomCode(
          Uint8Array.from(
            s
              .slice(0, 5)
              .split('')
              .map((v) => alphabet.indexOf(v)),
          ),
        )
      );
    }
    for (let i = 0; i < 6; i++) {
      for (const c of alphabet)
        if (c !== code[i]) assert.ok(!valid(code.slice(0, i) + c + code.slice(i + 1)));
      if (i < 5 && code[i] !== code[i + 1])
        assert.ok(!valid(code.slice(0, i) + code[i + 1] + code[i] + code.slice(i + 2)));
    }
  }
});
test('a reservation conflict retries without replacing the existing room', async () => {
  const { db, wrapper } = store();
  const create = () => handleWerewolf(request({ operation: 'create', expected: 5 }), wrapper);
  const a = await (await create()).json();
  const prepare = wrapper.prepare;
  let collision = false;
  wrapper.prepare = (sql) => ({
    bind: (...args: unknown[]) => {
      if (sql.startsWith('INSERT OR IGNORE INTO lg_rooms') && !collision) {
        collision = true;
        args[0] = a.code;
      }
      return prepare(sql).bind(...args);
    },
  });
  const b = await (await create()).json();
  assert.ok(collision);
  assert.notEqual(a.code, b.code);
  assert.equal((db.prepare('SELECT count(*) AS n FROM lg_rooms').get() as any).n, 2);
  assert.ok(
    JSON.parse((db.prepare('SELECT state FROM lg_rooms WHERE code=?').get(a.code) as any).state).auth[
      a.session
    ],
  );
  db.close();
});
test('only host can free one connection and revoke its pending transfer', async () => {
  const { db, wrapper } = store();
  async function send(b: any, cookie = '', method = 'POST') {
    const res = await handleWerewolf(request(b, cookie, method), wrapper);
    return {
      data: await res.json(),
      status: res.status,
      cookie: res.headers.get('set-cookie')?.split(';')[0] ?? cookie,
    };
  }
  let host = await send({ operation: 'create', expected: 5 });
  const code = host.data.code;
  const join = (name: string) => send({ operation: 'join', code, name });
  const a = await join('Alex'),
    b = await join('Alex 2');
  const get = (c: typeof a) => send(c.data, c.cookie, 'GET');
  assert.notEqual(a.data.me.badge, b.data.me.badge);
  const command = (c: typeof a, type: string) =>
    send(
      {
        operation: 'action',
        code,
        session: c.data.session,
        revision: c.data.revision,
        requestId: crypto.randomUUID(),
        action: { type, id: a.data.you },
      },
      c.cookie,
    );
  assert.equal((await command(b, 'remove')).status, 403);
  host = await command(await get(host), 'transfer');
  host = await command(host, 'remove');
  assert.equal(host.status, 200);
  assert.equal(host.data.full.length, 1);
  assert.equal(host.data.full[0].id, b.data.you);
  assert.equal((await get(a)).status, 401);
  assert.equal((await get(b)).status, 200);
  assert.equal(
    JSON.parse((db.prepare('SELECT state FROM lg_rooms').get() as any).state).transfers[a.data.you],
    undefined,
  );
  const replacement = await join('Alex');
  assert.equal(replacement.status, 200);
  assert.notEqual(replacement.data.you, a.data.you);
  assert.notEqual(replacement.data.me.badge, a.data.me.badge);
  assert.equal((await get(a)).status, 401);
  db.close();
});

test('Actor custom trio, conflicting change, and free choice use the actual unassigned powers', () => {
  let g = newRoom('ABC234', 10);
  g.players = Array.from({length:10}, (_,i) => player('p'+i, 'Joueur '+i));
  const counts = { wolf:2, actor:1, villager:7 };
  const initial = spareRoles(counts, 10);
  assert.deepEqual(initial, ['seer','protector','fox']);
  const custom: RoleId[] = ['bear','girl','seer'];
  const changed = { ...counts, seer:1, villager:6 };
  const trio = spareRoles(changed,10,custom);
  assert.deepEqual(trio,['bear','girl','protector']);
  g = apply(g, { type:'config', counts:changed, seatsConfirmed:true,
    actorMode:'reserved', actorRoles:trio });
  assert.deepEqual(apply(g,{type:'start'}).actorCards,trio);
  const free = apply(g,{type:'config', actorMode:'free', actorRoles:[]});
  assert.deepEqual(apply(free,{type:'start'}).actorCards, actorPool(free));
  const invalid = apply(g,{type:'config', actorRoles:custom});
  assert.throws(() => apply(invalid,{type:'start'}),/déjà distribué/);
});

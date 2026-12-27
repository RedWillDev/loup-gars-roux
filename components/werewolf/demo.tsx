'use client';
import { useMemo, useRef, useState } from 'react';
import { RotateCcw, Users, Mic } from 'lucide-react';
import {
  apply,
  newRoom,
  player,
  narratorView,
  playerView,
  type Action,
  type Room,
  type View,
} from '@/lib/werewolf/engine';
import { ROLES } from '@/lib/werewolf/roles';
import { Entrance } from './entrance';
import { WerewolfApp, type RoomApi } from '@/app/loup-garou/page';

/** Offline preview: the real engine runs in the page, with ten fictional players and no server. */
const names = ['Alice', 'Bruno', 'Chloé', 'David', 'Emma', 'Farid', 'Gaëlle', 'Hugo', 'Inès', 'Jules'];
function fresh(): Room {
  const g = newRoom('LUNE42', 10);
  g.players = names.map((n, i) => ({ ...player('p' + i, n), badge: i + 1 }));
  return g;
}

export default function Demo() {
  const [g, setG] = useState<Room>(fresh);
  const [viewer, setViewer] = useState('home');
  const [revision, setRevision] = useState(1);
  const [error, setError] = useState('');
  const [pin, setPin] = useState<string | null>(null);
  const [sure, setSure] = useState(false);
  const ref = useRef(g);
  ref.current = g;
  /** Two taps to start over: the preview's frame may refuse confirm(). */
  function restart() {
    if (!sure) {
      setSure(true);
      setTimeout(() => setSure(false), 3000);
      return;
    }
    setSure(false);
    ref.current = fresh();
    setG(ref.current);
    setViewer('narrator');
    setRevision((v) => v + 1);
  }
  const room = useMemo(
    () =>
      ({
        ...(viewer === 'home' || viewer === 'narrator' ? narratorView(g) : playerView(g, viewer)),
        session: viewer,
        revision,
        online: g.players.map((p) => p.id),
        serverTime: Date.now(),
      }) as View,
    [g, viewer, revision],
  );
  function run(change: (r: Room) => Room) {
    try {
      setError('');
      const next = change(ref.current);
      ref.current = next;
      setG(next);
      setRevision((v) => v + 1);
      return Promise.resolve(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    return Promise.resolve(undefined);
  }
  function readAll() {
    run((r) => {
      const n = structuredClone(r);
      if (n.phase === 'discovery') for (const p of n.players) if (p.alive) p.read = true;
      return n;
    });
  }
  const api = {
    room,
    ready: true,
    saved: null,
    error,
    setError,
    busy: false,
    connected: true,
    pin,
    setPin,
    post: async (data: { operation: string; name: string; expected: number; code: string }) => {
      const next = fresh();
      if (data.operation === 'join') {
        next.code = data.code;
        next.players[0].name = data.name;
        setViewer(next.players[0].id);
      } else {
        if (data.operation === 'create') {
          const template = newRoom('LUNE42', data.expected);
          template.players = Array.from({ length: data.expected }, (_, i) => ({
            ...player('p' + i, names[i] ?? 'Joueur ' + (i + 1)),
            badge: i + 1,
          }));
          setG(template);
          setViewer('narrator');
          return;
        }
        setViewer('narrator');
      }
      setG(next);
    },
    action: (a: Action) => run((r) => apply(r, a)),
    acknowledge: () =>
      run((r) => {
        const n = structuredClone(r);
        const p = n.players.find((p) => p.id === viewer);
        if (p?.alive && n.phase === 'discovery') p.read = true;
        return n;
      }),
    leaveView: () => setViewer('home'),
    retry: null,
    resume: () => undefined,
  } as unknown as RoomApi;
  const dealt = g.phase !== 'lobby' && g.phase !== 'configuration';
  return (
    <>
      <div className="v-demo-bar" role="region" aria-label="Commandes de l’aperçu">
        <strong>Démo</strong>
        <label>
          <span className="sr-only">Voir l’écran de</span>
          {viewer === 'narrator' ? <Mic size={16} /> : <Users size={16} />}
          <select value={viewer} onChange={(e) => setViewer(e.target.value)}>
            <option value="home">Accueil</option>
            <option value="narrator">Narrateur</option>
            {g.players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {dealt && p.role ? ` · ${ROLES[p.role].name}` : ''}
                {p.alive ? '' : ' (mort)'}
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={restart}
          aria-label={sure ? 'Toucher encore pour recommencer' : 'Recommencer l’aperçu'}
        >
          <RotateCcw size={16} />
          {sure && 'Sûr ?'}
        </button>
      </div>
      <div className="v-demo-app">
        {viewer === 'home' ? (
          <Entrance api={api} />
        ) : (
          <WerewolfApp key={viewer} api={api} simulateReads={readAll} />
        )}
      </div>
    </>
  );
}

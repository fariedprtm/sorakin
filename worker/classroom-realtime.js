/**
 * SorakIN. — Real-Time 40–250 Student Phone Classroom Engine
 * Powered by Cloudflare Durable Objects (SQLite Storage + WebSocket Hibernation API)
 * One isolated ClassroomRoom Durable Object per 6-digit classroom code.
 */
import { DurableObject } from 'cloudflare:workers';

const ROOM_TTL_MS = 6 * 60 * 60 * 1000; // Auto-cleanup after 6 hours idle
const MAX_PAYLOAD_BYTES = 131072;

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function defaultBuzzer(code) {
  return {
    roomCode: code,
    qIdx: 0,
    status: 'ready',
    openedAt: 0,
    winner: null,
    lockedOutTeams: [],
    signals: [],
    connected: [],
    verdict: '',
    verdictTone: 'neutral',
    showKey: false,
    updatedAt: Date.now()
  };
}

function sortPlayers(list) {
  const prevOrder = {};
  list.forEach((p, idx) => { prevOrder[p.id] = p.rank || (idx + 1); });
  list.sort((a, b) => ((b.points || 0) - (a.points || 0)) || ((b.correct || 0) - (a.correct || 0)));
  list.forEach((p, idx) => {
    const nr = idx + 1;
    p.climbed = Boolean(prevOrder[p.id] && nr < prevOrder[p.id]);
    p.rank = nr;
  });
  return list;
}

export class ClassroomRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS room_kv (
          k TEXT PRIMARY KEY,
          v TEXT NOT NULL
        )
      `);
    });
  }

  getJson(key, fallback = null) {
    const rows = this.ctx.storage.sql.exec('SELECT v FROM room_kv WHERE k = ?', key).toArray();
    if (!rows.length) return fallback;
    try { return JSON.parse(rows[0].v); } catch { return fallback; }
  }

  putJson(key, value) {
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO room_kv (k, v) VALUES (?, ?)',
      key,
      JSON.stringify(value)
    );
  }

  async touchAlarm() {
    await this.ctx.storage.setAlarm(Date.now() + ROOM_TTL_MS);
  }

  async alarm() {
    const sockets = this.ctx.getWebSockets();
    if (sockets.length > 0) {
      await this.touchAlarm();
      return;
    }
    this.ctx.storage.sql.exec('DELETE FROM room_kv');
    console.log(JSON.stringify({ event: 'classroom_room_cleaned' }));
  }

  getOnlineCounts() {
    const all = this.ctx.getWebSockets();
    let teachers = 0;
    let students = 0;
    for (const ws of all) {
      const tags = this.ctx.getTags(ws) || [];
      if (tags.includes('teacher')) teachers++;
      else students++;
    }
    return { total: all.length, teachers, students };
  }

  getFullSnapshot(fallbackCode = '') {
    const room = this.getJson('room', null);
    const code = room?.code || fallbackCode;
    return {
      exists: Boolean(room),
      room,
      players: this.getJson('players', []),
      records: this.getJson('records', []),
      buzzer: this.getJson('buzzer', defaultBuzzer(code)),
      online: this.getOnlineCounts()
    };
  }

  broadcast(messageObj, excludeWs = null) {
    const raw = JSON.stringify(messageObj);
    const sockets = this.ctx.getWebSockets();
    for (const ws of sockets) {
      if (ws === excludeWs) continue;
      try {
        ws.send(raw);
      } catch {
        try { ws.close(1011, 'Send failed'); } catch {}
      }
    }
  }

  async fetch(request) {
    const url = new URL(request.url);
    const roomCode = (url.searchParams.get('code') || url.pathname.split('/').pop() || '').replace(/[^0-9A-Za-z-]/g, '').slice(0, 16);

    // 1. WebSocket Upgrade (Hibernation API — supports 40–250 simultaneous phones per room!)
    if ((request.headers.get('Upgrade') || '').toLowerCase() === 'websocket') {
      const role = url.searchParams.get('role') === 'teacher' ? 'teacher' : 'student';
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);

      this.ctx.acceptWebSocket(server, [role]);
      await this.touchAlarm();

      const snap = this.getFullSnapshot(roomCode);
      try {
        server.send(JSON.stringify({ type: 'ROOM_SNAPSHOT', ...snap }));
      } catch {}
      this.broadcast({ type: 'ONLINE_COUNT', online: snap.online }, server);

      return new Response(null, { status: 101, webSocket: client });
    }

    // 2. HTTP GET — Fetch room snapshot (student phone ?join=CODE bootstrap across any network!)
    if (request.method === 'GET') {
      return jsonRes(this.getFullSnapshot(roomCode));
    }

    // 3. HTTP POST — Publish room state from Teacher Operator
    if (request.method === 'POST') {
      const text = await request.text();
      if (text.length > MAX_PAYLOAD_BYTES) return jsonRes({ ok: false, error: 'Payload too large' }, 413);
      let body;
      try { body = JSON.parse(text || '{}'); } catch { return jsonRes({ ok: false, error: 'Invalid JSON' }, 400); }

      if (body.type === 'PUBLISH_ROOM' && body.room) {
        const cleanRoom = {
          ...body.room,
          code: roomCode || body.room.code,
          updatedAt: Date.now()
        };
        this.putJson('room', cleanRoom);
        if (body.buzzer) this.putJson('buzzer', { ...defaultBuzzer(cleanRoom.code), ...body.buzzer, roomCode: cleanRoom.code });
        await this.touchAlarm();
        const snap = this.getFullSnapshot(cleanRoom.code);
        this.broadcast({ type: 'ROOM_SNAPSHOT', ...snap });
        return jsonRes({ ok: true, ...snap });
      }

      return jsonRes({ ok: false, error: 'Unsupported action' }, 400);
    }

    return jsonRes({ ok: false, error: 'Method not allowed' }, 405);
  }

  async webSocketMessage(ws, rawMessage) {
    try {
      const str = typeof rawMessage === 'string' ? rawMessage : new TextDecoder().decode(rawMessage);
      if (!str || str.length > MAX_PAYLOAD_BYTES) return;
      const msg = JSON.parse(str);
      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'PING') {
        ws.send(JSON.stringify({ type: 'PONG', ts: Date.now(), online: this.getOnlineCounts() }));
        return;
      }

      await this.touchAlarm();

      if (msg.type === 'PUBLISH_ROOM' && msg.room) {
        const cleanRoom = { ...msg.room, updatedAt: Date.now() };
        this.putJson('room', cleanRoom);
        if (msg.buzzer) {
          const nextBz = { ...defaultBuzzer(cleanRoom.code), ...msg.buzzer, roomCode: cleanRoom.code };
          if (nextBz.status === 'open') nextBz.openedAt = Date.now();
          this.putJson('buzzer', nextBz);
        }
        const snap = this.getFullSnapshot(cleanRoom.code);
        this.broadcast({ type: 'ROOM_SNAPSHOT', ...snap });
        return;
      }

      if (msg.type === 'JOIN_STUDENT' && msg.player) {
        const room = this.getJson('room', null);
        const maxPlayers = Math.max(10, Number(room?.maxPlayers) || (room?.isPro ? 100 : 10));
        const players = this.getJson('players', []);
        const p = msg.player;
        const idx = players.findIndex((x) => x.id === p.id);

        if (idx < 0 && players.length >= maxPlayers) {
          ws.send(JSON.stringify({
            type: 'ROOM_FULL',
            maxPlayers,
            message: `Kapasitas room (${maxPlayers} murid live) sudah penuh.`
          }));
          return;
        }

        if (idx >= 0) players[idx] = { ...players[idx], ...p, updatedAt: Date.now() };
        else players.push({ ...p, updatedAt: Date.now() });
        sortPlayers(players);
        this.putJson('players', players);

        const bz = this.getJson('buzzer', defaultBuzzer(room?.code || ''));
        bz.connected = (bz.connected || []).filter((c) => c.id !== p.id);
        bz.connected.push({ id: p.id, name: p.name, team: p.team || 'red', onlineAt: Date.now() });
        bz.updatedAt = Date.now();
        this.putJson('buzzer', bz);

        const online = this.getOnlineCounts();
        this.broadcast({ type: 'PLAYERS_SYNC', players, buzzer: bz, online });
        return;
      }

      if (msg.type === 'PLAYER_PROGRESS' && msg.player) {
        const players = this.getJson('players', []);
        const p = msg.player;
        const idx = players.findIndex((x) => x.id === p.id);
        if (idx >= 0) players[idx] = { ...players[idx], ...p, updatedAt: Date.now() };
        else players.push({ ...p, updatedAt: Date.now() });
        sortPlayers(players);
        this.putJson('players', players);
        this.broadcast({ type: 'PLAYERS_SYNC', players, online: this.getOnlineCounts() });
        return;
      }

      if (msg.type === 'SUBMIT_SCORE' && msg.record) {
        const records = this.getJson('records', []);
        const rec = msg.record;
        const filtered = records.filter((r) => r.id !== rec.id);
        filtered.unshift(rec);
        filtered.sort((a, b) => (b.score || 0) - (a.score || 0));
        const trimmed = filtered.slice(0, 300);
        this.putJson('records', trimmed);
        this.broadcast({ type: 'NEW_SCORE', record: rec, records: trimmed });
        return;
      }

      // Atomic First-Arrived Buzzer Lock across 40+ concurrent student phones!
      if (msg.type === 'BUZZER_PRESS_REQ' && msg.payload) {
        const room = this.getJson('room', null);
        const bz = this.getJson('buzzer', defaultBuzzer(room?.code || ''));
        if (bz.status !== 'open') {
          ws.send(JSON.stringify({ type: 'BUZZER_STATE', session: bz }));
          return;
        }
        const pl = msg.payload;
        const cleanTeam = ['red', 'blue', 'gray'].includes(pl.team) ? pl.team : 'red';
        if ((bz.lockedOutTeams || []).includes(cleanTeam)) {
          ws.send(JSON.stringify({ type: 'BUZZER_STATE', session: bz }));
          return;
        }
        const reactMs = Math.max(90, bz.openedAt ? Math.round(Date.now() - bz.openedAt) : (Number(pl.reactMs) || 350));
        const sig = {
          id: pl.id || ('bz-' + crypto.randomUUID().slice(0, 8)),
          name: pl.name || 'Murid',
          team: cleanTeam,
          reactMs,
          at: Date.now()
        };
        bz.signals = [...(bz.signals || []), sig].sort((a, b) => a.reactMs - b.reactMs);
        if (!(bz.connected || []).some((c) => c.id === sig.id)) {
          bz.connected = [...(bz.connected || []), { id: sig.id, name: sig.name, team: cleanTeam, onlineAt: Date.now() }];
        }
        if (!bz.winner) {
          bz.winner = sig;
          bz.status = 'locked';
        }
        bz.updatedAt = Date.now();
        this.putJson('buzzer', bz);
        this.broadcast({ type: 'BUZZER_LOCKED', session: bz });
        return;
      }

      if (msg.type === 'BUZZER_ANSWER_REQ') {
        // Relay student's chosen answer option straight to Teacher Operator + room
        this.broadcast({ type: 'BUZZER_ANSWER_REQ', optIdx: Number(msg.optIdx), playerId: msg.playerId || '' }, ws);
        return;
      }

      if (msg.type === 'BUZZER_STATE' || msg.type === 'BUZZER_OPEN' || msg.type === 'BUZZER_LOCKED') {
        if (msg.session) {
          const next = { ...msg.session, updatedAt: Date.now() };
          // Stamp authoritative server clock on round open so 40+ phones have zero clock-skew!
          if (msg.type === 'BUZZER_OPEN' || (next.status === 'open' && !next.winner)) {
            next.openedAt = Date.now();
          }
          this.putJson('buzzer', next);
          this.broadcast({ type: msg.type, session: next }, ws);
        }
        return;
      }

      if (msg.type === 'REMOVE_PLAYER' && msg.playerId) {
        const players = this.getJson('players', []).filter((p) => p.id !== msg.playerId);
        sortPlayers(players);
        this.putJson('players', players);
        this.broadcast({ type: 'PLAYERS_SYNC', players, online: this.getOnlineCounts() });
        return;
      }

      if (msg.type === 'RESET_ROOM') {
        const room = this.getJson('room', null);
        const freshBz = defaultBuzzer(room?.code || '');
        this.putJson('players', []);
        this.putJson('buzzer', freshBz);
        this.broadcast({ type: 'ROOM_RESET', players: [], buzzer: freshBz, online: this.getOnlineCounts() });
      }
    } catch (err) {
      console.error(JSON.stringify({ event: 'ws_message_error', error: err instanceof Error ? err.message : String(err) }));
    }
  }

  async webSocketClose(ws) {
    try { ws.close(); } catch {}
    this.broadcast({ type: 'ONLINE_COUNT', online: this.getOnlineCounts() }, ws);
  }

  async webSocketError(ws) {
    try { ws.close(); } catch {}
    this.broadcast({ type: 'ONLINE_COUNT', online: this.getOnlineCounts() }, ws);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return jsonRes({ ok: true, service: 'sorakin-realtime-do', binding: Boolean(env.CLASSROOM_ROOMS) });
    }
    const code = (url.searchParams.get('code') || url.pathname.split('/').filter(Boolean).pop() || '').replace(/[^0-9A-Za-z-]/g, '');
    if (!code) return jsonRes({ ok: false, error: 'Missing room code' }, 400);
    const stub = env.CLASSROOM_ROOMS.getByName(`room-${code}`);
    return stub.fetch(request);
  }
};

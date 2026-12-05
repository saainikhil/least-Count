import { io as createClient, type Socket as ClientSocket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { getPlayerAndRoom, getSanitizedGameState, httpServer, io, rooms, type Room } from '../server.js';
import type { ClientGameState, PlayerInfo } from './types/game.js';

const player: PlayerInfo = {
  id: 'player-1',
  socketId: 'original-socket',
  name: 'Player One',
  ready: true,
  connected: false,
  token: 'valid-player-token',
};

function createRoom(): Room {
  const roomPlayer = { ...player };
  return {
    code: 'LC-ABCDE',
    hostId: roomPlayer.id,
    expectedPlayers: 2,
    totalRounds: 1,
    cardsPerPlayer: 5,
    decksCount: 2,
    scoreVisible: false,
    players: new Map([[roomPlayer.id, roomPlayer]]),
  };
}

let testSocket: ClientSocket | undefined;

beforeAll(async () => {
  if (!httpServer.listening) {
    await new Promise<void>((resolve, reject) => {
      httpServer.once('error', reject);
      httpServer.listen(0, '127.0.0.1', resolve);
    });
  }
});

afterAll(async () => {
  testSocket?.disconnect();
  if (httpServer.listening) {
    await new Promise<void>(resolve => io.close(() => resolve()));
  }
});

afterEach(() => {
  rooms.clear();
});

describe('player seat authentication', () => {
  it('rejects a seat takeover when the token is missing', () => {
    const room = createRoom();
    rooms.set(room.code, room);

    const result = getPlayerAndRoom({ id: 'replacement-socket' }, room.code, player.id);

    expect(result).toEqual({});
    expect(room.players.get(player.id)?.socketId).toBe('original-socket');
    expect(room.players.get(player.id)?.connected).toBe(false);
  });

  it('rejects an incorrect token', () => {
    const room = createRoom();
    rooms.set(room.code, room);

    const result = getPlayerAndRoom(
      { id: 'replacement-socket' },
      room.code,
      player.id,
      'incorrect-token',
    );

    expect(result).toEqual({});
    expect(room.players.get(player.id)?.socketId).toBe('original-socket');
  });

  it('allows reconnection with the matching token', () => {
    const room = createRoom();
    rooms.set(room.code, room);

    const result = getPlayerAndRoom(
      { id: 'replacement-socket' },
      room.code,
      player.id,
      player.token,
    );

    expect(result.player?.id).toBe(player.id);
    expect(room.players.get(player.id)?.socketId).toBe('replacement-socket');
    expect(room.players.get(player.id)?.connected).toBe(true);
  });
});

describe('room-code join rate limiting', () => {
  it('limits failed code lookups while allowing a valid room join', async () => {
    const address = httpServer.address();
    if (!address || typeof address === 'string') {
      throw new Error('Test server is not listening on a TCP port.');
    }

    testSocket = createClient(`http://127.0.0.1:${address.port}`, {
      transports: ['websocket'],
    });
    await new Promise<void>((resolve, reject) => {
      testSocket!.once('connect', resolve);
      testSocket!.once('connect_error', reject);
    });

    const join = (roomCode: string) =>
      new Promise<{ error?: string; ok?: boolean }>(resolve => {
        testSocket!.emit('room:join', { roomCode, name: 'Test Player' }, resolve);
      });

    for (let attempt = 0; attempt < 10; attempt++) {
      expect((await join(`LC-FAKE${attempt}`)).error).toBe('Room not found. Check the room code.');
    }

    const room = createRoom();
    rooms.set(room.code, room);
    expect((await join(room.code)).ok).toBe(true);
    expect((await join('LC-UNKNOWN')).error).toBe(
      'Too many invalid room-code attempts. Please wait before trying again.',
    );
  });
});

describe('end-to-end multiplayer winner calculation & synchronization', () => {
  const activeSockets: ClientSocket[] = [];

  afterEach(() => {
    while (activeSockets.length > 0) {
      activeSockets.pop()?.disconnect();
    }
  });

  function getServerUrl(): string {
    const address = httpServer.address();
    if (!address || typeof address === 'string') {
      throw new Error('Test server is not listening on a TCP port.');
    }
    return `http://127.0.0.1:${address.port}`;
  }

  async function connectPlayerSocket() {
    const sock = createClient(getServerUrl(), { transports: ['websocket'] });
    activeSockets.push(sock);
    let latestState: ClientGameState | undefined;
    sock.on('game:state', (st: ClientGameState) => {
      latestState = st;
    });
    await new Promise<void>((resolve, reject) => {
      sock.once('connect', resolve);
      sock.once('connect_error', reject);
    });
    return {
      socket: sock,
      getState: () => latestState,
      waitForState: (predicate: (st: ClientGameState) => boolean) =>
        new Promise<ClientGameState>((resolve, reject) => {
          if (latestState && predicate(latestState)) {
            resolve(latestState);
            return;
          }
          const timer = setTimeout(() => {
            sock.off('game:state', handler);
            reject(new Error('Timed out waiting for expected game:state'));
          }, 5000);
          const handler = (st: ClientGameState) => {
            if (predicate(st)) {
              clearTimeout(timer);
              sock.off('game:state', handler);
              resolve(st);
            }
          };
          sock.on('game:state', handler);
        }),
    };
  }

  function emitAck<T = any>(sock: ClientSocket, event: string, payload: unknown): Promise<T> {
    return new Promise(resolve => {
      sock.emit(event, payload, resolve);
    });
  }

  async function runMultiplayerMatch(playerCount: number, rounds: number, scoreVisible: boolean) {
    const clients = await Promise.all(Array.from({ length: playerCount }, () => connectPlayerSocket()));
    const identities = clients.map((_, i) => ({
      id: `mp-p${i + 1}`,
      token: `tok-mp-p${i + 1}`,
      name: `Player ${i + 1}`,
    }));

    const createRes = await emitAck<{ ok?: boolean; roomCode?: string; error?: string }>(
      clients[0].socket,
      'room:create',
      {
        name: identities[0].name,
        expectedPlayers: playerCount,
        totalRounds: rounds,
        cardsPerPlayer: 5,
        decksCount: 2,
        scoreVisible,
        playerId: identities[0].id,
        playerToken: identities[0].token,
      },
    );
    expect(createRes.ok).toBe(true);
    const roomCode = createRes.roomCode!;

    for (let i = 1; i < playerCount; i++) {
      const joinRes = await emitAck<{ ok?: boolean }>(clients[i].socket, 'room:join', {
        roomCode,
        name: identities[i].name,
        playerId: identities[i].id,
        playerToken: identities[i].token,
      });
      expect(joinRes.ok).toBe(true);

      const readyRes = await emitAck<{ ok?: boolean }>(clients[i].socket, 'room:ready', {
        roomCode,
        playerId: identities[i].id,
        playerToken: identities[i].token,
      });
      expect(readyRes.ok).toBe(true);
    }

    const startRes = await emitAck<{ ok?: boolean; error?: string }>(clients[0].socket, 'room:start', {
      roomCode,
      playerId: identities[0].id,
      playerToken: identities[0].token,
    });
    expect(startRes.ok).toBe(true);

    const room = rooms.get(roomCode)!;
    // Choose a non-host player near the middle as intended overall winner
    const targetWinnerIdx = Math.min(playerCount - 1, Math.max(1, Math.floor(playerCount / 2)));
    const targetWinnerId = identities[targetWinnerIdx].id;

    for (let round = 1; round <= rounds; round++) {
      const setupActorIdx = (round - 1) % playerCount;
      const setupClient = clients[setupActorIdx];
      const setupId = identities[setupActorIdx];

      expect((await emitAck(setupClient.socket, 'game:setup-shuffle', { roomCode, playerId: setupId.id, playerToken: setupId.token })).ok).toBe(true);
      expect((await emitAck(setupClient.socket, 'game:setup-open-card', { roomCode, playerId: setupId.id, playerToken: setupId.token })).ok).toBe(true);
      expect((await emitAck(setupClient.socket, 'game:setup-joker-card', { roomCode, playerId: setupId.id, playerToken: setupId.token })).ok).toBe(true);

      // Force deterministic hands so overall winner != final round caller and != host
      const engine = room.game!;
      engine.jokerRank = 'K';
      const activeIdx = identities.findIndex(p => p.id === engine.activePlayerId);
      const callerIdx = round === rounds ? 0 : targetWinnerIdx;
      const callerIdentity = identities[callerIdx];

      for (let i = 0; i < playerCount; i++) {
        const pId = identities[i].id;
        if (i === callerIdx) {
          engine.hands.set(pId, [{ id: `r${round}_${pId}`, rank: 'A', suit: 'spades', deckId: 1 }]);
        } else if (i === targetWinnerIdx) {
          engine.hands.set(pId, [{ id: `r${round}_${pId}`, rank: '2', suit: 'hearts', deckId: 1 }]);
        } else {
          engine.hands.set(pId, [
            { id: `r${round}_${pId}_1`, rank: '10', suit: 'clubs', deckId: 1 },
            { id: `r${round}_${pId}_2`, rank: String(Math.min(9, 3 + i)) as any, suit: 'diamonds', deckId: 1 },
          ]);
        }
      }
      // Make caller the active player at start of their turn
      expect(activeIdx).toBeGreaterThanOrEqual(0);
      engine.activePlayerId = callerIdentity.id;
      engine.phase = 'SELECTING_DROP';

      const lcRes = await emitAck<{ ok?: boolean; error?: string }>(
        clients[callerIdx].socket,
        'game:least-count',
        { roomCode, playerId: callerIdentity.id, playerToken: callerIdentity.token },
      );
      expect(lcRes.ok).toBe(true);

      if (round < rounds) {
        // Test simultaneous Next Round clicks from multiple players -> must only advance once
        await Promise.all([
          emitAck(clients[0].socket, 'game:next-round', { roomCode, playerId: identities[0].id, playerToken: identities[0].token }),
          emitAck(clients[1].socket, 'game:next-round', { roomCode, playerId: identities[1].id, playerToken: identities[1].token }),
        ]);
        expect(room.game!.roundNumber).toBe(round + 1);
        expect(room.game!.completedRoundScores).toHaveLength(round);
      }
    }

    return { clients, identities, roomCode, room, targetWinnerId };
  }

  it.each([3, 5, 7])(
    'declares the exact lowest-scoring non-host winner for %i players across multiple rounds',
    async (playerCount) => {
      const { clients, targetWinnerId } = await runMultiplayerMatch(playerCount, 3, true);

      const finalStates = await Promise.all(
        clients.map(c => c.waitForState(st => st.game?.phase === 'GAME_COMPLETE' && !!st.game?.finalResult)),
      );

      for (const state of finalStates) {
        expect(state.game?.completedRoundScores).toHaveLength(3);
        expect(state.game?.finalResult?.winnerIds).toEqual([targetWinnerId]);
        expect(state.game?.finalResult?.standings[0].playerId).toBe(targetWinnerId);
        expect(state.game?.finalResult?.standings[0].isWinner).toBe(true);
      }
    },
  );

  it('enforces hidden scores for non-hosts without leaking totals or fake winners, then syncs when host enables visibility', async () => {
    const { clients, identities, roomCode, targetWinnerId } = await runMultiplayerMatch(4, 2, false);

    const hostState = await clients[0].waitForState(st => st.game?.phase === 'GAME_COMPLETE');
    const guestStates = await Promise.all(
      clients.slice(1).map(c => c.waitForState(st => st.game?.phase === 'GAME_COMPLETE')),
    );

    // Host sees authoritative scores and real non-host winner
    expect(hostState.game?.completedRoundScores).toHaveLength(2);
    expect(hostState.game?.finalResult?.winnerIds).toEqual([targetWinnerId]);

    // Non-hosts receive NO scores and NO finalResult when scoreVisible is false
    for (const guest of guestStates) {
      expect(guest.scoreVisible).toBe(false);
      expect(guest.game?.completedRoundScores).toEqual([]);
      expect(guest.game?.finalResult).toBeUndefined();
    }

    // Non-host cannot enable score visibility
    const forbidden = await emitAck<{ error?: string }>(clients[1].socket, 'room:set-score-visibility', {
      roomCode,
      playerId: identities[1].id,
      playerToken: identities[1].token,
      visible: true,
    });
    expect(forbidden.error).toContain('Only the room host');

    // Host enables score visibility -> all guests immediately receive authoritative winner
    const allow = await emitAck<{ ok?: boolean }>(clients[0].socket, 'room:set-score-visibility', {
      roomCode,
      playerId: identities[0].id,
      playerToken: identities[0].token,
      visible: true,
    });
    expect(allow.ok).toBe(true);

    const updatedGuests = await Promise.all(
      clients.slice(1).map(c => c.waitForState(st => st.scoreVisible && !!st.game?.finalResult)),
    );
    for (const guest of updatedGuests) {
      expect(guest.game?.finalResult?.winnerIds).toEqual([targetWinnerId]);
      expect(guest.game?.completedRoundScores).toHaveLength(2);
    }
  });

  it('preserves scores and final winner when a player reconnects or leaves after game completion', async () => {
    const { clients, identities, roomCode, room, targetWinnerId } = await runMultiplayerMatch(4, 2, true);

    // Non-winner player disconnects and reconnects
    clients[3].socket.disconnect();
    const reconnected = await connectPlayerSocket();
    const reconnectRes = await emitAck<{ ok?: boolean }>(reconnected.socket, 'room:reconnect', {
      roomCode,
      playerId: identities[3].id,
      playerToken: identities[3].token,
      name: identities[3].name,
    });
    expect(reconnectRes.ok).toBe(true);

    const reconnectedState = await reconnected.waitForState(st => !!st.game?.finalResult);
    expect(reconnectedState.game?.finalResult?.winnerIds).toEqual([targetWinnerId]);
    expect(reconnectedState.game?.completedRoundScores).toHaveLength(2);

    // Even if the winning player clicks Leave Room, remaining players still keep full players list & winner
    await emitAck(clients[2].socket, 'room:leave', {
      roomCode,
      playerId: identities[2].id,
      playerToken: identities[2].token,
    });
    const hostAfterLeave = getSanitizedGameState(room, identities[0].id);
    expect(hostAfterLeave.players).toHaveLength(4);
    expect(hostAfterLeave.game?.finalResult?.winnerIds).toEqual([targetWinnerId]);
  });
});

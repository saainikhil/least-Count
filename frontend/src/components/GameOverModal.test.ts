import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { GameOverModal } from './GameOverModal';

const players = [
  { id: 'player-1', name: 'Player One', ready: true },
  { id: 'player-2', name: 'Player Two', ready: true },
];

describe('GameOverModal score visibility', () => {
  it('does not show fabricated totals or a winner when scores are hidden', () => {
    const markup = renderToStaticMarkup(
      React.createElement(GameOverModal, {
        players,
        completedScores: [],
        isHost: false,
        scoreVisible: false,
        onReturnToHome: vi.fn(),
      }),
    );

    expect(markup).toContain('Final scores are hidden by the host.');
    expect(markup).not.toContain('WINS THE GAME');
    expect(markup).not.toContain('FINAL CUMULATIVE SCORES');
  });

  it('still shows the real winner to the host', () => {
    const markup = renderToStaticMarkup(
      React.createElement(GameOverModal, {
        players,
        completedScores: [{ 'player-1': 40, 'player-2': 12 }],
        isHost: true,
        scoreVisible: false,
        onReturnToHome: vi.fn(),
      }),
    );

    expect(markup).toContain('Player Two');
    expect(markup).toContain('WINS THE GAME');
    expect(markup).toContain('12');
  });

  it('does not fabricate zero totals or declare an arbitrary winner when round scores are missing or incomplete', () => {
    const threePlayers = [
      { id: 'p1', name: 'Host Player', ready: true },
      { id: 'p2', name: 'Player Two', ready: true },
      { id: 'p3', name: 'Player Three', ready: true },
    ];

    // Missing score for p2 in round 1 (not a real 0 score!)
    const markup = renderToStaticMarkup(
      React.createElement(GameOverModal, {
        players: threePlayers,
        completedScores: [{ p1: 15, p3: 22 } as Record<string, number>],
        isHost: true,
        scoreVisible: true,
        onReturnToHome: vi.fn(),
      }),
    );

    expect(markup).not.toContain('WINS THE GAME');
    expect(markup).toContain('Score data is incomplete');
  });

  it('declares all tied lowest-scoring players as co-winners instead of picking the first player in array order', () => {
    const fourPlayers = [
      { id: 'p1', name: 'Player One', ready: true },
      { id: 'p2', name: 'Player Two', ready: true },
      { id: 'p3', name: 'Player Three', ready: true },
      { id: 'p4', name: 'Player Four', ready: true },
    ];

    const markup = renderToStaticMarkup(
      React.createElement(GameOverModal, {
        players: fourPlayers,
        completedScores: [
          { p1: 10, p2: 20, p3: 5, p4: 25 },
          { p1: 8, p2: 15, p3: 13, p4: 10 },
        ],
        isHost: true,
        scoreVisible: true,
        onReturnToHome: vi.fn(),
      }),
    );

    // Both p1 (18) and p3 (18) tied for lowest cumulative score
    expect(markup).not.toContain('Player One</strong> WINS THE GAME');
    expect(markup).toContain('Player One');
    expect(markup).toContain('Player Three');
    expect(markup).toContain('CO-WINNER');
  });

  it('renders legitimate zero-score winner accurately and prefers authoritative server finalResult', () => {
    const threePlayers = [
      { id: 'p1', name: 'Host Player', ready: true },
      { id: 'p2', name: 'Zero Winner', ready: true },
      { id: 'p3', name: 'Third Player', ready: true },
    ];

    const markup = renderToStaticMarkup(
      React.createElement(GameOverModal, {
        players: threePlayers,
        completedScores: [{ p1: 12, p2: 0, p3: 24 }],
        finalResult: {
          totals: { p1: 12, p2: 0, p3: 24 },
          winnerIds: ['p2'],
          loserIds: ['p3'],
          isTie: false,
          lowestScore: 0,
          highestScore: 24,
          standings: [
            { playerId: 'p2', name: 'Zero Winner', totalScore: 0, rank: 1, isWinner: true, isLoser: false },
            { playerId: 'p1', name: 'Host Player', totalScore: 12, rank: 2, isWinner: false, isLoser: false },
            { playerId: 'p3', name: 'Third Player', totalScore: 24, rank: 3, isWinner: false, isLoser: true },
          ],
        },
        isHost: false,
        scoreVisible: true,
        onReturnToHome: vi.fn(),
      }),
    );

    expect(markup).toContain('<strong>Zero Winner</strong> WINS THE GAME!');
    expect(markup).toContain('Zero Winner 👑 (WINNER)');
  });
});

import { describe, expect, it } from 'vitest';
import {
  GameEngine,
  calculateFinalGameResult,
  getCardValue,
  scoreHand,
  createDecksForPlayers,
  isValidDrop,
  Card,
  type CardsPerPlayer
} from './engine.js';

describe('Least Count Game Engine - Core Rules Verification', () => {
  it('1. Card Values: A=1, 2-9 face value, 10/J/Q/K = 10', () => {
    const cardA: Card = { id: 'c1', rank: 'A', suit: 'spades', deckId: 1 };
    const card5: Card = { id: 'c2', rank: '5', suit: 'hearts', deckId: 1 };
    const card10: Card = { id: 'c3', rank: '10', suit: 'diamonds', deckId: 1 };
    const cardJ: Card = { id: 'c4', rank: 'J', suit: 'clubs', deckId: 1 };
    const cardQ: Card = { id: 'c5', rank: 'Q', suit: 'spades', deckId: 1 };
    const cardK: Card = { id: 'c6', rank: 'K', suit: 'hearts', deckId: 1 };

    expect(getCardValue(cardA)).toBe(1);
    expect(getCardValue(card5)).toBe(5);
    expect(getCardValue(card10)).toBe(10);
    expect(getCardValue(cardJ)).toBe(10);
    expect(getCardValue(cardQ)).toBe(10);
    expect(getCardValue(cardK)).toBe(10);
  });

  it('2. Joker Rule: Selected Joker rank scores 0 points', () => {
    const card6: Card = { id: 'c1', rank: '6', suit: 'spades', deckId: 1 };
    const cardJ: Card = { id: 'c2', rank: 'J', suit: 'hearts', deckId: 1 };

    expect(getCardValue(card6, '6')).toBe(0);
    expect(getCardValue(cardJ, '6')).toBe(10);
    expect(scoreHand([card6, cardJ], '6')).toBe(10);
  });

  it('3. Initial Hand & Decks: 5 cards per player, dynamic deck generation', () => {
    const engine = new GameEngine(['p1', 'p2', 'p3'], 5, '7', undefined, true);
    expect(engine.hands.get('p1')).toHaveLength(5);
    expect(engine.hands.get('p2')).toHaveLength(5);
    expect(engine.hands.get('p3')).toHaveLength(5);
    expect(engine.jokerRank).toBe('7');
    expect(engine.openCard).toBeDefined();
    expect(engine.discardPile).toHaveLength(1);

    const twoPlayerDecks = createDecksForPlayers(2);
    expect(twoPlayerDecks).toHaveLength(104); // 2 decks x 52
  });

  it('3b. Configurable Deck Count: 3 decks add unique card identities', () => {
    const twoDecks = createDecksForPlayers(4, 5, 2);
    const threeDecks = createDecksForPlayers(8, 11, 3);
    expect(twoDecks).toHaveLength(104);
    expect(threeDecks).toHaveLength(156);
    expect(new Set(threeDecks.map(card => card.id)).size).toBe(156);
    expect(threeDecks.filter(card => card.deckId === 3)).toHaveLength(52);
  });

  it('3c. Deck validation rejects insufficient configured decks', () => {
    expect(() => createDecksForPlayers(8, 11, 2)).toThrow(/not enough/);
  });

  it('4. Multi-card Same-Rank Drop Validation', () => {
    const q1: Card = { id: '1', rank: 'Q', suit: 'spades', deckId: 1 };
    const q2: Card = { id: '2', rank: 'Q', suit: 'hearts', deckId: 1 };
    const k1: Card = { id: '3', rank: 'K', suit: 'clubs', deckId: 1 };

    expect(isValidDrop([q1, q2])).toBe(true);
    expect(isValidDrop([q1, k1])).toBe(false);
  });

  it('5. Matching Previous Drop Rule (No Pick Required)', () => {
    const engine = new GameEngine(['p1', 'p2'], 3, '5', undefined, true);
    // Set explicit hands and discard pile for test
    const p1Hand: Card[] = [
      { id: 'p1_q1', rank: 'Q', suit: 'spades', deckId: 1 },
      { id: 'p1_a', rank: 'A', suit: 'hearts', deckId: 1 },
      { id: 'p1_2', rank: '2', suit: 'diamonds', deckId: 1 },
      { id: 'p1_3', rank: '3', suit: 'clubs', deckId: 1 },
      { id: 'p1_4', rank: '4', suit: 'spades', deckId: 1 },
    ];
    const p2Hand: Card[] = [
      { id: 'p2_q2', rank: 'Q', suit: 'diamonds', deckId: 1 },
      { id: 'p2_7', rank: '7', suit: 'hearts', deckId: 1 },
      { id: 'p2_8', rank: '8', suit: 'clubs', deckId: 1 },
      { id: 'p2_9', rank: '9', suit: 'spades', deckId: 1 },
      { id: 'p2_10', rank: '10', suit: 'hearts', deckId: 1 },
    ];
    engine.hands.set('p1', p1Hand);
    engine.hands.set('p2', p2Hand);
    engine.discardPile = [{ id: 'init_open', rank: '10', suit: 'hearts', deckId: 1 }];
    engine.activePlayerId = 'p1';
    engine.phase = 'SELECTING_DROP';
    // P1 drops non-matching Q -> P1 must draw
    engine.drop('p1', ['p1_q1']);
    expect(engine.phase).toBe('WAITING_FOR_DRAW');
    engine.acquire('p1', 'draw');
    expect(engine.activePlayerId).toBe('p2');

    // P2 drops matching Q -> P2 DOES NOT need to draw! Turn advances to P1 immediately
    engine.drop('p2', ['p2_q2']);
    expect(engine.activePlayerId).toBe('p1');
    expect(engine.phase).toBe('SELECTING_DROP');
  });

  it('6. Turn Direction: Always Moves Right (P1 -> P2 -> P3 -> P1)', () => {
    const engine = new GameEngine(['p1', 'p2', 'p3'], 3, '5', undefined, true);
    engine.activePlayerId = 'p1';
    engine.phase = 'SELECTING_DROP';
    expect(engine.activePlayerId).toBe('p1');

    // Make non-matching drops for p1 and p2
    engine.hands.set('p1', [{ id: '1', rank: 'A', suit: 'spades', deckId: 1 }]);
    engine.hands.set('p2', [{ id: '2', rank: '2', suit: 'spades', deckId: 1 }]);
    engine.hands.set('p3', [{ id: '3', rank: '3', suit: 'spades', deckId: 1 }]);
    engine.discardPile = [{ id: 'top', rank: 'K', suit: 'spades', deckId: 1 }];

    engine.drop('p1', ['1']);
    engine.acquire('p1', 'draw');
    expect(engine.activePlayerId).toBe('p2');

    engine.drop('p2', ['2']);
    engine.acquire('p2', 'draw');
    expect(engine.activePlayerId).toBe('p3');

    engine.drop('p3', ['3']);
    engine.acquire('p3', 'draw');
    expect(engine.activePlayerId).toBe('p1');
  });

  it('7. Least Count: Correct Lowest (0 pts), Incorrect Penalty (50 pts), Tie (Round continues)', () => {
    // Case 1: Correct Lowest Call -> Winner gets 0
    const engine1 = new GameEngine(['p1', 'p2', 'p3'], 3, 'K', undefined, true);
    engine1.hands.set('p1', [{ id: 'a1', rank: 'A', suit: 'spades', deckId: 1 }]); // score 1
    engine1.hands.set('p2', [{ id: 'a2', rank: '7', suit: 'hearts', deckId: 1 }]); // score 7
    engine1.hands.set('p3', [{ id: 'a3', rank: '9', suit: 'diamonds', deckId: 1 }]); // score 9

    engine1.activePlayerId = 'p1';
    engine1.phase = 'SELECTING_DROP';
    const res1 = engine1.leastCount('p1');
    expect(res1.success).toBe(true);
    expect(res1.scores!['p1']).toBe(0);
    expect(res1.scores!['p2']).toBe(7);
    expect(res1.scores!['p3']).toBe(9);

    // Case 2: Incorrect Call (Opponent lower) -> Penalty 50
    const engine2 = new GameEngine(['p1', 'p2', 'p3'], 3, 'K', undefined, true);
    engine2.hands.set('p1', [{ id: 'b1', rank: '4', suit: 'spades', deckId: 1 }]); // score 4
    engine2.hands.set('p2', [{ id: 'b2', rank: '2', suit: 'hearts', deckId: 1 }]); // score 2 (lower!)
    engine2.hands.set('p3', [{ id: 'b3', rank: '8', suit: 'diamonds', deckId: 1 }]); // score 8

    engine2.activePlayerId = 'p1';
    engine2.phase = 'SELECTING_DROP';
    const res2 = engine2.leastCount('p1');
    expect(res2.success).toBe(false);
    expect(res2.penalty).toBe(true);
    expect(res2.scores!['p1']).toBe(50);
    expect(res2.scores!['p2']).toBe(2);

    // Case 3: Tie for lowest -> Round does NOT end
    const engine3 = new GameEngine(['p1', 'p2', 'p3'], 3, 'K', undefined, true);
    engine3.hands.set('p1', [{ id: 'c1', rank: '3', suit: 'spades', deckId: 1 }]); // score 3
    engine3.hands.set('p2', [{ id: 'c2', rank: '3', suit: 'hearts', deckId: 1 }]); // score 3 (tie!)
    engine3.hands.set('p3', [{ id: 'c3', rank: '8', suit: 'diamonds', deckId: 1 }]); // score 8

    engine3.activePlayerId = 'p1';
    engine3.phase = 'SELECTING_DROP';
    const res3 = engine3.leastCount('p1');
    expect(res3.tie).toBe(true);
    expect(engine3.phase).toBe('SELECTING_DROP'); // round continues
  });

  it('8. Rotating Starting Player Per Round', () => {
    const engine = new GameEngine(['p1', 'p2', 'p3'], 3, '5', undefined, true);
    expect(engine.startingPlayerId).toBe('p1');

    engine.startRound(2);
    expect(engine.startingPlayerId).toBe('p2');

    engine.startRound(3);
    expect(engine.startingPlayerId).toBe('p3');

    engine.startRound(4);
    expect(engine.startingPlayerId).toBe('p1');
  });
});

describe('Draw Deck Automatic Recycling', () => {
  it('1. When the draw deck is empty, eligible discard cards are recycled and shuffled', () => {
    const engine = new GameEngine(['p1', 'p2'], 3, '5', undefined, true);
    engine.drawPile = [];
    const discardCards: Card[] = [
      { id: 'c1', rank: '7', suit: 'hearts', deckId: 1 },
      { id: 'c2', rank: 'K', suit: 'spades', deckId: 1 },
      { id: 'c3', rank: '3', suit: 'diamonds', deckId: 1 },
      { id: 'c4', rank: 'Q', suit: 'clubs', deckId: 1 },
    ];
    engine.discardPile = [...discardCards];

    const recycled = engine.recycleDiscardPileIntoDrawPile();
    expect(recycled).toBe(true);
    // Draw pile should contain 3 recycled cards
    expect(engine.drawPile).toHaveLength(3);
    const drawCardIds = engine.drawPile.map(c => c.id).sort();
    expect(drawCardIds).toEqual(['c1', 'c2', 'c3']);
  });

  it('2. The topmost discard card remains visible and unchanged', () => {
    const engine = new GameEngine(['p1', 'p2'], 3, '5', undefined, true);
    engine.drawPile = [];
    const topCard: Card = { id: 'top_qc', rank: 'Q', suit: 'clubs', deckId: 1 };
    engine.discardPile = [
      { id: 'c1', rank: '7', suit: 'hearts', deckId: 1 },
      { id: 'c2', rank: 'K', suit: 'spades', deckId: 1 },
      { id: 'c3', rank: '3', suit: 'diamonds', deckId: 1 },
      topCard,
    ];

    engine.recycleDiscardPileIntoDrawPile();

    expect(engine.discardPile).toHaveLength(1);
    expect(engine.discardPile[0]).toEqual(topCard);
    expect(engine.discardPile.at(-1)).toEqual(topCard);
  });

  it('3. The next draw can proceed normally after recycling', () => {
    const engine = new GameEngine(['p1', 'p2'], 3, '5', undefined, true);
    engine.activePlayerId = 'p1';
    engine.hands.set('p1', [{ id: 'p1_1', rank: 'A', suit: 'spades', deckId: 1 }]);
    engine.hands.set('p2', [{ id: 'p2_1', rank: '2', suit: 'spades', deckId: 1 }]);
    engine.drawPile = [];
    const topCard: Card = { id: 'top_qc', rank: 'Q', suit: 'clubs', deckId: 1 };
    engine.discardPile = [
      { id: 'c1', rank: '7', suit: 'hearts', deckId: 1 },
      { id: 'c2', rank: 'K', suit: 'spades', deckId: 1 },
      topCard,
    ];
    engine.phase = 'WAITING_FOR_DRAW';

    expect(() => engine.acquire('p1', 'draw')).not.toThrow();

    // p1 drew 1 card, so hand length is now 2
    expect(engine.hands.get('p1')).toHaveLength(2);
    // Discard pile still has top_qc
    expect(engine.discardPile).toHaveLength(1);
    expect(engine.discardPile[0].id).toBe('top_qc');
    // Turn advanced to p2
    expect(engine.activePlayerId).toBe('p2');
    expect(engine.phase).toBe('SELECTING_DROP');
  });

  it('4. No card is duplicated or lost', () => {
    const engine = new GameEngine(['p1', 'p2'], 3, '5', undefined, true);
    engine.drawPile = [];
    const topCard: Card = { id: 'top_card', rank: '9', suit: 'diamonds', deckId: 1 };
    const discards: Card[] = [
      { id: 'd1', rank: '2', suit: 'hearts', deckId: 1 },
      { id: 'd2', rank: '4', suit: 'clubs', deckId: 1 },
      { id: 'd3', rank: '6', suit: 'spades', deckId: 1 },
      topCard,
    ];
    engine.discardPile = [...discards];

    const initialTotalIds = [
      ...Array.from(engine.hands.values()).flat().map(c => c.id),
      ...engine.drawPile.map(c => c.id),
      ...engine.discardPile.map(c => c.id),
    ].sort();

    engine.recycleDiscardPileIntoDrawPile();

    const afterTotalIds = [
      ...Array.from(engine.hands.values()).flat().map(c => c.id),
      ...engine.drawPile.map(c => c.id),
      ...engine.discardPile.map(c => c.id),
    ].sort();

    expect(afterTotalIds).toEqual(initialTotalIds);
    expect(new Set(afterTotalIds).size).toBe(afterTotalIds.length); // no duplicates
  });

  it('5. Player hands remain unchanged during recycling', () => {
    const engine = new GameEngine(['p1', 'p2'], 3, '5', undefined, true);
    const p1OriginalHand = [...(engine.hands.get('p1') || [])];
    const p2OriginalHand = [...(engine.hands.get('p2') || [])];

    engine.drawPile = [];
    engine.discardPile = [
      { id: 'd1', rank: '2', suit: 'hearts', deckId: 1 },
      { id: 'd2', rank: '4', suit: 'clubs', deckId: 1 },
      { id: 'top', rank: 'K', suit: 'spades', deckId: 1 },
    ];

    engine.recycleDiscardPileIntoDrawPile();

    expect(engine.hands.get('p1')).toEqual(p1OriginalHand);
    expect(engine.hands.get('p2')).toEqual(p2OriginalHand);
  });

  it('6. The game handles an empty draw deck with no recyclable cards safely', () => {
    const engine = new GameEngine(['p1', 'p2'], 3, '5', undefined, true);
    engine.drawPile = [];
    engine.discardPile = [{ id: 'only_top', rank: 'K', suit: 'spades', deckId: 1 }];
    engine.activePlayerId = 'p1';
    engine.phase = 'WAITING_FOR_DRAW';

    // recycleDiscardPileIntoDrawPile returns false safely
    const recycled = engine.recycleDiscardPileIntoDrawPile();
    expect(recycled).toBe(false);
    expect(engine.drawPile).toHaveLength(0);
    expect(engine.discardPile).toHaveLength(1);

    // acquire safely throws error per existing game rules
    expect(() => engine.acquire('p1', 'draw')).toThrow('No cards remaining in draw pile');
    expect(engine.drawPile).toHaveLength(0);
    expect(engine.discardPile).toHaveLength(1);
    expect(engine.phase).toBe('WAITING_FOR_DRAW');
  });

  it('7. Recycling works repeatedly if the new draw deck later becomes empty again', () => {
    const engine = new GameEngine(['p1', 'p2'], 3, '5', undefined, true);
    engine.activePlayerId = 'p1';
    engine.hands.set('p1', [{ id: 'p1_card', rank: 'J', suit: 'spades', deckId: 1 }]);
    engine.hands.set('p2', [
      { id: 'p2_card', rank: 'Q', suit: 'hearts', deckId: 1 },
      { id: 'p2_extra', rank: '2', suit: 'diamonds', deckId: 1 },
    ]);

    // Round 1 of recycling: 2 discard cards (1 recycled, 1 top)
    engine.drawPile = [];
    engine.discardPile = [
      { id: 'rec_1', rank: '3', suit: 'hearts', deckId: 1 },
      { id: 'top_1', rank: '8', suit: 'clubs', deckId: 1 },
    ];
    engine.phase = 'WAITING_FOR_DRAW';

    engine.acquire('p1', 'draw');
    expect(engine.hands.get('p1')).toHaveLength(2);
    expect(engine.drawPile).toHaveLength(0); // Deck empty again!
    expect(engine.discardPile[0].id).toBe('top_1');

    // p2 turn: drops a card into discard pile
    expect(engine.activePlayerId).toBe('p2');
    engine.drop('p2', ['p2_card']);
    expect(engine.phase).toBe('WAITING_FOR_DRAW');
    // Discard pile now has: top_1 and p2_card (2 cards)
    expect(engine.discardPile).toHaveLength(2);

    // Round 2 of recycling: draw pile is empty again, should recycle top_1 while preserving p2_card
    expect(() => engine.acquire('p2', 'draw')).not.toThrow();
    expect(engine.hands.get('p2')).toHaveLength(2);
    expect(engine.discardPile).toHaveLength(1);
    expect(engine.discardPile[0].id).toBe('p2_card');
  });
});

describe('Custom Cards Per Player (5, 7, 9, 11)', () => {
  it('1. Deals exactly 5 cards to each player by default or when configured with 5', () => {
    const engine = new GameEngine(['p1', 'p2'], 3, '5', undefined, true, 5);
    expect(engine.cardsPerPlayer).toBe(5);
    expect(engine.hands.get('p1')).toHaveLength(5);
    expect(engine.hands.get('p2')).toHaveLength(5);
  });

  it('2. Deals exactly 7 cards to each player when configured with 7', () => {
    const engine = new GameEngine(['p1', 'p2', 'p3'], 3, '5', undefined, true, 7);
    expect(engine.cardsPerPlayer).toBe(7);
    expect(engine.hands.get('p1')).toHaveLength(7);
    expect(engine.hands.get('p2')).toHaveLength(7);
    expect(engine.hands.get('p3')).toHaveLength(7);
  });

  it('3. Deals exactly 9 cards to each player when configured with 9', () => {
    const engine = new GameEngine(['p1', 'p2'], 3, '5', undefined, true, 9);
    expect(engine.cardsPerPlayer).toBe(9);
    expect(engine.hands.get('p1')).toHaveLength(9);
    expect(engine.hands.get('p2')).toHaveLength(9);
  });

  it('4. Deals exactly 11 cards to each player when configured with 11', () => {
    const engine = new GameEngine(['p1', 'p2', 'p3', 'p4'], 3, '5', undefined, true, 11);
    expect(engine.cardsPerPlayer).toBe(11);
    expect(engine.hands.get('p1')).toHaveLength(11);
    expect(engine.hands.get('p2')).toHaveLength(11);
    expect(engine.hands.get('p3')).toHaveLength(11);
    expect(engine.hands.get('p4')).toHaveLength(11);
  });

  it('5. Dynamic deck sizing ensures sufficient capacity for high card counts', () => {
    // 2 players, 5 cards each: (2*5 + 20)/52 = 30/52 -> 2 decks (104 cards minimum)
    const d1 = createDecksForPlayers(2, 5);
    expect(d1).toHaveLength(104);

    // 8 players, 11 cards each: (8*11 + 20)/52 = 108/52 -> 3 decks (156 cards)
    const d2 = createDecksForPlayers(8, 11);
    expect(d2).toHaveLength(156);
  });

  it('6. Snapshot serialization and deserialization preserves cardsPerPlayer', () => {
    const engine = new GameEngine(['p1', 'p2'], 3, '8', undefined, true, 9);
    const snapshot = engine.toSnapshot();
    expect(snapshot.cardsPerPlayer).toBe(9);

    const restored = GameEngine.fromSnapshot(snapshot);
    expect(restored.cardsPerPlayer).toBe(9);
    expect(restored.hands.get('p1')).toHaveLength(9);
    expect(restored.hands.get('p2')).toHaveLength(9);
  });
});

function buildHandForScore(targetScore: number, prefix: string, jokerRank: Card['rank'] = 'K'): Card[] {
  const cards: Card[] = [];
  let remaining = targetScore;
  let idx = 0;

  if (remaining === 0) {
    return [{ id: `${prefix}_joker`, rank: jokerRank, suit: 'spades', deckId: 1 }];
  }

  while (remaining >= 10) {
    cards.push({ id: `${prefix}_${idx++}`, rank: '10', suit: 'hearts', deckId: 1 });
    remaining -= 10;
  }
  if (remaining > 0) {
    const rank = remaining === 1 ? 'A' : (String(remaining) as Card['rank']);
    cards.push({ id: `${prefix}_${idx++}`, rank, suit: 'diamonds', deckId: 1 });
  }
  return cards;
}

describe('Winner Calculation & Multi-Player Scoring Regression Suite', () => {
  it('Test 1: Three players [35, 12, 27] -> Player 2 wins', () => {
    const players = [
      { id: 'p1', name: 'Player 1' },
      { id: 'p2', name: 'Player 2' },
      { id: 'p3', name: 'Player 3' },
    ];
    const result = calculateFinalGameResult(players, [{ p1: 35, p2: 12, p3: 27 }], 1);
    expect(result.winnerIds).toEqual(['p2']);
    expect(result.isTie).toBe(false);
    expect(result.standings[0]).toMatchObject({ playerId: 'p2', totalScore: 12, rank: 1, isWinner: true });
  });

  it('Test 2: Four players [48, 22, 8, 31] -> Player 3 wins', () => {
    const players = [1, 2, 3, 4].map(n => ({ id: `p${n}`, name: `Player ${n}` }));
    const result = calculateFinalGameResult(players, [{ p1: 48, p2: 22, p3: 8, p4: 31 }], 1);
    expect(result.winnerIds).toEqual(['p3']);
    expect(result.standings[0].totalScore).toBe(8);
  });

  it('Test 3: Five players [50, 42, 35, 19, 4] -> Player 5 wins', () => {
    const players = [1, 2, 3, 4, 5].map(n => ({ id: `p${n}`, name: `Player ${n}` }));
    const result = calculateFinalGameResult(players, [{ p1: 50, p2: 42, p3: 35, p4: 19, p5: 4 }], 1);
    expect(result.winnerIds).toEqual(['p5']);
    expect(result.standings[0].totalScore).toBe(4);
  });

  it('Test 4: Six players [25, 42, 8, 15, 37, 29] -> Player 3 wins', () => {
    const players = [1, 2, 3, 4, 5, 6].map(n => ({ id: `p${n}`, name: `Player ${n}` }));
    const result = calculateFinalGameResult(players, [{ p1: 25, p2: 42, p3: 8, p4: 15, p5: 37, p6: 29 }], 1);
    expect(result.winnerIds).toEqual(['p3']);
    expect(result.standings[0].totalScore).toBe(8);
  });

  it('Test 5: Seven players [50, 36, 24, 12, 18, 7, 42] -> Player 6 wins', () => {
    const players = [1, 2, 3, 4, 5, 6, 7].map(n => ({ id: `p${n}`, name: `Player ${n}` }));
    const result = calculateFinalGameResult(
      players,
      [{ p1: 50, p2: 36, p3: 24, p4: 12, p5: 18, p6: 7, p7: 42 }],
      1
    );
    expect(result.winnerIds).toEqual(['p6']);
    expect(result.standings[0].totalScore).toBe(7);
  });

  it('Test 6: Numeric versus string comparison [2, 10, 100, 25] -> Player 1 wins with 2', () => {
    const players = [1, 2, 3, 4].map(n => ({ id: `p${n}`, name: `Player ${n}` }));
    const result = calculateFinalGameResult(players, [{ p1: 2, p2: 10, p3: 100, p4: 25 }], 1);
    expect(result.winnerIds).toEqual(['p1']);
    expect(result.standings.map(s => s.totalScore)).toEqual([2, 10, 25, 100]);
  });

  it('Test 7: Multiple rounds — lowest cumulative score wins even when another player wins final round', () => {
    const engine = new GameEngine(['p1', 'p2', 'p3', 'p4'], 3, 'K', undefined, true);

    // Round 1: p1 calls LC and wins (p1=0, p2=10, p3=5, p4=12)
    engine.hands.set('p1', buildHandForScore(2, 'r1_p1'));
    engine.hands.set('p2', buildHandForScore(10, 'r1_p2'));
    engine.hands.set('p3', buildHandForScore(5, 'r1_p3'));
    engine.hands.set('p4', buildHandForScore(12, 'r1_p4'));
    engine.activePlayerId = 'p1';
    engine.phase = 'SELECTING_DROP';
    engine.leastCount('p1');
    expect(engine.phase).toBe('ROUND_COMPLETE');

    // Round 2: p2 calls LC and wins (p1=25, p2=0, p3=15, p4=10)
    engine.startRound(2, 'K', true);
    engine.hands.set('p1', buildHandForScore(25, 'r2_p1'));
    engine.hands.set('p2', buildHandForScore(1, 'r2_p2'));
    engine.hands.set('p3', buildHandForScore(15, 'r2_p3'));
    engine.hands.set('p4', buildHandForScore(10, 'r2_p4'));
    engine.activePlayerId = 'p2';
    engine.phase = 'SELECTING_DROP';
    engine.leastCount('p2');
    expect(engine.phase).toBe('ROUND_COMPLETE');

    // Round 3 (Final): p1 gets 50 penalty or 50 hand, p3 calls LC and wins round 3 (p1=50, p2=8, p3=0, p4=15)
    engine.startRound(3, 'K', true);
    engine.hands.set('p1', buildHandForScore(50, 'r3_p1'));
    engine.hands.set('p2', buildHandForScore(8, 'r3_p2'));
    engine.hands.set('p3', buildHandForScore(3, 'r3_p3'));
    engine.hands.set('p4', buildHandForScore(15, 'r3_p4'));
    engine.activePlayerId = 'p3';
    engine.phase = 'SELECTING_DROP';
    engine.leastCount('p3');
    expect(engine.phase).toBe('GAME_COMPLETE');

    const finalResult = engine.getFinalResult();
    expect(finalResult.totals).toEqual({ p1: 75, p2: 18, p3: 20, p4: 37 });
    // Player 3 called LC in final round, but Player 2 has lowest cumulative score (18)
    expect(finalResult.winnerIds).toEqual(['p2']);
    expect(finalResult.isTie).toBe(false);
  });

  it('Test 8: Player order independence — winner ID stays identical in every array position', () => {
    const scoresById: Record<string, number>[] = [
      { alpha: 14, beta: 6, gamma: 21, delta: 33 },
      { alpha: 18, beta: 4, gamma: 15, delta: 9 },
    ];
    const baseIds = ['alpha', 'beta', 'gamma', 'delta'];

    for (let pos = 0; pos < baseIds.length; pos++) {
      const others = baseIds.filter(id => id !== 'beta');
      const reordered = [...others.slice(0, pos), 'beta', ...others.slice(pos)];
      const players = reordered.map(id => ({ id, name: id.toUpperCase() }));
      const result = calculateFinalGameResult(players, scoresById, 2);
      expect(result.winnerIds).toEqual(['beta']);
      expect(result.totals['beta']).toBe(10);
    }
  });

  it('Test 9: Host is not the winner when a non-host player has a lower cumulative score', () => {
    const players = [
      { id: 'host-player', name: 'Host' },
      { id: 'guest-1', name: 'Guest 1' },
      { id: 'guest-2', name: 'Guest 2' },
    ];
    const result = calculateFinalGameResult(
      players,
      [
        { 'host-player': 25, 'guest-1': 5, 'guest-2': 12 },
        { 'host-player': 30, 'guest-1': 8, 'guest-2': 14 },
      ],
      2
    );
    expect(result.winnerIds).toEqual(['guest-1']);
    expect(result.winnerIds).not.toContain('host-player');
  });

  it('Test 10: Legitimate zero score wins while missing or incomplete scores fail validation', () => {
    const players = [
      { id: 'p1', name: 'Player 1' },
      { id: 'p2', name: 'Player 2' },
      { id: 'p3', name: 'Player 3' },
    ];

    const legitimateZero = calculateFinalGameResult(
      players,
      [
        { p1: 14, p2: 0, p3: 9 },
        { p1: 8, p2: 0, p3: 11 },
      ],
      2
    );
    expect(legitimateZero.winnerIds).toEqual(['p2']);
    expect(legitimateZero.totals['p2']).toBe(0);

    // Missing score for p1 must throw rather than defaulting to 0
    expect(() =>
      calculateFinalGameResult(players, [{ p2: 10, p3: 15 } as Record<string, number>], 1)
    ).toThrow(/incomplete/i);

    // Incomplete round count must throw
    expect(() =>
      calculateFinalGameResult(players, [{ p1: 10, p2: 5, p3: 15 }], 2)
    ).toThrow(/incomplete/i);
  });

  it('Test 11: Tied scores — hand ties keep round alive; strictly lower 3rd player triggers penalty; cumulative ties produce co-winners', () => {
    // 11a. Two players tied for lowest hand score -> round continues
    const e1 = new GameEngine(['p1', 'p2', 'p3'], 2, 'K', undefined, true);
    e1.hands.set('p1', buildHandForScore(4, 'e1_p1'));
    e1.hands.set('p2', buildHandForScore(4, 'e1_p2'));
    e1.hands.set('p3', buildHandForScore(12, 'e1_p3'));
    e1.activePlayerId = 'p1';
    e1.phase = 'SELECTING_DROP';
    const r1 = e1.leastCount('p1');
    expect(r1.tie).toBe(true);
    expect(e1.phase).toBe('SELECTING_DROP');
    expect(e1.completedRoundScores).toHaveLength(0);

    // 11b. Three players tied for lowest hand score -> round continues
    const e2 = new GameEngine(['p1', 'p2', 'p3', 'p4'], 2, 'K', undefined, true);
    e2.hands.set('p1', buildHandForScore(3, 'e2_p1'));
    e2.hands.set('p2', buildHandForScore(3, 'e2_p2'));
    e2.hands.set('p3', buildHandForScore(3, 'e2_p3'));
    e2.hands.set('p4', buildHandForScore(9, 'e2_p4'));
    e2.activePlayerId = 'p2';
    e2.phase = 'SELECTING_DROP';
    const r2 = e2.leastCount('p2');
    expect(r2.tie).toBe(true);
    expect(e2.phase).toBe('SELECTING_DROP');
    expect(e2.completedRoundScores).toHaveLength(0);

    // 11c. Caller tied with another player while 3rd player has strictly lower score -> caller gets 50 penalty
    const e3 = new GameEngine(['p1', 'p2', 'p3'], 2, 'K', undefined, true);
    e3.hands.set('p1', buildHandForScore(4, 'e3_p1'));
    e3.hands.set('p2', buildHandForScore(4, 'e3_p2'));
    e3.hands.set('p3', buildHandForScore(2, 'e3_p3'));
    e3.activePlayerId = 'p1';
    e3.phase = 'SELECTING_DROP';
    const r3 = e3.leastCount('p1');
    expect(r3.penalty).toBe(true);
    expect(r3.scores).toEqual({ p1: 50, p2: 4, p3: 2 });
    expect(e3.phase).toBe('ROUND_COMPLETE');

    // 11d. Multiple players tied for lowest cumulative final score -> co-winners, no arbitrary selection
    const players = [1, 2, 3, 4].map(n => ({ id: `p${n}`, name: `Player ${n}` }));
    const tiedFinal = calculateFinalGameResult(
      players,
      [
        { p1: 0, p2: 14, p3: 7, p4: 20 },
        { p1: 15, p2: 18, p3: 8, p4: 12 },
      ],
      2
    );
    expect(tiedFinal.isTie).toBe(true);
    expect(tiedFinal.winnerIds).toEqual(['p1', 'p3']);
    expect(tiedFinal.standings.filter(s => s.isWinner).map(s => s.rank)).toEqual([1, 1]);
    expect(tiedFinal.standings.find(s => s.playerId === 'p2')?.rank).toBe(3);

    // 11e. All players tied -> all co-winners, nobody flagged as loser
    const allTied = calculateFinalGameResult(
      players,
      [{ p1: 10, p2: 10, p3: 10, p4: 10 }],
      1
    );
    expect(allTied.isTie).toBe(true);
    expect(allTied.winnerIds).toEqual(['p1', 'p2', 'p3', 'p4']);
    expect(allTied.loserIds).toEqual([]);
  });

  it('Test 12: Penalty handling — 50-point penalty applied once to caller and included in total', () => {
    const engine = new GameEngine(['p1', 'p2', 'p3', 'p4'], 2, 'K', undefined, true);

    // Round 1: p2 calls LC with 5 while p4 has 1 -> p2 gets 50 penalty
    engine.hands.set('p1', buildHandForScore(12, 'r1_p1'));
    engine.hands.set('p2', buildHandForScore(5, 'r1_p2'));
    engine.hands.set('p3', buildHandForScore(9, 'r1_p3'));
    engine.hands.set('p4', buildHandForScore(1, 'r1_p4'));
    engine.activePlayerId = 'p2';
    engine.phase = 'SELECTING_DROP';
    const res1 = engine.leastCount('p2');
    expect(res1.penalty).toBe(true);
    expect(engine.completedRoundScores[0]).toEqual({ p1: 12, p2: 50, p3: 9, p4: 1 });

    // Round 2: p2 calls LC with 2 and wins (0 pts)
    engine.startRound(2, 'K', true);
    engine.hands.set('p1', buildHandForScore(10, 'r2_p1'));
    engine.hands.set('p2', buildHandForScore(2, 'r2_p2'));
    engine.hands.set('p3', buildHandForScore(6, 'r2_p3'));
    engine.hands.set('p4', buildHandForScore(4, 'r2_p4'));
    engine.activePlayerId = 'p2';
    engine.phase = 'SELECTING_DROP';
    engine.leastCount('p2');
    expect(engine.phase).toBe('GAME_COMPLETE');

    const finalResult = engine.getFinalResult();
    expect(finalResult.totals).toEqual({ p1: 22, p2: 50, p3: 15, p4: 5 });
    expect(finalResult.winnerIds).toEqual(['p4']);
  });
});

describe('Parameterized Player-Count & Configuration Matrix (2 to 10+ Players)', () => {
  const configs: Array<{ players: number; cpp: CardsPerPlayer; decks: 2 | 3; rounds: number }> = [
    { players: 2, cpp: 5, decks: 2, rounds: 1 },
    { players: 3, cpp: 5, decks: 2, rounds: 2 },
    { players: 4, cpp: 7, decks: 2, rounds: 3 },
    { players: 5, cpp: 7, decks: 2, rounds: 5 },
    { players: 6, cpp: 9, decks: 2, rounds: 3 },
    { players: 7, cpp: 9, decks: 2, rounds: 5 },
    { players: 8, cpp: 7, decks: 2, rounds: 2 },
    { players: 9, cpp: 5, decks: 2, rounds: 3 },
    { players: 10, cpp: 5, decks: 2, rounds: 10 },
    { players: 8, cpp: 11, decks: 3, rounds: 3 },
    { players: 10, cpp: 9, decks: 3, rounds: 5 },
    { players: 12, cpp: 11, decks: 3, rounds: 2 },
    { players: 16, cpp: 5, decks: 2, rounds: 2 },
    { players: 27, cpp: 5, decks: 3, rounds: 2 },
  ];

  it.each(configs)(
    'computes accurate winner for $players players, $cpp cards/player, $decks decks, $rounds rounds',
    ({ players: playerCount, cpp, decks, rounds }) => {
      const playerIds = Array.from({ length: playerCount }, (_, idx) => `player-${idx + 1}`);
      const names = Object.fromEntries(playerIds.map((id, idx) => [id, `Player ${idx + 1}`]));
      const engine = new GameEngine(playerIds, rounds, 'K', names, true, cpp, decks);

      // Put the true overall winner near the middle/end (never index 0 host)
      const expectedWinnerIndex = Math.min(playerCount - 1, Math.max(1, Math.floor(playerCount / 2)));
      const expectedWinnerId = playerIds[expectedWinnerIndex];

      for (let r = 1; r <= rounds; r++) {
        if (r > 1) {
          engine.startRound(r, 'K', true);
        }
        for (const pId of playerIds) {
          expect(engine.hands.get(pId)).toHaveLength(cpp);
        }

        // Make a DIFFERENT player (index 0) call Least Count in the final round when there are multiple rounds
        const roundCallerId = rounds > 1 && r === rounds ? playerIds[0] : expectedWinnerId;

        for (let i = 0; i < playerIds.length; i++) {
          const pId = playerIds[i];
          if (pId === roundCallerId) {
            // Caller has 1 point (uniquely lowest when caller != expectedWinnerId only if expectedWinnerId has > 1)
            engine.hands.set(pId, buildHandForScore(1, `r${r}_${pId}`));
          } else if (pId === expectedWinnerId) {
            // Give overall winner low score 2 in round r (or 1 when they are caller)
            engine.hands.set(pId, buildHandForScore(2, `r${r}_${pId}`));
          } else {
            // Other players get larger scores so expectedWinnerId always finishes strictly lowest cumulatively
            engine.hands.set(pId, buildHandForScore(10 + i + r, `r${r}_${pId}`));
          }
        }

        engine.activePlayerId = roundCallerId;
        engine.phase = 'SELECTING_DROP';
        const outcome = engine.leastCount(roundCallerId);
        expect(outcome.success).toBe(true);
      }

      expect(engine.phase).toBe('GAME_COMPLETE');
      const finalResult = engine.getFinalResult();
      expect(finalResult.winnerIds).toEqual([expectedWinnerId]);
      expect(finalResult.standings[0].playerId).toBe(expectedWinnerId);
      expect(finalResult.standings[0].isWinner).toBe(true);
    }
  );
});



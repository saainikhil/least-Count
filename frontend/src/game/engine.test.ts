import { describe, expect, it } from 'vitest';
import { GameEngine, getCardValue, scoreHand, createDecksForPlayers } from './engine';

describe('Frontend Core Engine Exports', () => {
  it('correctly scores cards and hands in frontend', () => {
    expect(getCardValue({ id: '1', rank: 'A', suit: 'spades', deckId: 1 })).toBe(1);
    expect(getCardValue({ id: '2', rank: 'J', suit: 'hearts', deckId: 1 })).toBe(10);
  });

  it('can initialize engine for system bot mode', () => {
    const engine = new GameEngine(['Player', 'System Bot'], 5, 'J');
    expect(engine.players).toEqual(['Player', 'System Bot']);
    expect(engine.jokerRank).toBe('J');
  });

  it('supports exactly two or three deck configurations', () => {
    expect(createDecksForPlayers(4, 5, 2)).toHaveLength(104);
    expect(createDecksForPlayers(8, 11, 3)).toHaveLength(156);
  });
});

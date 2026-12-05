import React, { useState, useEffect } from 'react';
import { CardsPerPlayer } from '../types/game';

const CARDS_PER_PLAYER_OPTIONS: CardsPerPlayer[] = [5, 7, 9, 11];

function snapToValidCPP(raw: number): CardsPerPlayer {
  // Find nearest valid value
  let nearest = CARDS_PER_PLAYER_OPTIONS[0];
  let minDist = Math.abs(raw - nearest);
  for (const v of CARDS_PER_PLAYER_OPTIONS) {
    const d = Math.abs(raw - v);
    if (d < minDist) { minDist = d; nearest = v; }
  }
  return nearest;
}

interface FriendsPageProps {
  initialRoomCode?: string;
  defaultName?: string;
  onCreateRoom: (name: string, players: number, rounds: number, cardsPerPlayer: CardsPerPlayer, decksCount: 2 | 3, scoreVisible: boolean) => void;
  onJoinRoom: (name: string, roomCode: string) => void;
  onBack: () => void;
  notice?: string;
}

export const FriendsPage: React.FC<FriendsPageProps> = ({
  initialRoomCode = '',
  defaultName = '',
  onCreateRoom,
  onJoinRoom,
  onBack,
  notice,
}) => {
  const [displayName, setDisplayName] = useState(defaultName);
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [playersInput, setPlayersInput] = useState('4');
  const [roundsInput, setRoundsInput] = useState('10');
  const [cardsPerPlayer, setCardsPerPlayer] = useState<CardsPerPlayer>(5);
  const [decksCount, setDecksCount] = useState<2 | 3>(2);
  const [scoreVisible, setScoreVisible] = useState(false);
  const [localNotice, setLocalNotice] = useState('');

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode);
    }
  }, [initialRoomCode]);

  useEffect(() => {
    if (defaultName) {
      setDisplayName(prev => prev || defaultName);
    }
  }, [defaultName]);

  const handleCreateSubmit = () => {
    setLocalNotice('');
    if (!displayName.trim()) {
      setLocalNotice('Please enter your display name.');
      return;
    }
    const p = parseInt(playersInput, 10);
    if (isNaN(p) || p < 2) {
      setLocalNotice('At least 2 players are required.');
      return;
    }
    const r = parseInt(roundsInput, 10);
    if (isNaN(r) || r < 1) {
      setLocalNotice('At least 1 round is required.');
      return;
    }
    if (p * cardsPerPlayer + 20 > decksCount * 52) {
      setLocalNotice(`The selected ${decksCount} decks are not enough for ${p} players with ${cardsPerPlayer} cards each. Choose 3 decks.`);
      return;
    }
    onCreateRoom(displayName.trim(), p, r, cardsPerPlayer, decksCount, scoreVisible);
  };

  // Slider index → value mapping
  const sliderIndex = CARDS_PER_PLAYER_OPTIONS.indexOf(cardsPerPlayer);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idx = parseInt(e.target.value, 10);
    setCardsPerPlayer(CARDS_PER_PLAYER_OPTIONS[idx] ?? 5);
  };

  return (
    <main className="app simple-screen">
      <button className="back-link" onClick={onBack}>
        ← Back to Main Menu
      </button>

      <div className="friends-heading">
        <h2>Play with friends</h2>
      </div>

      <label className="shared-display-name" htmlFor="friends-display-name">
        Display Name
        <input
          id="friends-display-name"
          name="friends-display-name"
          type="text"
          placeholder="Enter your name"
          value={displayName}
          onChange={e => setDisplayName(e.target.value)}
        />
      </label>

      <div className="room-grid">
        {/* Create Room Form */}
        <section className="simple-card">
          <h3>Create room</h3>

          <label className="deck-select-label">
            Number of Decks
            <select value={decksCount} onChange={e => setDecksCount(Number(e.target.value) === 3 ? 3 : 2)}>
              <option value={2}>2 Decks — 104 cards (Default)</option>
              <option value={3}>3 Decks — 156 cards (Optional)</option>
            </select>
          </label>

          <div className="room-settings-row">
          <label>
            Number of Players
            <div className="counter">
              <button
                type="button"
                onClick={() => {
                  const val = parseInt(playersInput, 10) || 2;
                  setPlayersInput(String(Math.max(2, val - 1)));
                }}
              >
                −
              </button>
              <input
                type="number"
                min={2}
                value={playersInput}
                onChange={e => setPlayersInput(e.target.value)}
                className="counter-input"
              />
              <button
                type="button"
                onClick={() => {
                  const val = parseInt(playersInput, 10) || 2;
                  setPlayersInput(String(val + 1));
                }}
              >
                +
              </button>
            </div>
          </label>

          <label>
            Number of Rounds
            <div className="counter">
              <button
                type="button"
                onClick={() => {
                  const val = parseInt(roundsInput, 10) || 1;
                  setRoundsInput(String(Math.max(1, val - 1)));
                }}
              >
                −
              </button>
              <input
                type="number"
                min={1}
                value={roundsInput}
                onChange={e => setRoundsInput(e.target.value)}
                className="counter-input"
              />
              <button
                type="button"
                onClick={() => {
                  const val = parseInt(roundsInput, 10) || 0;
                  setRoundsInput(String(val + 1));
                }}
              >
                +
              </button>
            </div>
          </label>
          </div>

          {/* Cards Per Player Slider */}
          <label className="cpp-label">
            <span className="cpp-label-row">
              Cards per Player: <strong className="cpp-value">{cardsPerPlayer}</strong>
            </span>
            <div className="cpp-slider-wrapper">
              <input
                type="range"
                min={0}
                max={3}
                step={1}
                value={sliderIndex}
                onChange={handleSliderChange}
                className="cpp-slider"
                aria-label="Cards per player"
              />
              <div className="cpp-ticks">
                {CARDS_PER_PLAYER_OPTIONS.map((v, i) => (
                  <span
                    key={v}
                    className={`cpp-tick${i === sliderIndex ? ' cpp-tick-active' : ''}`}
                  >
                    {v}
                  </span>
                ))}
              </div>
            </div>
          </label>

          {/* Score Visibility Toggle */}
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={scoreVisible}
              onChange={e => setScoreVisible(e.target.checked)}
              className="toggle-checkbox"
            />
            <span className="toggle-text">
              Show Scores to Players
              <small>When off, only the host can see scores</small>
            </span>
          </label>

          <button className="cta" onClick={handleCreateSubmit}>
            CREATE ROOM
          </button>
        </section>

        {/* Join Room Form */}
        <section className="simple-card">
          <h3>Join room</h3>

          <label htmlFor="join-room-code">
            Room ID / Code
            <input
              id="join-room-code"
              name="join-room-code"
              type="text"
              placeholder="e.g. LC-8F42K"
              value={roomCode}
              onChange={e => setRoomCode(e.target.value.toUpperCase())}
            />
          </label>

          <button className="cta secondary" onClick={() => onJoinRoom(displayName.trim(), roomCode)}>
            JOIN ROOM
          </button>
        </section>
      </div>

      {(localNotice || notice) && <p className="status status-error">{localNotice || notice}</p>}
    </main>
  );
};

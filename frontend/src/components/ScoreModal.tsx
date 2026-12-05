import React from 'react';
import { PlayerInfo } from '../types/game';

interface ScoreModalProps {
  players: PlayerInfo[];
  completedScores: Record<string, number>[];
  totalRounds?: number;
  isHost?: boolean;
  scoreVisible?: boolean;
  onClose: () => void;
}

export const ScoreModal: React.FC<ScoreModalProps> = ({
  players,
  completedScores,
  totalRounds = 10,
  isHost = false,
  scoreVisible = true,
  onClose,
}) => {
  const canView = isHost || scoreVisible;

  if (!canView) {
    return (
      <div className="modal-backdrop" onClick={onClose}>
        <div className="score-modal" onClick={e => e.stopPropagation()}>
          <button className="close-btn" onClick={onClose}>✕</button>
          <h2>SCOREBOARD</h2>
          <p className="score-hidden-notice">
            🔒 Score visibility is currently disabled by the host.
          </p>
        </div>
      </div>
    );
  }

  const roundCount = Math.max(totalRounds, completedScores.length);
  const roundIndices = Array.from({ length: roundCount }, (_, i) => i);
  const isGameFinished = completedScores.length >= roundCount;

  const totals: Record<string, number> = {};
  const hasCompleteScores: Record<string, boolean> = {};
  for (const p of players) {
    totals[p.id] = 0;
    hasCompleteScores[p.id] = completedScores.length >= roundCount;
  }
  for (const round of completedScores) {
    for (const p of players) {
      const roundScore = round?.[p.id];
      if (typeof roundScore === 'number' && Number.isFinite(roundScore)) {
        totals[p.id] += roundScore;
      } else {
        hasCompleteScores[p.id] = false;
      }
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="score-modal" onClick={e => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>
          ✕
        </button>
        <h2>SCOREBOARD</h2>
        <p className="subtitle">
          Completed Rounds History ({completedScores.length}/{roundCount})
        </p>

        <div className="table-wrapper">
          <table className="score-table">
            <thead>
              <tr>
                <th className="round-col-header">ROUND</th>
                {players.map(p => (
                  <th key={p.id} className="player-col-header">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {roundIndices.map(i => (
                <tr key={i}>
                  <td className="round-name">ROUND {i + 1}</td>
                  {players.map(p => {
                    const roundScore = completedScores[i]?.[p.id];
                    return (
                      <td key={p.id} className={`score-value${roundScore === undefined ? ' empty-round' : ''}`}>
                        {roundScore !== undefined ? roundScore : '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="total-row">
                <td className="total-label">TOTAL</td>
                {players.map(p => (
                  <td key={p.id} className="total-score">
                    {isGameFinished && hasCompleteScores[p.id] ? totals[p.id] : '—'}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};

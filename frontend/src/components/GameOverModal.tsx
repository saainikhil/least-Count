import React from 'react';
import { FinalGameResult, PlayerInfo } from '../types/game';
import { calculateFinalGameResult } from '../game/engine';

interface GameOverModalProps {
  players: PlayerInfo[];
  completedScores: Record<string, number>[];
  finalResult?: FinalGameResult;
  totalRounds?: number;
  isHost?: boolean;
  scoreVisible?: boolean;
  onReturnToHome: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  players,
  completedScores,
  finalResult,
  totalRounds,
  isHost = false,
  scoreVisible = true,
  onReturnToHome,
}) => {
  if (!isHost && !scoreVisible) {
    return (
      <div className="modal-backdrop">
        <div className="game-over-modal">
          <div className="trophy-header">🏆</div>
          <h1>GAME COMPLETE</h1>
          <p className="score-hidden-notice">Final scores are hidden by the host.</p>
          <button className="cta" onClick={onReturnToHome}>
            MAIN MENU
          </button>
        </div>
      </div>
    );
  }

  let resolvedResult: FinalGameResult | null = finalResult ?? null;
  if (!resolvedResult) {
    try {
      resolvedResult = calculateFinalGameResult(
        players.map(p => ({ id: p.id, name: p.name })),
        completedScores,
        totalRounds,
      );
    } catch {
      resolvedResult = null;
    }
  }

  if (!resolvedResult || resolvedResult.standings.length === 0) {
    return (
      <div className="modal-backdrop">
        <div className="game-over-modal">
          <div className="trophy-header">🏆</div>
          <h1>GAME COMPLETE</h1>
          <p className="score-hidden-notice">Score data is incomplete or unavailable.</p>
          <button className="cta" onClick={onReturnToHome}>
            MAIN MENU
          </button>
        </div>
      </div>
    );
  }

  const winners = resolvedResult.standings.filter(s => s.isWinner);
  const winnerLabel = winners.map(w => w.name).join(' & ');

  return (
    <div className="modal-backdrop">
      <div className="game-over-modal">
        <div className="trophy-header">🏆</div>
        <h1>GAME COMPLETE</h1>
        <p className="winner-announcement">
          {resolvedResult.isTie ? (
            <>
              <strong>{winnerLabel}</strong> TIE FOR THE WIN!
            </>
          ) : (
            <>
              <strong>{winnerLabel}</strong> WINS THE GAME!
            </>
          )}
        </p>

        <div className="final-scoreboard">
          <h3>FINAL CUMULATIVE SCORES</h3>
          <table className="score-table">
            <thead>
              <tr>
                <th>RANK</th>
                <th>PLAYER</th>
                <th>CUMULATIVE SCORE</th>
              </tr>
            </thead>
            <tbody>
              {resolvedResult.standings.map(standing => (
                <tr
                  key={standing.playerId}
                  className={standing.isWinner ? 'winner-row' : standing.isLoser ? 'loser-row' : ''}
                >
                  <td className="rank-col">#{standing.rank}</td>
                  <td className="player-name">
                    {standing.name}{' '}
                    {standing.isWinner && (resolvedResult!.isTie ? '👑 (CO-WINNER)' : '👑 (WINNER)')}{' '}
                    {standing.isLoser && '💀 (LOSER)'}
                  </td>
                  <td className="total-score">{standing.totalScore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button className="cta" onClick={onReturnToHome}>
          MAIN MENU
        </button>
      </div>
    </div>
  );
};

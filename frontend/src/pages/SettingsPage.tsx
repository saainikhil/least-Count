import React from 'react';
import { AppearanceOptions } from '../components/AppearanceOptions';

interface SettingsPageProps {
  theme: string;
  font: string;
  cardStyle: string;
  soundEnabled?: boolean;
  onThemeChange: (t: string) => void;
  onFontChange: (f: string) => void;
  onCardStyleChange: (c: string) => void;
  onSoundChange?: (enabled: boolean) => void;
  onBack: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  theme,
  font,
  cardStyle,
  soundEnabled = true,
  onThemeChange,
  onFontChange,
  onCardStyleChange,
  onSoundChange,
  onBack,
}) => {
  return (
    <main className="app simple-screen settings-screen">
      <button className="back-link" onClick={onBack}>
        ← Back to Main Menu
      </button>

      <div className="simple-card settings-card">
        <header className="settings-header">
          <h2>Settings</h2>
          <label className="toggle-label settings-toggle-label">
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={e => onSoundChange?.(e.target.checked)}
              className="toggle-checkbox"
              aria-label="Sound Effects"
            />
            <span className="toggle-text">
              Sound Effects
              <small>{soundEnabled ? 'Enabled — will play when implemented' : 'Disabled'}</small>
            </span>
          </label>
        </header>

        <AppearanceOptions
          theme={theme}
          font={font}
          cardStyle={cardStyle}
          onThemeChange={onThemeChange}
          onFontChange={onFontChange}
          onCardStyleChange={onCardStyleChange}
        />
      </div>
    </main>
  );
};

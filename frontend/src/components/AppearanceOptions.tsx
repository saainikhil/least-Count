import React from 'react';

export interface AppearanceOptionsProps {
  theme: string;
  font: string;
  cardStyle: string;
  onThemeChange: (theme: string) => void;
  onFontChange: (font: string) => void;
  onCardStyleChange: (cardStyle: string) => void;
}

export const AppearanceOptions: React.FC<AppearanceOptionsProps> = ({
  theme,
  font,
  cardStyle,
  onThemeChange,
  onFontChange,
  onCardStyleChange,
}) => (
  <div className="settings-columns">
    <fieldset className="settings-choice-group settings-theme-section">
      <legend>Themes / Backgrounds</legend>
      <div className="theme-preview-grid">
        {([
          ['Classic', 'Classic Green'],
          ['TrueBlack', 'True Black'],
          ['Premium', 'Emerald & Gold'],
          ['RoyalBlue', 'Royal Blue'],
          ['RedYellow', 'Red & Yellow'],
          ['Midnight', 'Midnight Purple'],
          ['Sandstone', 'Sandstone & Cocoa'],
        ] as const).map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={`theme-preview theme-preview-${value}${theme === value ? ' selected' : ''}`}
            aria-pressed={theme === value}
            onClick={() => onThemeChange(value)}
          >
            <span className="theme-preview-surface"><i /><i /><i /></span>
            <strong>{label}</strong>
          </button>
        ))}
      </div>
    </fieldset>

    <fieldset className="settings-choice-group settings-font-section">
      <legend>Fonts</legend>
      <div className="font-preview-grid">
        {([
          ['DM Sans', 'DM Sans'],
          ['Inter', 'Inter'],
          ['Poppins', 'Poppins'],
          ['Roboto', 'Roboto'],
          ['System', 'System Default'],
        ] as const).map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={`font-preview font-preview-${value.replace(/\s/g, '')}${font === value ? ' selected' : ''}`}
            aria-pressed={font === value}
            onClick={() => onFontChange(value)}
          >
            <span className="font-preview-sample" aria-hidden="true">LeastCount</span>
            <strong>{label}</strong>
          </button>
        ))}
      </div>
    </fieldset>

    <fieldset className="settings-choice-group settings-card-section">
      <legend>Card Styles</legend>
      <div className="card-style-grid">
        {([
          ['Classic', 'Classic'],
          ['RoyalGold', 'Royal Gold'],
          ['Vintage', 'Vintage'],
          ['Neon', 'Neon'],
          ['ModernGeometric', 'Geometric'],
          ['Glossy', 'Glossy'],
          ['Black', 'Black & White'],
          ['RedYellow', 'Red & Yellow'],
          ['Ocean', 'Ocean Blue'],
          ['ObsidianGold', 'Obsidian Gold'],
          ['Forest', 'Forest Green'],
          ['Sandstone', 'Sandstone & Cocoa'],
        ] as const).map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={`card-style-preview card-style-${value}${cardStyle === value ? ' selected' : ''}`}
            aria-pressed={cardStyle === value}
            onClick={() => onCardStyleChange(value)}
          >
            <span className={`card-style-mini card-style-mini-${value}`} aria-hidden="true"><b>A</b><i>♠</i></span>
            <strong>{label}</strong>
          </button>
        ))}
      </div>
    </fieldset>
  </div>
);

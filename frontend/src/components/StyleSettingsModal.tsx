import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AppearanceOptions, AppearanceOptionsProps } from './AppearanceOptions';

interface StyleSettingsModalProps extends AppearanceOptionsProps {
  onClose: () => void;
}

export const StyleSettingsModal: React.FC<StyleSettingsModalProps> = ({
  onClose,
  ...options
}) => {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="style-settings-backdrop"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="style-settings-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="style-settings-title"
      >
        <header className="style-settings-header">
          <div>
            <h2 id="style-settings-title">Style Settings</h2>
            <p>Changes apply immediately to your game.</p>
          </div>
          <button
            type="button"
            className="style-settings-close"
            onClick={onClose}
            aria-label="Close Style Settings"
            autoFocus
          >
            ×
          </button>
        </header>
        <AppearanceOptions {...options} />
      </section>
    </div>,
    document.body,
  );
};

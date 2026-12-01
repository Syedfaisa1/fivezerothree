import React from 'react';
import { RotateCcw, X } from 'lucide-react';

interface SnackbarProps {
  id: number;
  message: string;
  canUndo: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

export const Snackbar: React.FC<SnackbarProps> = ({
  id,
  message,
  canUndo,
  onUndo,
  onDismiss,
}) => {
  return (
    <div className="snackbar" role="status" aria-live="polite" key={id}>
      <span style={{ flex: 1 }}>{message}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {canUndo && (
          <button
            type="button"
            className="snackbar-undo"
            onClick={onUndo}
            aria-label="Undo last change"
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <RotateCcw size={13} /> Undo
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          style={{
            minWidth: 32,
            minHeight: 32,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#9DB0AA',
          }}
        >
          <X size={16} />
        </button>
      </div>
      <div className="snackbar-progress" />
    </div>
  );
};

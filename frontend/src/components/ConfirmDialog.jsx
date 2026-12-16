import React, { useEffect } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';

export default function ConfirmDialog({
  dialog,
  onClose,
}) {
  useEffect(() => {
    if (!dialog) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [dialog, onClose]);

  if (!dialog) return null;

  return (
    <div
      className="overlay"
      style={{ zIndex: 140 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', marginBottom: '0.75rem' }}>
          <div
            className="empty-state__icon"
            style={{
              width: 42,
              height: 42,
              background: dialog.destructive ? 'var(--danger-100)' : 'var(--green-100)',
              color: dialog.destructive ? 'var(--danger-600)' : 'var(--forest-900)',
            }}
          >
            {dialog.destructive ? <AlertTriangle size={20} /> : <ShieldCheck size={20} />}
          </div>
          <h2
            id="confirm-dialog-title"
            style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.25rem', color: 'var(--forest-900)' }}
          >
            {dialog.title}
          </h2>
        </div>

        <p style={{ margin: '0 0 1.25rem', fontSize: '0.92rem', color: 'var(--ink-600)', lineHeight: 1.55 }}>
          {dialog.message}
        </p>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={
              dialog.destructive
                ? { background: 'var(--danger-600)', borderColor: 'var(--danger-600)' }
                : undefined
            }
            onClick={() => {
              dialog.onConfirm();
              onClose();
            }}
          >
            {dialog.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

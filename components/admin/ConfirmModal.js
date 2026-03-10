'use client';

function clsx(...values) {
  return values.filter(Boolean).join(' ');
}

export default function ConfirmModal({
  open,
  title = 'Confirm Action',
  message = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  isLoading = false,
  tone = 'danger'
}) {
  if (!open) {
    return null;
  }

  const confirmClass =
    tone === 'danger'
      ? 'border border-red-300 bg-red-50 text-red-700 hover:border-red-400 hover:bg-red-100'
      : 'btn-primary';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-line bg-card/95 p-6 shadow-panel">
        <h3 className="text-lg font-semibold text-ink">{title}</h3>
        <p className="mt-2 text-sm text-pine/80">{message}</p>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onCancel} disabled={isLoading}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={clsx('btn', confirmClass)}
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

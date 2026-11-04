'use client';

export default function ManagementFormModal({
  open,
  onClose,
  title,
  children,
  footer,
  maxWidth = 720,
  wide = false,
  isAddNew = false,
  error = null,
}) {
  if (!open) return null;

  return (
    <div
      className="modal-overlay"
      role="presentation"
    >
      <div
        className="modal"
        style={{ maxWidth: wide ? 900 : maxWidth }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="management-form-modal-title"
      >
        <div className="modal-header">
          <h3 id="management-form-modal-title">{title}</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            &times;
          </button>
        </div>
        {error && (
          <div style={{
            padding: '12px 16px',
            margin: '16px 24px 0 24px',
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            borderRadius: 8,
            color: '#DC2626',
            fontSize: 14,
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}>
            <i className="bi bi-exclamation-circle" style={{ fontSize: 16 }} />
            {error}
          </div>
        )}
        <div className={`modal-body modal-body--form ${isAddNew ? 'add-new-modal' : ''}`}>{children}</div>
        {footer ? <div className="modal-footer">{footer}</div> : null}
      </div>
    </div>
  );
}
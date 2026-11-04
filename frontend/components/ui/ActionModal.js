'use client';

import styles from '../../styles/actionModal.module.css';

function LogoutIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M18 6L6 18M6 6l12 12" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function DisableIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
        stroke="#fff"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function UpdateIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M21 12a9 9 0 11-2.64-6.36M21 3v6h-6"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ActionModal({ modal, onClose }) {
  if (!modal) return null;

  const { type, variant, title, message, confirmLabel, cancelLabel, onConfirm, onCancel } = modal;

  const handleBackdrop = (e) => {
    if (e.target === e.currentTarget && type === 'confirm') {
      onCancel?.();
      onClose();
    }
  };

  if (type === 'success') {
    return (
      <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="action-modal-title">
        <div className={`${styles.panel} ${styles.successOnly}`}>
          <div className={`${styles.iconWrap} ${styles.iconWrapSuccess}`}>
            <UpdateIcon />
          </div>
          <h2 id="action-modal-title" className={styles.title}>{title}</h2>
          <p className={styles.message}>{message}</p>
        </div>
      </div>
    );
  }

  const iconWrapClass =
    variant === 'delete' ? styles.iconWrapDelete :
    variant === 'disable' ? styles.iconWrapDisable :
    variant === 'logout' ? styles.iconWrapLogout :
    styles.iconWrapLogout;

  const confirmClass =
    variant === 'delete' ? styles.btnConfirmDelete :
    variant === 'disable' ? styles.btnConfirmDisable :
    styles.btnConfirmLogout;

  const Icon = variant === 'delete' ? DeleteIcon : variant === 'disable' ? DisableIcon : LogoutIcon;

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="action-modal-title">
      <div className={styles.panel}>
        <div className={`${styles.iconWrap} ${iconWrapClass}`}>
          <Icon />
        </div>
        <h2 id="action-modal-title" className={styles.title}>{title}</h2>
        <p className={styles.message}>{message}</p>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.btnCancel}
            onClick={() => {
              onCancel?.();
              onClose();
            }}
          >
            {cancelLabel || 'Cancel'}
          </button>
          <button
            type="button"
            className={`${styles.btnConfirm} ${confirmClass}`}
            onClick={() => {
              onConfirm?.();
              onClose();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

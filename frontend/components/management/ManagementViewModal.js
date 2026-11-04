'use client';
import React from 'react';
import jsPDF from 'jspdf';
import styles from '../../styles/managementModal.module.css';
import { capitalizeWords } from '../../lib/textFormat';

export function ViewField({ label, value, multiline = false, fullWidth = false }) {
  const raw = value == null || value === '' ? '—' : String(value);
  const formatted = raw === '—' ? raw : capitalizeWords(raw);
  const title = raw === '—' ? undefined : raw;

  return (
    <div style={{ display: 'flex', alignItems: multiline ? 'flex-start' : 'center' }}>
      <span
        className={styles.viewLabel}
        style={{
          fontWeight: '700',
          color: '#111827',
          fontSize: '15px',
          textTransform: 'none',
          letterSpacing: 'normal',
          marginBottom: 0,
          width: '160px',
          flexShrink: 0,
        }}
      >
        {label} :
      </span>
      <p
        className={multiline ? styles.viewValueMultiline : styles.viewValue}
        title={title}
        style={{
          margin: 0,
          marginLeft: '10px',
          color: '#000000',
          fontWeight: '500',
          fontSize: '15px',
          textOverflow: 'unset',
          whiteSpace: 'normal',
          wordBreak: 'break-word',
          textAlign: 'left'
        }}
      >
        {formatted}
      </p>
    </div>
  );
}

export function ViewSectionTitle({ children }) {
  return (
    <div
      className={styles.viewSectionTitle}
      style={{
        fontSize: '14px',
        fontWeight: '700',
        color: '#1a3a5c',
        paddingTop: '16px',
        borderTop: '1px solid #e2e8f0',
        marginTop: '12px',
        marginBottom: '4px',
        textAlign: 'center'
      }}
    >
      {children}
    </div>
  );
}

export default function ManagementViewModal({
  open,
  onClose,
  title,
  children,
  footer,
  maxWidth = 720,
  wide = false,
  headerExtra,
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
        aria-labelledby="management-view-modal-title"
      >
        <div className="modal-header" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 18px' }}>
          <h3 id="management-view-modal-title" style={{ margin: 0 }}>{title}</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {headerExtra}
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close" style={{ fontSize: '22px', color: '#fff', lineHeight: 1, cursor: 'pointer', padding: '2px 6px', background: 'none', border: 'none' }}>
              ×
            </button>
          </div>
        </div>
        <h4 style={{ textAlign: 'center', fontWeight: '700', marginBottom: '20px', fontSize: '18px', color: '#1a2b3c', fontFamily: "'Inter', sans-serif", marginTop: '16px' }}>Details</h4>
        <div className="modal-body modal-body--view">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>{children}</div>
        </div>
        {footer ? (
          <div className="modal-footer modal-footer--plain">
            <div className={styles.footerActions} style={{ display: 'flex', justifyContent: 'center', gap: '30px', width: '100%' }}>{footer}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
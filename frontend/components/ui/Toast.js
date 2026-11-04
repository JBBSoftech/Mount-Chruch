'use client';

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import 'bootstrap-icons/font/bootstrap-icons.css';

export default function Toast({ message, onClose, duration = 3000 }) {
  useEffect(() => {
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const toastElement = (
    <div style={{
      position: 'fixed',
      right: '20px',
      top: '30%',
      backgroundColor: '#EFF4F7',
      borderRadius: '34px',
      padding: '16px 20px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
      zIndex: 999999,
      minWidth: '280px',
      maxWidth: '400px',
    }}>
      <div style={{
        width: '32px',
        height: '32px',
        borderRadius: '50%',
        backgroundColor: '#22c55e',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        <i className="bi bi-check-lg" style={{
          color: '#ffffff',
          fontSize: '18px',
          fontWeight: 'bold',
        }}></i>
      </div>
      <span style={{
        color: '#000000',
        fontSize: '14px',
        fontWeight: '500',
        flex: 1,
      }}>
        {message}
      </span>
    </div>
  );

  return typeof window !== 'undefined' ? createPortal(toastElement, document.body) : null;
}

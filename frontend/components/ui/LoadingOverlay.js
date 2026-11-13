'use client';

import loadingStyles from '../../styles/loading.module.css';

export default function LoadingOverlay({ message = 'Loading…' }) {
  return (
    <div>
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(255, 255, 255, 0.9)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          backdropFilter: 'blur(4px)',
        }}
      >
        <div className={loadingStyles.loadingContainer}>
          <div className={loadingStyles.spinner} />
          <span className={loadingStyles.loadingText}>{message}</span>
        </div>
      </div>
    </div>
  );
}
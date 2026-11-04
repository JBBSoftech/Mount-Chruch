'use client';
import React from 'react';

export default function ToggleSwitch({ checked, onChange, disabled = false, label = '' }) {
  return (
    <div className="toggle-switch-container">
      <label className="toggle-switch">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          className="toggle-switch-input"
        />
        <span className="toggle-switch-slider"></span>
      </label>
      {label && <span className="toggle-switch-label">{label}</span>}
    </div>
  );
}

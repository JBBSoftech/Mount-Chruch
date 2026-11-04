'use client';

import { useRef, useState, useEffect } from 'react';
import api from '../../lib/api';
import Cookies from 'js-cookie';
import { useProfilePhotoUrl } from '../../hooks/useProfilePhotoUrl';

const DEFAULT_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%231e3a5f'/%3E%3Ccircle cx='50' cy='35' r='15' fill='%23fff'/%3E%3Cpath d='M25 75 Q50 55 75 75 L75 85 Q50 95 25 85 Z' fill='%23fff'/%3E%3C/svg%3E";

function roleLabel(role) {
  switch (role) {
    case 'SYSTEM_ADMIN':
      return 'System Admin';
    case 'SUPER_ADMIN':
      return 'Super Admin';
    case 'ADMIN':
      return 'Admin';
    default:
      return 'User';
  }
}

function CameraIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13" r="4" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {{ name?: string, email?: string, role?: string, photo?: string | null } | null} props.user
 * @param {(user: object) => void} [props.onUserUpdate]
 */
export default function ProfileModal({ open, onClose, user, onUserUpdate }) {
  const fileRef = useRef(null);
  const [storedPhoto, setStoredPhoto] = useState(user?.photo || null);
  const [localPreview, setLocalPreview] = useState(null);
  const [immediateDisplay, setImmediateDisplay] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const photoForResolve = storedPhoto || user?.photo || null;
  const { displayUrl: resolvedPhoto, loading: photoLoading } = useProfilePhotoUrl(photoForResolve);

  useEffect(() => {
    if (open) {
      setStoredPhoto(user?.photo || null);
      setLocalPreview(null);
      setImmediateDisplay(null);
      setError('');
    }
  }, [open, user?.photo]);

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  if (!open) return null;

  const displayPhoto = localPreview || immediateDisplay || resolvedPhoto || null;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (JPEG, PNG, or GIF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be 5 MB or smaller.');
      return;
    }

    setError('');
    const preview = URL.createObjectURL(file);
    setLocalPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return preview;
    });
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const res = await api.post('/auth/profile-photo', fd);
      const updated = res.data?.user;
      if (updated?.photo) {
        setStoredPhoto(updated.photo);
        setImmediateDisplay(updated.photoDisplayUrl || null);
        setLocalPreview(null);
        URL.revokeObjectURL(preview);
        onUserUpdate?.(updated);
        const stored = Cookies.get('user');
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            Cookies.set('user', JSON.stringify({ ...parsed, ...updated }), { expires: 7 });
          } catch {
            /* ignore */
          }
        }
      }
    } catch (err) {
      setLocalPreview(null);
      URL.revokeObjectURL(preview);
      setError(err.response?.data?.message || 'Failed to upload photo');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="profile-overlay" onClick={onClose} role="presentation">
      <div
        className="profile-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
      >
        <div className="profile-header">
          <h2 id="profile-modal-title" className="profile-header-title">
            Profile
          </h2>
          <button type="button" className="profile-close-x" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="profile-body">
          <div className="profile-avatar-wrap">
            <button
              type="button"
              className="profile-avatar-btn"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              aria-label="Update profile photo"
            >
              <img
                key={displayPhoto || 'default'}
                src={displayPhoto || DEFAULT_AVATAR}
                alt=""
                className="profile-avatar-img"
                onError={(ev) => {
                  if (!localPreview) ev.currentTarget.src = DEFAULT_AVATAR;
                }}
              />
              <span className="profile-camera-badge">
                <CameraIcon />
              </span>
              {(uploading || (photoLoading && photoForResolve && !localPreview)) && (
                <span className="profile-uploading">{uploading ? 'Uploading…' : 'Loading…'}</span>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
              className="profile-file-input"
              onChange={handleFileChange}
            />
          </div>

          {error && <p className="profile-error">{error}</p>}

          <h3 className="profile-name">{user?.name || 'Unknown User'}</h3>
          <p className="profile-email">{user?.email || ''}</p>
          <p className="profile-role">{roleLabel(user?.role)}</p>

          <button type="button" className="profile-close-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      <style jsx>{`
        .profile-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.55);
          z-index: 4000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1rem;
        }
        .profile-card {
          width: 100%;
          max-width: 380px;
          background: #fff;
          border-radius: none;
          overflow: hidden;
          box-shadow: 0 24px 48px rgba(15, 23, 42, 0.2);
          
        }
        .profile-header {
          background: #2D3E50;
          color: #fff;
          padding: 1rem 1.25rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          min-height: 171px;
         
        }
        .profile-header-title {
          margin: 0;
          font-size: 1.125rem;
          font-weight: 600;
          letter-spacing: 0.02em;
          margin-bottom:7pc;
         
        }
        .profile-close-x {
          background: none;
          border: none;
          color: #fff;
          font-size: 1.5rem;
          line-height: 1;
          cursor: pointer;
          padding: 0.25rem 0.5rem;
          opacity: 0.9;
          margin-bottom:7pc;
        }
        .profile-close-x:hover {
          opacity: 1;
        }
        .profile-body {
          padding: 3.5rem 1.5rem 1.75rem;
          text-align: center;
          position: relative;
        }
        .profile-avatar-wrap {
          position: absolute;
          left: 50%;
          top: 0;
          transform: translate(-50%, -50%);
        }
        .profile-avatar-btn {
          position: relative;
          width: 112px;
          height: 112px;
          border-radius: 50%;
          
          padding: 0;
          cursor: pointer;
          
          overflow: visible;
          box-shadow: 0 4px 14px rgba(30, 58, 95, 0.2);
        }
        .profile-avatar-btn:disabled {
          cursor: wait;
          opacity: 0.85;
        }
        .profile-avatar-img {
          width: 100%;
          height: 100%;
          border-radius: 50%;
          object-fit: cover;
          display: block;
        }
        .profile-camera-badge {
          position: absolute;
          right: 4px;
          bottom: 4px;
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: #1e3a5f;
          border: 2px solid #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
        }
        .profile-uploading {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: rgba(30, 58, 95, 0.65);
          color: #fff;
          font-size: 11px;
          font-weight: 600;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .profile-file-input {
          display: none;
        }
        .profile-error {
          color: #b91c1c;
          font-size: 0.8125rem;
          margin: 0 0 0.75rem;
        }
        .profile-name {
          margin: 0.5rem 0 0.35rem;
          font-size: 1.375rem;
          font-weight: 700;
          color: #33598D;
          letter-spacing: -0.02em;
        }
        .profile-email {
          margin: 0 0 0.25rem;
          font-size: 0.9375rem;
          color: #33598D;
          font-weight: 500;
        }
        .profile-role {
          margin: 0 0 1.5rem;
          font-size: 0.9375rem;
          color: #33598D;
          font-weight: 500;
        }
        .profile-close-btn {
          min-width: 120px;
          padding: 0.5rem 1.75rem;
          border-radius: 999px;
          border: 1px solid #0f172a;
          background: #fff;
          color: #0f172a;
          font-size: 0.9375rem;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        .profile-close-btn:hover {
          background: #f8fafc;
        }
      `}</style>
    </div>
  );
}
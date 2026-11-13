
'use client';

import { createContext, useCallback, useContext, useRef, useState } from 'react';
import ActionModal from '../components/ui/ActionModal';

const ActionModalContext = createContext(null);

export function ActionModalProvider({ children }) {
  const [modal, setModal] = useState(null);
  const resolveRef = useRef(null);
  const successTimerRef = useRef(null);

  const close = useCallback(() => {
    if (successTimerRef.current) {
      clearTimeout(successTimerRef.current);
      successTimerRef.current = null;
    }
    setModal(null);
    if (resolveRef.current) {
      resolveRef.current(false);
      resolveRef.current = null;
    }
  }, []);

  const confirmLogout = useCallback((onConfirm) => {
    setModal({
      type: 'confirm',
      variant: 'logout',
      title: 'Confirm Logout',
      message: 'Are you Sure you want to Logout ?',
      confirmLabel: 'Logout',
      cancelLabel: 'Cancel',
      onConfirm: () => {
        onConfirm?.();
      },
      onCancel: () => {},
    });
  }, []);

  const confirmDelete = useCallback(({ message, title } = {}) => {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setModal({
        type: 'confirm',
        variant: 'delete',
        title: title || 'Confirm Delete',
        message: message || 'Are you Sure you want to Delete?',
        confirmLabel: 'Delete',
        cancelLabel: 'Cancel',
        onConfirm: () => {
          resolve(true);
          resolveRef.current = null;
        },
        onCancel: () => {
          resolve(false);
          resolveRef.current = null;
        },
      });
    });
  }, []);

  const confirmDisable = useCallback(({ message, title, confirmLabel } = {}) => {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setModal({
        type: 'confirm',
        variant: 'disable',
        title: title || 'Confirm Action',
        message: message || 'Are you sure you want to proceed?',
        confirmLabel: confirmLabel || 'Confirm',
        cancelLabel: 'Cancel',
        onConfirm: () => {
          resolve(true);
          resolveRef.current = null;
        },
        onCancel: () => {
          resolve(false);
          resolveRef.current = null;
        },
      });
    });
  }, []);

  const showSuccess = useCallback(({ message, title, autoCloseMs = 2400 } = {}) => {
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    setModal({
      type: 'success',
      title: title || 'Submitted Successfully',
      message: message || 'Your changes have been submitted successfully.',
    });
    successTimerRef.current = setTimeout(() => {
      setModal(null);
      successTimerRef.current = null;
    }, autoCloseMs);
  }, []);

  const handleClose = useCallback(() => {
    if (modal?.type === 'confirm' && resolveRef.current) {
      resolveRef.current(false);
      resolveRef.current = null;
    }
    close();
  }, [modal, close]);

  return (
    <ActionModalContext.Provider value={{ confirmLogout, confirmDelete, confirmDisable, showSuccess }}>
      {children}
      <ActionModal modal={modal} onClose={handleClose} />
    </ActionModalContext.Provider>
  );
}

export function useActionModal() {
  const ctx = useContext(ActionModalContext);
  if (!ctx) {
    throw new Error('useActionModal must be used within ActionModalProvider');
  }
  return ctx;
}

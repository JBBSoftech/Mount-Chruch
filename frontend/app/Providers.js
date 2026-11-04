'use client';

import { ActionModalProvider } from '../context/ActionModalContext';
import { ToastProvider } from '../context/ToastContext';

export default function Providers({ children }) {
  return (
    <ActionModalProvider>
      <ToastProvider>{children}</ToastProvider>
    </ActionModalProvider>
  );
}
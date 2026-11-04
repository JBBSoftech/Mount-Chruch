'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Cookies from 'js-cookie';
import { useEnabledServices } from '../../hooks/useEnabledServices';
import { isServicesHubActivePath } from '../../lib/serviceHubLinks';
import { useActionModal } from '../../context/ActionModalContext';
import { useAuth } from '../../context/AuthContext';
import api from '../../lib/api';
import '@fortawesome/fontawesome-free/css/all.min.css';

const DASHBOARD_PREFETCH_ROUTES = [
  '/dashboard/system-admin',
  '/dashboard/admin',
  '/dashboard/churches',
  '/dashboard',
  '/dashboard/families',
  '/dashboard/members',
  '/dashboard/audit',
  '/dashboard/services/prayer-services',
  '/dashboard/services/church-services',
  '/dashboard/attendance',
  '/dashboard/service-config',
];

const DEFAULT_OPEN_GROUPS = {
  servicesHub: false,
  ministries: false,
  visiting: false,
  attendanceGroup: false,
};

if (typeof document !== 'undefined') {
  const STYLE_ID = '__sidebar_styles__';
  if (!document.getElementById(STYLE_ID)) {
    const el = document.createElement('style');
    el.id = STYLE_ID;
    el.textContent = `
      .sb-root {
        width: 240px;
        font-family: 'Public Sans', sans-serif;
        height: calc(100vh - 4rem - 30px);
        background: #33598D;
        border-radius: 0 100px 0 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        flex-shrink: 0;
        position: fixed;
        top: calc(4rem + 30px);
        left: 0;
        z-index: 1001;
        scrollbar-width: none;
        -ms-overflow-style: none;
      }
      .sb-root::-webkit-scrollbar { display: none; }

      .sb-header { padding: 30px 20px 18px; }
      .sb-title {
        font-size: 26px; font-weight: 400; color: #FFCC72;
        margin: 0; line-height: 1.2; letter-spacing: -0.2px;
        font-family: 'Public Sans', sans-serif !important;
      }
      .sb-role { font-size: 12px; color: rgba(255,255,255,0.50); margin: 4px 0 0; font-weight: 400; }

      .sb-nav {
        flex: 1; padding:14px 14px; display: flex; flex-direction: column;
        gap: 11px; overflow-y: auto; margin-bottom: 10px;
        overflow-anchor: none; scrollbar-width: none;
      }
      .sb-nav::-webkit-scrollbar { display: none; }

      .sb-card {
        display: flex; align-items: center; gap: 12px; width: 100%;
        padding: 12px 14px; background: #ffffff;
        color: #1d3a5c; font-size: 13.5px; font-weight: 500;
        font-family: 'Public Sans', sans-serif !important;
        text-decoration: none; cursor: pointer; border: none; outline: none;
        box-sizing: border-box; box-shadow: 0 1px 4px rgba(0,0,0,0.09);
        transition: background 0.12s; text-align: left;
      }
      .sb-card:hover  { background: #EDB85C; }
      .sb-card.active { background: #EDB85C; }

      .sb-card-icon {
        width: 30px; height: 30px; display: flex; align-items: center;
        justify-content: center; flex-shrink: 0; font-size: 17px; color: #33598D;
      }
      .sb-card-label { flex: 1; }
      .sb-card-chevron { font-size: 15px; color: #33598D; flex-shrink: 0; }

      .sb-sub-list { display: flex; flex-direction: column; gap: 7px; }
      .sb-sub-card {
        display: flex; align-items: center; gap: 11px; width: 100%;
        padding: 10px 14px; background: #ffffff;
        color: #1d3a5c; font-size: 13px; font-weight: 500;
        text-decoration: none; cursor: pointer; border: none; outline: none;
        box-sizing: border-box; box-shadow: 0 1px 3px rgba(0,0,0,0.07);
        transition: background 0.12s; text-align: left;
      }
      .sb-sub-card:hover  { background: #EDB85C; }
      .sb-sub-card.active { background: #EDB85C; }

      .sb-footer {
        padding: 10px 14px 22px; border-top: 1px solid rgba(255,255,255,0.10); margin-top: auto;
      }
      .sb-logout {
        display: flex; align-items: center; gap: 9px;
        width: 100%; padding: 15px 14px; background: #EDB85C; color: #475569;
        font-size: 14px; font-weight: 700; border: none;
        cursor: pointer; box-shadow: 0 1px 4px rgba(0,0,0,0.13); transition: background 0.13s;
      }
      .sb-logout:hover { background: #e5a94a; }

      .sb-credit {
        display: flex; align-items: center; justify-content: center; gap: 6px;
        margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.10);
        text-decoration: none; cursor: pointer;
      }
      .sb-credit-logo { width: 30px; height: 30px; object-fit: contain; }
      .sb-credit-text {
        font-size: 14px; color: rgba(255,255,255,80%); font-weight: 500; letter-spacing: 0.2px;
        font-family: 'Public Sans', sans-serif !important;
      }
      .sb-credit:hover .sb-credit-text { color: rgba(255,255,255,0.7); }
      .sb-credit:hover .sb-credit-logo { opacity: 0.8; }

      .sa-root {
        width: 240px; height: calc(100vh - 4rem - 30px); background: #f0f4f8; display: flex;
        flex-direction: column; overflow: hidden; flex-shrink: 0;
        position: fixed; top: calc(4rem + 30px); left: 0; z-index: 1001;
        border-right: 1px solid #dde4ee; scrollbar-width: none; -ms-overflow-style: none;
        font-family: 'Public Sans', sans-serif;
      }
      .sa-root::-webkit-scrollbar { display: none; }

      .sa-nav {
        flex: 1; padding: 14px 14px; display: flex; flex-direction: column;
        gap: 2px; overflow-y: auto;
      }
      .sa-section-label {
        font-size: 10px; font-weight: 700; letter-spacing: 0.08em; color: #8fa3bc;
        text-transform: uppercase; padding: 18px 10px 6px; margin: 0; user-select: none;
        font-family: 'Public Sans', sans-serif !important;
      }

      .sa-item {
        display: flex; align-items: center; gap: 11px; width: 100%; padding: 10px 12px;
        border-radius: 25px 0 0 25px; color: #3d5a7a; font-size: 13.5px; font-weight: 500;
        font-family: 'Public Sans', sans-serif !important;
        text-decoration: none; cursor: pointer; border: none; background: transparent;
        outline: none; box-sizing: border-box; transition: background 0.12s, color 0.12s;
        text-align: left;
      }
      .sa-item:hover  { background: #dde6f0; color: #1d3a5c; }
      .sa-item.active { background: #dde6f0; color: #1d3a5c; font-weight: 700; }

      .sa-item-icon {
        width: 26px; height: 26px; display: flex; align-items: center;
        justify-content: center; flex-shrink: 0; color: #4a7aad;
      }
      .sa-item.active .sa-item-icon { color: #1d3a5c; }
      .sa-item-label { flex: 1; }

      .sa-footer { padding: 10px 14px 28px; border-top: 1px solid #dde4ee; margin-top: auto; }
      .sa-logout {
        display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 12px;
        background: transparent; color: #3d5a7a; font-size: 13.5px; font-weight: 500;
        border: none; border-radius: 9px; cursor: pointer;
        transition: background 0.12s, color 0.12s; text-align: left;
      }
      .sa-logout:hover { background: #dde6f0; color: #1d3a5c; }
      .sa-logout-icon {
        width: 26px; height: 26px; display: flex; align-items: center;
        justify-content: center; color: #4a7aad; flex-shrink: 0;
      }

      .sa-credit {
        display: flex; align-items: center; justify-content: center; gap: 6px;
        margin-top: 10px; padding-top: 10px; border-top: 1px solid #dde4ee;
        text-decoration: none; cursor: pointer;
      }
      .sa-credit-logo { width: 14px; height: 14px; opacity: 0.55; object-fit: contain; }
      .sa-credit-text {
        font-size: 10.5px; color: #94a3b8; font-weight: 500; letter-spacing: 0.2px;
        font-family: 'Public Sans', sans-serif !important;
      }
      .sa-credit:hover .sa-credit-text { color: #5f7693; }
      .sa-credit:hover .sa-credit-logo { opacity: 0.8; }

      .adm-root {
        width: 220px;
        height: 100vh;
        background: #1e2b38;
        display: flex;
        flex-direction: column;
        font-family: 'Public Sans', sans-serif;
        position: fixed;
        top: 0;
        left: 0;
        z-index: 1001;
        overflow: hidden;
        scrollbar-width: none;
        -ms-overflow-style: none;
      }
      .adm-root::-webkit-scrollbar { display: none; }

      .adm-header { padding: 26px 20px 18px; border-bottom: 1px solid rgba(255,255,255,0.06); flex-shrink: 0; }
      .adm-title {
        font-size: 15px; font-weight: 800; color: #CBD5E1;
        letter-spacing: 0.07em; text-transform: uppercase; margin: 0;
      }

      .adm-nav {
        flex: 1;
        padding: 8px 0;
        display: flex;
        flex-direction: column;
        overflow-y: auto;
        overflow-x: hidden;
        scrollbar-width: thin;
        scrollbar-color: rgba(255,255,255,0.15) transparent;
        -ms-overflow-style: none;
        min-height: 0;
      }
      .adm-nav::-webkit-scrollbar { width: 4px; }
      .adm-nav::-webkit-scrollbar-track { background: transparent; }
      .adm-nav::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 4px; }
      .adm-nav::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.25); }

      .adm-item {
        display: flex; align-items: center; gap: 13px; padding: 13px 20px;
        cursor: pointer; transition: background 0.13s; text-decoration: none;
        border: none; background: transparent; width: 100%;
        box-sizing: border-box; text-align: left; flex-shrink: 0;
      }
      .adm-item:hover  { background: rgba(255, 255, 255, 0.08); }
      .adm-item.active { background: rgba(255, 255, 255, 0.08); }

      .adm-item-icon {
        width: 20px; height: 20px; display: flex; align-items: center;
        justify-content: center; flex-shrink: 0; font-size: 18px; color: #c9a050;
      }
      .adm-item-label {
        flex: 1; font-size: 11px; color: #CBD5E1; letter-spacing: 0.07em;
        text-transform: uppercase; font-family: 'Public Sans', sans-serif !important;
      }
      .adm-item-chevron {
        font-size: 13px; color: rgba(255,255,255,0.35);
        transition: transform 0.2s; flex-shrink: 0;
      }
      .adm-item-chevron.open { transform: rotate(180deg); }

      .adm-sub-list {
        max-height: 0; overflow: hidden;
        transition: max-height 0.3s ease; background: rgba(0,0,0,0.15);
      }
      .adm-sub-list.open { max-height: 1200px; }

      .adm-sub-item {
        display: flex; align-items: center; gap: 10px;
        padding: 10px 20px 10px 38px; cursor: pointer;
        transition: background 0.13s; text-decoration: none;
      }
      .adm-sub-item:hover  { background: rgba(255, 255, 255, 0.08); }
      .adm-sub-item.active { background: #EDB85C; }

      .adm-sub-dot {
        width: 5px; height: 5px; border-radius: 50%;
        background: rgba(201,160,80,0.45); flex-shrink: 0;
      }
      .adm-sub-icon {
        width: 18px; height: 18px; display: flex; align-items: center;
        justify-content: center; flex-shrink: 0; font-size: 15px; color: #c9a050;
      }
      .adm-sub-icon img { width: 18px; height: 18px; object-fit: contain; }
      .adm-sub-label { font-size: 12px; font-weight: 500; color: rgba(255,255,255,0.5); }
      .adm-sub-item.active .adm-sub-label { color: rgba(255,255,255,0.85); }

      .adm-footer {
        border-top: 1px solid rgba(255,255,255,0.06); padding: 6px 0 18px; flex-shrink: 0;
      }
      .adm-logout {
        display: flex; align-items: center; gap: 13px; padding: 13px 20px;
        cursor: pointer; background: transparent; border: none; width: 100%;
        transition: background 0.13s;
      }
      .adm-logout:hover { background: rgba(255,255,255,0.04); }
      .adm-logout-icon {
        width: 20px; height: 20px; display: flex; align-items: center;
        justify-content: center; color: #CBD5E1; flex-shrink: 0;
      }
      .adm-logout-label {
        font-size: 11.5px; font-weight: 700; color: #CBD5E1;
        letter-spacing: 0.07em; text-transform: uppercase;
      }

      .adm-credit {
        display: flex; align-items: center; justify-content: center; gap: 6px;
        margin-top: 4px; padding: 10px 20px 0; cursor: pointer; text-decoration: none;
      }
      .adm-credit-logo { width: 30px; height: 30px; object-fit: contain; }
      .adm-credit-text {
        font-size: 13px; color: rgba(255,255,255,0.35); font-weight: 600;
        letter-spacing: 0.06em; text-transform: uppercase;
        font-family: 'Public Sans', sans-serif !important;
      }
      .adm-credit:hover .adm-credit-text { color: rgba(255,255,255,0.6); }
      .adm-credit:hover .adm-credit-logo { opacity: 0.7; }

      /* ─── Mobile Responsive Styles ────────────────────────────────────────────────── */
      
      /* Mobile Sidebar Toggle Button */
      .sb-mobile-toggle {
        display: none;
        position: fixed;
        top: 20px;
        left: 10px;
        right: auto;
        z-index: 1002;
        background: #33598D;
        color: white;
        border: none;
        border-radius: 8px;
        padding: 10px 12px;
        cursor: pointer;
        box-shadow: 0 2px 8px rgba(0,0,0,0.2);
        font-size: 20px;
      }

      .sb-mobile-overlay {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.5);
        z-index: 1000;
      }

      /* Mobile ≤ 768px */
      @media (max-width: 768px) {
        .sb-mobile-toggle { display: flex; align-items: center; justify-content: center; }
        .sb-mobile-overlay { display: block; opacity: 0; pointer-events: none; transition: opacity 0.3s; }
        .sb-mobile-overlay.open { opacity: 1; pointer-events: auto; }

        .sb-root {
          transform: translateX(-100%);
          transition: transform 0.3s ease;
          width: 280px;
          max-width: 85vw;
        }
        .sb-root.open { transform: translateX(0); }

        .sa-root {
          transform: translateX(-100%);
          transition: transform 0.3s ease;
          width: 280px;
          max-width: 85vw;
        }
        .sa-root.open { transform: translateX(0); }

        .adm-root {
          transform: translateX(-100%);
          transition: transform 0.3s ease;
          width: 280px;
          max-width: 85vw;
        }
        .adm-root.open { transform: translateX(0); }

        .sb-header { padding: 20px 16px 14px; }
        .sb-title { font-size: 22px; }
        .sb-nav { padding: 10px 12px; }
        .sb-card, .sb-sub-card { padding: 10px 12px; font-size: 13px; }
        .sb-card-icon, .sb-sub-card .sb-card-icon { width: 26px; height: 26px; font-size: 16px; }
        .sb-footer { padding: 8px 12px 18px; }
        .sb-logout { padding: 12px 12px; font-size: 13px; }

        .sa-nav { padding: 10px 12px; }
        .sa-section-label { padding: 14px 8px 4px; font-size: 9px; }
        .sa-item { padding: 8px 10px; font-size: 13px; }
        .sa-item-icon { width: 24px; height: 24px; }
        .sa-footer { padding: 8px 12px 20px; }
        .sa-logout { padding: 8px 10px; font-size: 13px; }

        .adm-header { padding: 20px 16px 14px; }
        .adm-title { font-size: 13px; }
        .adm-nav { padding: 6px 0; }
        .adm-item { padding: 10px 16px; }
        .adm-item-icon { width: 18px; height: 18px; font-size: 16px; }
        .adm-item-label { font-size: 10px; }
        .adm-sub-item { padding: 8px 16px 8px 30px; }
        .adm-sub-icon { width: 16px; height: 16px; font-size: 14px; }
        .adm-sub-label { font-size: 11px; }
        .adm-footer { padding: 6px 0 14px; }
        .adm-logout { padding: 10px 16px; }
        .adm-logout-label { font-size: 10px; }
      }

      /* Mobile ≤ 480px */
      @media (max-width: 480px) {
        .sb-root, .sa-root, .adm-root {
          width: 260px;
          max-width: 90vw;
        }
        .sb-title { font-size: 20px; }
        .sb-card, .sb-sub-card { padding: 9px 11px; font-size: 12.5px; }
        .sb-card-icon { width: 24px; height: 24px; font-size: 15px; }
        .sa-item { padding: 7px 9px; font-size: 12.5px; }
        .adm-item { padding: 9px 14px; }
        .adm-item-label { font-size: 9.5px; }
      }
    `;
    document.head.appendChild(el);
  }
}

// ─── SVG Icons ─────────────────────────────────────────────────────────────────

const SA_ICONS = {
  dashboard:  <img src='\images\sy-dashboard.png' />,
  church:     <img src='\images\sy-churches.png' />,
  churchMgmt: <img src='\images\sy-church-management.png' />,
  logout: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  ),
};

const SUPER_ADMIN_ICONS = {
  dashboard:      <img src="/images/su-dashboard.png" />,
  families:       <img src="/images/su-familes.png" />,
  members:        <img src="/images/su-members.png" />,
  offerings:      <img src="/images/su-offerings.png" />,
  audit:          <img src="/images/su-audit.png" />,
  believers:      <img src="/images/su-visiting-on-belives.png" />,
  newBelievers:    <i className="fa-solid fa-cross"></i>,
  services:       <img src="/images/su-service.png" />,
  prayerService:  <img src="/images/su-prayer-service.png" />,
  churchService:  <img src="/images/su-church-service.png" />,
  attendance:     <img src="/images/su-attandence.png" />,
  sundayAtt:      <img src="/images/su-sunday.png" />,
  mainChurch:     <img src="/images/su-mainchurch.png" />,
  prayerRoom:     <img src="/images/su-prayer-room.png" />,
  management:     <img src="/images/su-members.png" />,
  mainMinister:   <img src="/images/su-mainchurch.png" />,
  prayerMinister: <img src="/images/su-prayer-room.png" />,
  missionaries:   <img src="/images/su-missionary.png" />,
  createAdmin:    <img src="/images/su-create-admin.png" />,
};

const ADMIN_ICONS = {
  families:       <img src="/images/ad-family.png" />,
  members:        <img src="/images/ad-family-members.png" />,
  offerings:      <img src="/images/ad-offering.png" />,
  believers:      <img src="/images/ad-visiting-in-belivers.png" />,
  newBelievers:    <i className="fa-solid fa-cross"></i>,
  services:       <img src="/images/adm-service.png" />,
  prayerService:  <img src="/images/ad-prayer-services.png" />,
  churchService:  <img src="/images/ad-church-services.png" />,
  attendance:     <img src="/images/ad-attendance.png" />,
  sundayAtt:      <img src="/images/ad-sunday-att.png" />,
  mainChurch:     <img src="/images/ad-main-church-attendance.png" />,
  prayerRoom:     <img src="/images/ad-prayer-room-attendance.png" />,
  management:     <img src="/images/ad-management.png" />,
  mainMinister:   <img src="/images/ad-main-church-ministries.png" />,
  prayerMinister: <img src="/images/ad-prayer-service-ministries.png" />,
  missionaries:   <img src="/images/ad-missionary.png" />,
  createAdmin:    <img src="/images/adm-create-admin.png" />,
};

const SYSTEM_ADMIN_NAV = [
  {
    section: 'System Administration',
    items: [
      { label: 'Dashboard',         href: '/dashboard/system-admin', icon: SA_ICONS.dashboard  },
      { label: 'Church Management', href: '/dashboard/admin',        icon: SA_ICONS.churchMgmt },
      { label: 'Churches',          href: '/dashboard/churches',     icon: SA_ICONS.church     },
    ],
  },
];

// ─── Helpers ───────────────────────────────────────────────────────────────────

function normPath(p) {
  return (p || '').toLowerCase();
}

function buildNav(user, enabledServices, churchCoreFeatures, icons) {
  const allowed = Array.isArray(user?.allowedServiceKeys) ? user.allowedServiceKeys : null;
  const shouldFilterAdmin      = user?.role === 'ADMIN'       && Array.isArray(allowed);
  const shouldFilterSuperAdmin = user?.role === 'SUPER_ADMIN' && churchCoreFeatures;

  const enabledServiceKeys          = new Set(enabledServices.map((s) => s.key));
  const isMainChurchMinisterEnabled = enabledServiceKeys.has('MainChurchMinister');
  const isPrayerRoomMinisterEnabled = enabledServiceKeys.has('PrayerRoomMinister');
  const isMissionaryReportEnabled   = enabledServiceKeys.has('missionary-monthly-report');
  const isStockDetailsEnabled       = enabledServiceKeys.has('stock-details');
  const isVehicleMaintainedEnabled  = enabledServiceKeys.has('vehicle-maintained');
  const isGensetMaintainedEnabled   = enabledServiceKeys.has('genset-maintained');
  const isAcMaintainedEnabled       = enabledServiceKeys.has('ac-maintained');

  const believerKeys        = ['care-cell', 'house-visiting', 'hospital-visiting'];
  const hasBelieverServices = enabledServices.some((s) => believerKeys.includes(s.key));

  // ── Ministries ──────────────────────────────────────────────────────────────
  const ministriesItems =
    user?.role === 'ADMIN' && Array.isArray(user.allowedServiceKeys)
      ? [
          ...(user.allowedServiceKeys.includes('MainChurchMinister')
            ? [{ label: 'Main Church Minister', href: '/dashboard/MainChurchMinister',                   icon: icons.mainMinister   }]
            : []),
          ...(user.allowedServiceKeys.includes('PrayerRoomMinister')
            ? [{ label: 'Prayer Room Minister',  href: '/dashboard/PrayerRoomMinister',                  icon: icons.prayerMinister }]
            : []),
          ...(user.allowedServiceKeys.includes('missionary-monthly-report') && isMissionaryReportEnabled
            ? [{ label: 'Missionaries',           href: '/dashboard/services/missionary-monthly-report', icon: icons.missionaries   }]
            : []),
        ]
      : user?.role === 'SUPER_ADMIN'
      ? [
          ...(enabledServiceKeys.has('MainChurchMinister')
            ? [{ label: 'Main Church Minister', href: '/dashboard/MainChurchMinister',                   icon: icons.mainMinister   }]
            : []),
          ...(enabledServiceKeys.has('PrayerRoomMinister')
            ? [{ label: 'Prayer Room Minister',  href: '/dashboard/PrayerRoomMinister',                  icon: icons.prayerMinister }]
            : []),
          ...(isMissionaryReportEnabled
            ? [{ label: 'Missionaries',           href: '/dashboard/services/missionary-monthly-report', icon: icons.missionaries   }]
            : []),
        ]
      : [
          ...(isMainChurchMinisterEnabled
            ? [{ label: 'Main Church Minister', href: '/dashboard/MainChurchMinister',                   icon: icons.mainMinister   }]
            : []),
          ...(isPrayerRoomMinisterEnabled
            ? [{ label: 'Prayer Room Minister',  href: '/dashboard/PrayerRoomMinister',                  icon: icons.prayerMinister }]
            : []),
          ...(isMissionaryReportEnabled
            ? [{ label: 'Missionaries',           href: '/dashboard/services/missionary-monthly-report', icon: icons.missionaries   }]
            : []),
        ];

  const isSundayAttendanceAllowed =
    (user?.role === 'SUPER_ADMIN' && enabledServiceKeys.has('attendance')) ||
    (user?.role === 'ADMIN' && allowed?.includes('attendance'));

  const isMainChurchMinisterAttendanceAllowed =
    ((user?.role === 'SUPER_ADMIN' && enabledServiceKeys.has('MainChurchMinisterAttendance')) ||
      (user?.role === 'ADMIN' && allowed?.includes('MainChurchMinisterAttendance')));

  const isPrayerRoomMinisterAttendanceAllowed =
    ((user?.role === 'SUPER_ADMIN' && enabledServiceKeys.has('PrayerRoomMinisterAttendance')) ||
      (user?.role === 'ADMIN' && allowed?.includes('PrayerRoomMinisterAttendance')));

  const prayerServiceItems = [
    { label: 'Morning Devotion',    href: '/dashboard/services/morning-devotion',    icon: <img src='\images\ad-morning.png' />,         key: 'morning-devotion'    },
    { label: 'Cry for Revival',     href: '/dashboard/services/cry-for-revival',     icon: <img src='\images\ad-cry.png' />,             key: 'cry-for-revival'     },
    { label: 'Rounds Prayer',       href: '/dashboard/services/rounds-prayer',       icon: <img src='\images\ad-round.png' />,           key: 'rounds-prayer'       },
    { label: 'Ministers Prayer',    href: '/dashboard/services/ministers-prayer',    icon: <img src='\images\ad-ministers.png' />,       key: 'ministers-prayer'    },
    { label: 'Blessing Prayer',     href: '/dashboard/services/blessing-prayer',     icon: <img src='\images\ad-blessing.png' />,        key: 'blessing-prayer'     },
    { label: 'Watchman Prayer',     href: '/dashboard/services/watchman-prayer',     icon: <img src='\images\ad-watchman.png' />,        key: 'watchman-prayer'     },
    { label: 'Womens Prayer',       href: '/dashboard/services/womens-prayer',       icon: <img src='\images\ad-womens.png' />,          key: 'womens-prayer'       },
    { label: 'Discipleship Prayer', href: '/dashboard/services/discipleship-prayer', icon: <img src='\images\ad-disciplenship.png' />,   key: 'discipleship-prayer' },
    { label: 'Breaking Prayer',     href: '/dashboard/services/breaking-prayer',     icon: <img src='\images\ad-breaking-prayer.png' />, key: 'breaking-prayer'     },
    { label: 'Gospel Ministry',     href: '/dashboard/services/gospel-ministry',     icon: <img src='\images\ad-gospel.png' />,          key: 'gospel-ministry'     },
    { label: 'Bible Study',         href: '/dashboard/services/bible-study',         icon: <img src='\images\ad-bible.png' />,           key: 'bible-study'         },
    { label: 'Fasting Prayer',      href: '/dashboard/services/fasting-prayer',      icon: <img src='\images\ad-fasting.png' />,         key: 'fasting-prayer'      },
    { label: 'Healing Prayer',      href: '/dashboard/services/healing-prayer',      icon: <img src='\images\ad-healing.png' />,         key: 'healing-prayer'      },
    { label: 'Preparation Prayer',  href: '/dashboard/services/preparation-prayer',  icon: <img src='\images\ad-preparation.png' />,     key: 'preparation-prayer'  },
  ];

  const churchServiceItems = [
{ label: 'Sunday Service',   href: '/dashboard/services/sunday',   icon: <img src='\images\ad-sunday.png'  />, key: 'sunday-mount'     },
{ label: 'Village Ministry Service', href: '/dashboard/services/village',  icon: <img src='\images\ad-village.png' />, key: 'village-service'  },
    { label: 'Service',                href: '/dashboard/services/service',         icon: <img src='\images\ad-service.png' />, key: 'service'         },
    { label: 'Promise Service',        href: '/dashboard/services/promise',         icon: <img src='\images\ad-promise.png' />, key: 'promise'         },
    { label: 'Baby Dedication',        href: '/dashboard/services/baby-dedication', icon: <img src='\images\ad-baby.png' />,    key: 'baby-dedication' },
    { label: 'Baptism Service',        href: '/dashboard/services/baptism',         icon: <img src='\images\ad-baptism.png' />, key: 'baptism'         },
    { label: 'Marriage Service',       href: '/dashboard/services/marriage',        icon: <img src='\images\ad-marriage.png' />,key: 'marriage'        },
    { label: 'Funeral Service',        href: '/dashboard/services/funeral',         icon: <img src='\images\ad-funeral.png' />, key: 'funeral'         },
    { label: 'Special Meeting',        href: '/dashboard/services/special-meeting', icon: <img src='\images\ad-special.png' />, key: 'special-meeting' },
    { label: 'Vision Fasting Prayer',  href: '/dashboard/services/vision-fasting',  icon: <img src='\images\ad-vision.png' />,  key: 'vision-fasting'  },
    { label: '40 Days Fasting Prayer', href: '/dashboard/services/fasting-40days',  icon: <img src='\images\ad-40-days.png' />, key: 'fasting-40days'  },
    { label: 'Revival Prayer Meeting', href: '/dashboard/services/revival-prayer',  icon: <img src='\images\ad-revival.png' />, key: 'revival-prayer'  },
    { label: 'Event Preparations',     href: '/dashboard/services/event-prep',      icon: <img src='\images\ad-event.png' />,   key: 'event-prep'      },
  ];

  const visitingBelieversItems = [
    { label: 'Care Cell',         href: '/dashboard/services/care-cell',         icon: '🏠', key: 'care-cell'         },
    { label: 'House Visiting',    href: '/dashboard/services/house-visiting',    icon: '🏠', key: 'house-visiting'    },
    { label: 'Hospital Visiting', href: '/dashboard/services/hospital-visiting', icon: '🏥', key: 'hospital-visiting' },
  ];

  const stockItems = [
    { label: 'Stocks', href: '/dashboard/stocks/stock-details', icon: <i className="fa-solid fa-file-invoice-dollar"></i>, key: 'stock-details' },
  ];

  const filteredChurchServiceItems = shouldFilterAdmin
    ? churchServiceItems.filter((item) => allowed.includes(item.key))
    : shouldFilterSuperAdmin
    ? churchServiceItems.filter((item) => enabledServiceKeys.has(item.key))
    : churchServiceItems;

  const filteredPrayerServiceItems = shouldFilterAdmin
    ? prayerServiceItems.filter((item) => allowed.includes(item.key))
    : shouldFilterSuperAdmin
    ? prayerServiceItems.filter((item) => enabledServiceKeys.has(item.key))
    : prayerServiceItems;

  const filteredVisitingBelieversItems = shouldFilterAdmin
    ? visitingBelieversItems.filter((item) => allowed.includes(item.key))
    : shouldFilterSuperAdmin
    ? visitingBelieversItems.filter((item) => enabledServiceKeys.has(item.key))
    : visitingBelieversItems;

  const filteredStockItems = shouldFilterAdmin
    ? stockItems.filter((item) => allowed.includes(item.key))
    : shouldFilterSuperAdmin
    ? stockItems.filter((item) => enabledServiceKeys.has(item.key))
    : stockItems;

  // ── ADMIN branch ─────────────────────────────────────────────────────────────
  if (user?.role === 'ADMIN') {
    const mainItems = [
      { label: 'Families',       href: '/dashboard/families',           icon: icons.families,  key: 'families'  },
      { label: 'Family Members', href: '/dashboard/members',            icon: icons.members,   key: 'members'   },
      { label: 'Offerings',      href: '/dashboard/services/offerings', icon: icons.offerings, key: 'offerings' },
    ];

    const believerItem = hasBelieverServices
      ? [{ label: 'Visitors In Believers', href: '/dashboard/services/believers', icon: icons.believers, key: 'believers-hub' }]
      : [];

    const newBelieversItem = (churchCoreFeatures?.newBelievers === false)
      ? []
      : [{ label: 'New Believers', href: '/dashboard/new-believers', icon: icons.newBelievers, key: 'new-believers' }];

    const stockItem = filteredStockItems.length > 0
      ? [{ label: 'Stocks', href: '/dashboard/stocks/stock-details', icon: <i className="fa-solid fa-file-invoice-dollar"></i>, key: 'stock-details' }]
      : [];

    let filteredMainItems = [...mainItems, ...believerItem, ...newBelieversItem, ...stockItem];
    if (shouldFilterAdmin) {
      filteredMainItems = filteredMainItems.filter((item) => {
        if (item.key === 'believers-hub') return believerKeys.some((k) => allowed.includes(k));
        if (item.key === 'stock-details') return allowed.includes('stock-details');
        return allowed.includes(item.key);
      });
    }

    const adminGroups = [
      ...(filteredPrayerServiceItems.length > 0
        ? [{
            key: 'prayerServiceGroup',
            label: 'Prayer Services',
            icon: icons.prayerService,
            items: filteredPrayerServiceItems,
            href: filteredPrayerServiceItems[0]?.href,
          }]
        : []),
      ...(filteredChurchServiceItems.length > 0
        ? [{
            key: 'churchServiceGroup',
            label: 'Church Services',
            icon: icons.churchService,
            items: filteredChurchServiceItems,
            href: filteredChurchServiceItems[0]?.href,
          }]
        : []),
      ...(isSundayAttendanceAllowed || isMainChurchMinisterAttendanceAllowed || isPrayerRoomMinisterAttendanceAllowed
        ? [{
            key: 'attendanceGroup',
            label: 'Attendance',
            icon: icons.attendance,
            items: [
              ...(isSundayAttendanceAllowed
                ? [{ label: 'Sunday Attendance',                href: '/dashboard/attendance',                   icon: icons.sundayAtt  }]
                : []),
              ...(isMainChurchMinisterAttendanceAllowed
                ? [{ label: 'Main Church Minister Attendance', href: '/dashboard/MainChurchMinisterAttendance', icon: icons.mainChurch }]
                : []),
              ...(isPrayerRoomMinisterAttendanceAllowed
                ? [{ label: 'Prayer Room Minister Attendance', href: '/dashboard/PrayerRoomMinisterAttendance', icon: icons.prayerRoom }]
                : []),
            ],
          }]
        : []),
      {
        key: 'ministries',
        label: 'Management',
        icon: icons.management,
        items: ministriesItems,
      },
    ];

    return [
      { section: 'Main',     items: filteredMainItems },
      { section: 'Services', groups: adminGroups      },
      { section: 'Admin',    items: []                },
    ];
  }

  // ── SUPER_ADMIN branch ───────────────────────────────────────────────────────

  // Top flat items: Dashboard, Create Admin, Families, Family Members
  const superAdminTopItems = [
    { label: 'Dashboard',      href: '/dashboard',          icon: icons.dashboard,   key: 'dashboard'   },
    { label: 'Create Admin',   href: '/dashboard/admin',    icon: icons.createAdmin, key: 'createAdmin' },
    { label: 'Families',       href: '/dashboard/families', icon: icons.families,    key: 'families'    },
    { label: 'Family Members', href: '/dashboard/members',  icon: icons.members,     key: 'members'     },
  ];

  // Bottom flat items: Offerings, Audit
  const superAdminBottomItems = [
    { label: 'Offerings', href: '/dashboard/services/offerings', icon: icons.offerings, key: 'offerings' },
    { label: 'Audit',     href: '/dashboard/audit',              icon: icons.audit,     key: 'audit'     },
  ];

  const filteredTopItems = shouldFilterSuperAdmin
    ? superAdminTopItems.filter((item) =>
        item.key === 'dashboard' ||
        item.key === 'createAdmin' ||
        churchCoreFeatures[item.key] !== false,
      )
    : superAdminTopItems;

  const filteredBottomItems = shouldFilterSuperAdmin
    ? superAdminBottomItems.filter((item) => churchCoreFeatures[item.key] !== false)
    : superAdminBottomItems;

  // Middle groups in order: Management, Attendance, Services
  const superAdminGroups = [
    ...(ministriesItems.length > 0
      ? [{
          key: 'ministries',
          label: 'Management',
          icon: icons.management,
          items: ministriesItems,
        }]
      : []),
    ...(isSundayAttendanceAllowed || isMainChurchMinisterAttendanceAllowed || isPrayerRoomMinisterAttendanceAllowed
      ? [{
          key: 'attendanceGroup',
          label: 'Attendance',
          icon: icons.attendance,
          items: [
            ...(isSundayAttendanceAllowed
              ? [{ label: 'Sunday Attendance',    href: '/dashboard/attendance',                   icon: icons.sundayAtt  }]
              : []),
            ...(isMainChurchMinisterAttendanceAllowed
              ? [{ label: 'Main Church Minister', href: '/dashboard/MainChurchMinisterAttendance', icon: icons.mainChurch }]
              : []),
            ...(isPrayerRoomMinisterAttendanceAllowed
              ? [{ label: 'Prayer Room Minister', href: '/dashboard/PrayerRoomMinisterAttendance', icon: icons.prayerRoom }]
              : []),
          ],
        }]
      : []),
    ...(filteredPrayerServiceItems.length > 0 || filteredChurchServiceItems.length > 0
      ? [{
          key: 'servicesHub',
          label: 'Services',
          icon: icons.services,
          items: [
            ...(filteredPrayerServiceItems.length > 0
              ? [{ label: 'Prayer Services', href: '/dashboard/services/prayer-services', icon: icons.prayerService }]
              : []),
            ...(filteredChurchServiceItems.length > 0
              ? [{ label: 'Church Services', href: '/dashboard/services/church-services', icon: icons.churchService }]
              : []),
          ],
        }]
      : []),
  ];

  // Visiting in Believers stays as a flat link between groups and bottom items
  const believersItem = hasBelieverServices
    ? [{ label: 'Visiting', href: '/dashboard/services/believers', icon: icons.believers }]
    : [];

  // New Believers form - check churchCoreFeatures for SUPER_ADMIN
  const newBelieversItem = (user?.role === 'SUPER_ADMIN' && churchCoreFeatures?.newBelievers === false)
    ? []
    : [{ label: 'New Believers', href: '/dashboard/new-believers', icon: icons.newBelievers, key: 'new-believers' }];

  // Stock items as flat links
  const stockItemsFlat = filteredStockItems.map((item) => ({
    label: item.label,
    href: item.href,
    icon: item.icon,
  }));

  return [
    { section: 'Top',      items: filteredTopItems    },
    { section: 'Services', groups: superAdminGroups   },
    { section: 'Believers', items: [...believersItem, ...newBelieversItem]      },
    { section: 'Stocks',   items: stockItemsFlat      },
    { section: 'Bottom',   items: filteredBottomItems },
  ];
}

// ─── SystemAdminSidebar ────────────────────────────────────────────────────────

function SystemAdminSidebar({ pathname, onLogout, churchCoreFeatures }) {
  const router = useRouter();
  const normPathname = normPath(pathname);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    DASHBOARD_PREFETCH_ROUTES.forEach((href) => router.prefetch(href));
  }, [router]);

  const closeMobileSidebar = useCallback(() => setIsMobileOpen(false), []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setIsMobileOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isActive = useCallback(
    (href) => {
      const h = normPath(href);
      if (h === '/dashboard/admin') return normPathname === '/dashboard/admin';
      return normPathname === h || normPathname.startsWith(`${h}/`);
    },
    [normPathname],
  );

  // Filter items based on churchCoreFeatures
  const filteredNav = SYSTEM_ADMIN_NAV.map(({ section, items }) => ({
    section,
    items: items.filter((item) => {
      // If churchCoreFeatures is not available, show all items (fallback)
      if (!churchCoreFeatures) return true;
      // Filter out Dashboard if it's disabled in church configuration
      if (item.label === 'Dashboard' && churchCoreFeatures.dashboard === false) {
        return false;
      }
      return true;
    }),
  })).filter(({ items }) => items.length > 0);

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        className="sb-mobile-toggle"
        onClick={() => setIsMobileOpen(true)}
        aria-label="Toggle sidebar"
      >
        ☰
      </button>

      {/* Mobile Overlay */}
      <div
        className={`sb-mobile-overlay${isMobileOpen ? ' open' : ''}`}
        onClick={closeMobileSidebar}
      />

      <aside className={`sa-root${isMobileOpen ? ' open' : ''}`}>
        <nav className="sa-nav">
          {filteredNav.map(({ section, items }) => (
            <div key={section}>
              <p className="sa-section-label">{section}</p>
              {items.map(({ label, href, icon }) => (
                <Link
                  key={href}
                  href={href}
                  prefetch
                  className={`sa-item${isActive(href) ? ' active' : ''}`}
                  onClick={closeMobileSidebar}
                >
                  <span className="sa-item-icon">{icon}</span>
                  <span className="sa-item-label">{label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="sa-footer">
          <button className="sa-logout" onClick={onLogout}>
            <span className="sa-logout-icon">{SA_ICONS.logout}</span>
            Logout
          </button>
          <a
            href="https://jbbsoftech.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="sa-credit"
          >
            <img src="/images/JBB Logo new.png" alt="" className="sa-credit-logo" />
            <span className="sa-credit-text">Powered by JBB Softech</span>
          </a>
        </div>
      </aside>
    </>
  );
}

// ─── AdminSidebar ──────────────────────────────────────────────────────────────

function AdminSidebar({ pathname, onLogout, nav }) {
  const normPathname = normPath(pathname);
  const [openKeys, setOpenKeys] = useState({});
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const toggle = useCallback((key) => {
    setOpenKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const closeMobileSidebar = useCallback(() => setIsMobileOpen(false), []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setIsMobileOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isActiveHref = useCallback(
    (href) => {
      if (!href) return false;
      const h = normPath(href);
      if (h === '/dashboard') return normPathname === '/dashboard';
      return normPathname === h || normPathname.startsWith(`${h}/`);
    },
    [normPathname],
  );

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        className="sb-mobile-toggle"
        onClick={() => setIsMobileOpen(true)}
        aria-label="Toggle sidebar"
      >
        ☰
      </button>

      {/* Mobile Overlay */}
      <div
        className={`sb-mobile-overlay${isMobileOpen ? ' open' : ''}`}
        onClick={closeMobileSidebar}
      />

      <aside className={`adm-root${isMobileOpen ? ' open' : ''}`}>
        <div className="adm-header" style={{ paddingTop: '89px' }}>
          <h1 className="adm-title">Church Mgmt</h1>
        </div>

        <nav className="adm-nav">
          {nav.map(({ section, items, groups }) => (
            <div key={section}>
              {items && items.map(({ label, href, icon }) => (
                <Link
                  key={href}
                  href={href}
                  prefetch
                  className={`adm-item${isActiveHref(href) ? ' active' : ''}`}
                  onClick={closeMobileSidebar}
                >
                  <span className="adm-item-icon">{icon}</span>
                  <span className="adm-item-label">{label}</span>
                </Link>
              ))}

              {groups &&
                groups
                  .filter((g) => g.items?.length > 0)
                  .map((group) => {
                    const isOpen           = !!openKeys[group.key];
                    const groupChildActive = group.items.some((it) => isActiveHref(it?.href));
                    const hasHref          = !!group.href;

                    return (
                      <div key={group.key}>
                        {hasHref ? (
                          <Link
                            href={group.href}
                            prefetch
                            className={`adm-item${groupChildActive ? ' active' : ''}`}
                            onClick={() => toggle(group.key)}
                          >
                            <span className="adm-item-icon">{group.icon}</span>
                            <span className="adm-item-label">{group.label}</span>
                            <span className={`adm-item-chevron${isOpen ? ' open' : ''}`}>▾</span>
                          </Link>
                        ) : (
                          <button
                            type="button"
                            className={`adm-item${groupChildActive ? ' active' : ''}`}
                            onClick={() => toggle(group.key)}
                          >
                            <span className="adm-item-icon">{group.icon}</span>
                            <span className="adm-item-label">{group.label}</span>
                            <span className={`adm-item-chevron${isOpen ? ' open' : ''}`}>▾</span>
                          </button>
                        )}

                        <div className={`adm-sub-list${isOpen ? ' open' : ''}`}>
                          {group.items.map(({ label, href, icon }) => (
                            <Link
                              key={href}
                              href={href}
                              prefetch
                              className={`adm-sub-item${isActiveHref(href) ? ' active' : ''}`}
                              onClick={closeMobileSidebar}
                            >
                              {icon
                                ? <span className="adm-sub-icon">{icon}</span>
                                : <span className="adm-sub-dot" />
                              }
                              <span className="adm-sub-label">{label}</span>
                            </Link>
                          ))}
                        </div>
                      </div>
                    );
                  })}
            </div>
          ))}
        </nav>

        <div className="adm-footer">
          <button className="adm-logout" onClick={onLogout}>
            <span className="adm-logout-icon">{SA_ICONS.logout}</span>
            <span className="adm-logout-label">Logout</span>
          </button>
          <a
            href="https://jbbsoftech.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="adm-credit"
          >
            <img src="/images/JBB Logo new.png" alt="" className="adm-credit-logo" />
            <span className="adm-credit-text">Powered by JBB Softech</span>
          </a>
        </div>
      </aside>
    </>
  );
}

// ─── Main Sidebar (SUPER_ADMIN) ────────────────────────────────────────────────

export default function Sidebar() {
  const pathname = usePathname();
  const router   = useRouter();
  const { confirmLogout } = useActionModal();
  const auth = useAuth();
  const { logout: authLogout } = useAuth();
  const [cookieUser, setCookieUser] = useState(null);
  const user = auth?.user || cookieUser;

  const sidebarNavRef      = useRef(null);
  const prevActiveGroupRef = useRef(null);

  const [churchCoreFeatures, setChurchCoreFeatures] = useState(null);
  const [mounted,            setMounted]            = useState(false);
  const [openGroups,         setOpenGroups]         = useState(DEFAULT_OPEN_GROUPS);
  const [isMobileOpen,       setIsMobileOpen]       = useState(false);

  const { services: enabledServices } = useEnabledServices(user);

  useEffect(() => {
    setMounted(true);
    try {
      const stored = Cookies.get('user');
      if (stored) setCookieUser(JSON.parse(stored));
    } catch {
      setCookieUser({});
    }
  }, []);

  useEffect(() => {
    if (!mounted || !user) return;
    DASHBOARD_PREFETCH_ROUTES.forEach((href) => router.prefetch(href));
  }, [mounted, user, router]);

  const fetchChurchCoreFeatures = useCallback(async () => {
    const churchId = user?.churchId;
    if (!churchId || user?.role === 'SYSTEM_ADMIN') return;
    try {
      const { data: cfg } = await api.get(`/church-config/${churchId}`);
      if (cfg?.settings?.coreFeatures) setChurchCoreFeatures(cfg.settings.coreFeatures);
    } catch (err) {
      console.error('Church config fetch failed:', err.message);
    }
  }, [user?.churchId, user?.role]);

  useEffect(() => {
    if (user?.churchId && user?.role !== 'SYSTEM_ADMIN') fetchChurchCoreFeatures();
  }, [user?.churchId, user?.role, fetchChurchCoreFeatures]);

  const normPathname = useMemo(() => normPath(pathname), [pathname]);

  const isActiveHref = useCallback(
    (href) => {
      if (!href) return false;
      const h = normPath(href);
      if (h === '/dashboard') return normPathname === '/dashboard';
      return normPathname === h || normPathname.startsWith(`${h}/`);
    },
    [normPathname],
  );

  const toggleGroup = useCallback(
    (key) => setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] })),
    [],
  );

  const logout = useCallback(() => confirmLogout(() => authLogout()), [confirmLogout, authLogout]);

  const handleSidebarScroll = useCallback(() => {
    const el = sidebarNavRef.current;
    if (!el) return;
    try { sessionStorage.setItem('sidebarScrollTop', String(el.scrollTop || 0)); } catch { /* ignore */ }
  }, []);

  const closeMobileSidebar = useCallback(() => setIsMobileOpen(false), []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setIsMobileOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const roleIcons = user?.role === 'ADMIN' ? ADMIN_ICONS : SUPER_ADMIN_ICONS;

  const NAV = useMemo(
    () => buildNav(user, enabledServices, churchCoreFeatures, roleIcons),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [user, enabledServices, churchCoreFeatures],
  );

  const activeServiceGroupKey = useMemo(() => {
    if (!pathname) return null;
    if (isServicesHubActivePath(pathname, enabledServices, user)) return 'servicesHub';
    for (const section of NAV) {
      if (!Array.isArray(section?.groups)) continue;
      for (const g of section.groups) {
        if ((g?.items || []).some((it) => isActiveHref(it?.href))) return g.key;
      }
    }
    return null;
  }, [NAV, isActiveHref, pathname, enabledServices, user]);

  useEffect(() => {
    if (!mounted) return;
    const prev = prevActiveGroupRef.current;
    const next = activeServiceGroupKey;
    prevActiveGroupRef.current = next;
    if (prev === next) return;

    const raf = requestAnimationFrame(() => {
      const el = sidebarNavRef.current;
      if (!el) return;
      try {
        const raw = sessionStorage.getItem('sidebarScrollTop');
        const n   = raw ? Number(raw) : 0;
        if (Number.isFinite(n) && n > 0) el.scrollTop = n;
      } catch { /* ignore */ }
    });
    return () => cancelAnimationFrame(raf);
  }, [mounted, activeServiceGroupKey]);

  if (!mounted) {
    return (
      <aside
        style={{
          width: 240, minHeight: '100vh', background: '#33598D',
          borderRadius: '0 40px 40px 0', flexShrink: 0,
        }}
      />
    );
  }

  if (user?.role === 'SYSTEM_ADMIN') {
    return <SystemAdminSidebar pathname={pathname} onLogout={logout} churchCoreFeatures={churchCoreFeatures} />;
  }

  if (user?.role === 'ADMIN') {
    return <AdminSidebar pathname={pathname} onLogout={logout} nav={NAV} />;
  }

  // ── SUPER_ADMIN ──────────────────────────────────────────────────────────────
  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        className="sb-mobile-toggle"
        onClick={() => setIsMobileOpen(true)}
        aria-label="Toggle sidebar"
      >
        ☰
      </button>

      {/* Mobile Overlay */}
      <div
        className={`sb-mobile-overlay${isMobileOpen ? ' open' : ''}`}
        onClick={closeMobileSidebar}
      />

      <aside className={`sb-root${isMobileOpen ? ' open' : ''}`}>
        <div className="sb-header">
          <h1 className="sb-title">
            {user?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'User'}
          </h1>
        </div>

        <nav className="sb-nav" ref={sidebarNavRef} onScroll={handleSidebarScroll}>
          {NAV.map(({ section, items, groups }) => (
            <div key={section} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

              {/* Flat items (Top, Believers, Bottom sections) */}
              {items && items.map(({ label, href, icon }) => (
                <Link
                  key={href}
                  href={href}
                  prefetch
                  className={`sb-card${isActiveHref(href) ? ' active' : ''}`}
                  onClick={closeMobileSidebar}
                >
                  <span className="sb-card-icon">{icon}</span>
                  <span className="sb-card-label">{label}</span>
                </Link>
              ))}

              {/* Grouped dropdown items (Services section) */}
              {groups &&
                groups
                  .filter((g) => g.items?.length > 0)
                  .map((group) => {
                    const isOpen           = openGroups[group.key];
                    const groupChildActive = group.items.some((it) => isActiveHref(it?.href));
                    return (
                      <div key={group.key} style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                        <button
                          type="button"
                          className={`sb-card${groupChildActive ? ' active' : ''}`}
                          onClick={() => toggleGroup(group.key)}
                        >
                          <span className="sb-card-icon">{group.icon}</span>
                          <span className="sb-card-label">{group.label}</span>
                          <span className="sb-card-chevron">{isOpen ? '▾' : '▸'}</span>
                        </button>

                        {isOpen && (
                          <div className="sb-sub-list">
                            {group.items.map(({ label, href, icon }) => (
                              <Link
                                key={href}
                                href={href}
                                prefetch
                                className={`sb-sub-card${isActiveHref(href) ? ' active' : ''}`}
                                onClick={closeMobileSidebar}
                              >
                                <span className="sb-card-icon" style={{ fontSize: 15 }}>{icon}</span>
                                <span className="sb-card-label">{label}</span>
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
          </div>
        ))}
      </nav>

      <div className="sb-footer">
        <button className="sb-logout" onClick={logout}>
          <span style={{ display: 'flex', alignItems: 'center' }}>
            {SA_ICONS.logout}
          </span>
          Logout
        </button>
        <a
          href="https://jbbsoftech.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="sb-credit"
        >
          <img src="/images/JBB Logo new.png" alt="" className="sb-credit-logo" />
          <span className="sb-credit-text">Powered by JBB Softech</span>
        </a>
      </div>
    </aside>
    </>
  );
}
'use client';

import Link from 'next/link';

export default function ServiceHubGrid({ title, subtitle, links }) {
  return (
    <>
      <style>{`
        .shub-wrap { max-width: 1200px; }
        .shub-title {
          font-size: 1.5rem;
          font-weight: 800;
          color: #1d3a5c;
          margin: 0 0 0.35rem 0;
        }
        .shub-sub {
          color: #64748b;
          margin: 0 0 1.5rem 0;
          font-size: 0.95rem;
        }
        .shub-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1rem;
        }
        @media (max-width: 1100px) {
          .shub-grid { grid-template-columns: repeat(3, 1fr); }
        }
        @media (max-width: 820px) {
          .shub-grid { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 480px) {
          .shub-grid { grid-template-columns: 1fr; }
        }
        .shub-card {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          min-height: 152px;
          padding: 1rem 0.85rem;
          background: #33598D;
          color: #ffffff;
          font-weight: 700;
          font-size: 0.95rem;
          text-align: center;
          text-decoration: none;
          border-radius: 12px;
          box-shadow: 0 2px 8px rgba(29, 58, 92, 0.12);
          transition: background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
          line-height: 1.35;
          box-sizing: border-box;
        }
        .shub-card:hover {
          background: #FCDDA6;
          color: #33598D;
          box-shadow: 0 4px 14px rgba(252, 221, 166, 0.45);
        }
        .shub-card:focus-visible {
          outline: 2px solid #33598D;
          outline-offset: 3px;
        }
        .shub-card-icon {
          flex-shrink: 0;
          font-size: 1rem;
          opacity: 0.95;
        }
        .shub-empty {
          padding: 2rem;
          background: #f1f5f9;
          border-radius: 12px;
          color: #475569;
          text-align: center;
        }
      `}</style>

      <div className="page-content shub-wrap">
        <h1 className="shub-title">{title}</h1>
        {subtitle ? <p className="shub-sub">{subtitle}</p> : null}

        {!links?.length ? (
          <div className="shub-empty">No services are enabled for your account. Ask a super admin to enable them in service configuration.</div>
        ) : (
          <div className="shub-grid">
            {links.map(({ href, label, icon }) => (
              <Link key={href} href={href} prefetch className="shub-card">
                <span>{label}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
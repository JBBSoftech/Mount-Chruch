'use client';
import jsPDF from 'jspdf';
import { useToast } from '../../context/ToastContext';
import { capitalizeWords } from '../../lib/textFormat';

function formatViewDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

function churchAddressLine(church) {
  if (!church) return '—';
  const parts = [church.address, church.city].filter(Boolean);
  return parts.length ? parts.join(', ') : '—';
}

// Uses flexbox layout (Doc 1) with left-aligned label at fixed width
function DetailRow({ label, value }) {
  const formattedValue = value == null ? '—' : (typeof value === 'string' ? capitalizeWords(value) : value);

  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      <span
        style={{
          fontWeight: 700,
          color: '#111827',
          fontSize: 15,
          width: '160px',
          flexShrink: 0,
        }}
      >
        {label} :
      </span>
      <span
        style={{
          color: '#000000',
          fontWeight: 500,
          fontSize: 15,
          textAlign: 'left',
          wordBreak: 'break-word',
          marginLeft: '10px',
        }}
      >
        {formattedValue}
      </span>
    </div>
  );
}

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {object | null} props.admin
 * @param {() => void} [props.onEdit]
 * @param {() => void} [props.onDelete]
 * @param {() => void} [props.onToggleStatus]
 */
export default function ChurchUserViewModal({ open, onClose, admin, onEdit, onDelete, onToggleStatus }) {
  if (!open || !admin) return null;

  const { showToast } = useToast();
  const church = admin.church;

  const fetchAsDataUrl = async (url) => {
    if (!url) return '';
    if (String(url).startsWith('data:')) {
      return url;
    }

    // Use backend proxy endpoint for S3 URLs to avoid CORS issues
    if (String(url).includes('s3') || String(url).includes('amazonaws')) {
      try {
        const churchId = church?.id;
        if (!churchId) {
          throw new Error('Church ID not available');
        }
        const proxyResp = await api.get(`/churches/${churchId}/logo-dataurl`);
        return proxyResp.data.dataUrl;
      } catch (err) {
        console.error('Backend logo proxy error:', err);
        throw err;
      }
    }

    // Fetch other URLs directly
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch: ${response.status}`);
      }
      const blob = await response.blob();
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
    } catch (err) {
      console.error('fetchAsDataUrl error:', err);
      throw err;
    }
  };

  const downloadPdf = async () => {
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 40;

      // Add church logo if available
      if (church?.logo) {
        try {
          const dataUrl = await fetchAsDataUrl(church.logo);
          const isPng = String(dataUrl).startsWith('data:image/png');
          doc.addImage(dataUrl, isPng ? 'PNG' : 'JPEG', pageWidth - 140, y, 100, 100);
          y += 110;
        } catch (err) {
          console.error('Failed to load logo for PDF:', err);
        }
      }

      // Add church name
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.text(church?.name || 'Church', 40, y);
      y += 28;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('Church User Report', 40, y);
      y += 28;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Generated ${new Date().toLocaleString()}`, 40, y);
      y += 24;

      doc.setDrawColor(200);
      doc.line(40, y, pageWidth - 40, y);
      y += 20;

      const rows = [
        ['Date', formatViewDate(admin.createdAt)],
        ['Name', admin.name || '—'],
        ['Email Id', admin.email || '—'],
        ['Phone Number', church?.phone || '—'],
        ['Church Name', church?.name || '—'],
        ['Church Address', churchAddressLine(church)],
        ['Password', '••••••'],
      ];

      const labelX = 40;
      const valueX = 180;
      const maxValueWidth = pageWidth - 40 - valueX;

      doc.setFontSize(11);
      for (const [label, value] of rows) {
        const valueText = String(value ?? '—');
        doc.setFont('helvetica', 'bold');
        doc.text(`${label}:`, labelX, y);
        doc.setFont('helvetica', 'normal');
        const wrapped = doc.splitTextToSize(valueText, maxValueWidth);
        doc.text(wrapped, valueX, y);
        y += Math.max(18, wrapped.length * 14);
        if (y > 760) { doc.addPage(); y = 60; }
      }

      const safeName = String(admin.name || 'admin').trim().replace(/\s+/g, '_') || 'admin';
      doc.save(`Church_User_Report_${safeName}.pdf`);
      showToast(`Download Successful ${safeName}.pdf`);
    } catch (err) {
      console.error('PDF generation failed:', err);
      alert('Failed to generate PDF report');
    }
  };

  return (
    <div
      className="modal-overlay"
      role="presentation"
    >
      <div
        className="modal"
        style={{ maxWidth: 520, padding: 0, overflow: 'hidden', borderRadius: 12 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="church-user-modal-title"
      >
        {/* Header: title centred, PDF icon and close on right */}
        <div
          style={{
            background: '#2c3e50',
            color: '#fff',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
          }}
        >
          <h3
            id="church-user-modal-title"
            style={{
              margin: 0,
              fontSize: 18,
              fontWeight: 600,
              fontFamily: "'Inter', sans-serif",
            }}
          >
            Church User
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={downloadPdf}
              title="generate pdf report"
              aria-label="generate pdf report"
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: '22px',
                color: '#fff',
                padding: '4px 6px',
                lineHeight: 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <i className="bi bi-filetype-pdf" aria-hidden />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              style={{
                background: 'none',
                border: 'none',
                color: '#fff',
                fontSize: 22,
                lineHeight: 1,
                cursor: 'pointer',
                padding: '2px 6px',
              }}
            >
              ×
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="modal-body modal-body--view1">
          <h4
            style={{
              textAlign: 'center',
              fontWeight: 700,
              marginBottom: 22,
              fontSize: 18,
              color: '#111827',
              fontFamily: "'Inter', sans-serif",
              marginTop: 0,
            }}
          >
            Details
          </h4>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              maxWidth: 420,
              margin: '0 auto',
              fontFamily: "'Inter', sans-serif",
            }}
          >
            <DetailRow label="Date"           value={formatViewDate(admin.createdAt)} />
            <DetailRow label="Name"           value={admin.name} />
            <DetailRow label="Email Id"       value={admin.email} />
            <DetailRow label="Phone Number"   value={church?.phone} />
            <DetailRow label="Church Name"    value={church?.name} />
            <DetailRow label="Church Address" value={churchAddressLine(church)} />
            <DetailRow label="Password"       value="••••••" />
          </div>
        </div>

        {/* Footer: Edit + optional Enable/Disable (Doc 2) + Delete */}
        <div
          className="modal-footer modal-footer--plain"
          style={{
            display: 'flex',
            gap: 12,
            justifyContent: 'center',
            padding: '8px 24px 24px',
            borderTop: 'none',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            className="btn"
            onClick={() => { onClose?.(); onEdit?.(); }}
            style={{
              background: '#ffffff',
              border: '1.5px solid #2c3e50',
              color: '#2c3e50',
              padding: '10px 28px',
              fontWeight: 600,
              borderRadius: 8,
              cursor: 'pointer',
              minWidth: 100,
            }}
          >
            Edit
          </button>

          {onToggleStatus && (
            <button
              type="button"
              className="btn"
              onClick={() => { onClose?.(); onToggleStatus?.(); }}
              style={{
                background: admin.isActive ? '#f59e0b' : '#10b981',
                border: `1.5px solid ${admin.isActive ? '#f59e0b' : '#10b981'}`,
                color: '#ffffff',
                padding: '10px 28px',
                fontWeight: 600,
                borderRadius: 8,
                cursor: 'pointer',
                minWidth: 100,
              }}
            >
              {admin.isActive ? 'Disable' : 'Enable'}
            </button>
          )}

          <button
            type="button"
            className="btn"
            onClick={() => { onClose?.(); onDelete?.(); }}
            style={{
              background: '#2D3E50',
              border: '1.5px solid #2D3E50',
              color: '#ffffff',
              padding: '10px 28px',
              fontWeight: 600,
              borderRadius: 8,
              cursor: 'pointer',
              minWidth: 100,
            }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
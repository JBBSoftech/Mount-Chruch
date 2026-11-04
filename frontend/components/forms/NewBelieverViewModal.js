'use client';

import jsPDF from 'jspdf';
import api from '../../lib/api';
import { useToast } from '../../context/ToastContext';

function DetailRow({ label, value }) {
  const formattedValue = value == null ? '—' : value;

  return (
    <>
      <span
        style={{
          fontWeight: 700,
          color: '#111827',
          fontSize: 15,
          textAlign: 'left',
        }}
      >
        {label} :
      </span>
      <span
        style={{
          color: '#374151',
          fontWeight: 500,
          fontSize: 15,
          textAlign: 'left',
          wordBreak: 'break-word',
        }}
      >
        {formattedValue}
      </span>
    </>
  );
}

export default function NewBelieverViewModal({ open, onClose, believer, onEdit, onDelete }) {
  if (!open || !believer) return null;

  const { showToast } = useToast();

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN');
  };

  const fetchAsDataUrl = async (url) => {
    if (!url) return '';
    if (String(url).startsWith('data:')) {
      return url;
    }

    // Use backend proxy endpoint for S3 URLs to avoid CORS issues
    if (String(url).includes('s3') || String(url).includes('amazonaws')) {
      try {
        const { data: churchInfo } = await api.get('/churches/my-church');
        const churchId = churchInfo?.id;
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

      // Fetch church info for logo and name
      let churchName = 'Church';
      try {
        const { data: churchInfo } = await api.get('/churches/my-church');
        churchName = churchInfo?.name || 'Church';
        
        // Add church logo if available
        if (churchInfo?.logo) {
          const dataUrl = await fetchAsDataUrl(churchInfo.logo);
          const isPng = String(dataUrl).startsWith('data:image/png');
          doc.addImage(dataUrl, isPng ? 'PNG' : 'JPEG', pageWidth - 140, y, 100, 100);
          y += 110;
        }
      } catch (err) {
        console.error('Failed to load church info for PDF:', err);
      }

      // Add church name
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(22);
      doc.text(churchName, 40, y);
      y += 28;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('New Believer Report', 40, y);
      y += 28;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(`Generated ${new Date().toLocaleString()}`, 40, y);
      y += 24;

      doc.setDrawColor(200);
      doc.line(40, y, pageWidth - 40, y);
      y += 20;

      const rows = [
        ['Name', believerData.name],
        ['Date of Birth', believerData.dob],
        ['Age', believerData.age],
        ['Gender', believerData.gender],
        ['Phone', believerData.phone],
        ['Address', believerData.address],
        ['Marital Status', believerData.maritalStatus],
        ['Who Brought to Church', believerData.whoBroughtToChurch],
        ['Can Contact (Phone/Letter)', believerData.canContactPhoneLetter],
        ['Can Visit Home', believerData.canVisitHome],
        ['Member of Other Church', believerData.memberOfOtherChurch],
        ['Other Church Name', believerData.otherChurchName],
        ['Prayer Needs', believerData.prayerNeeds],
        ['Registration Date', believerData.date],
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

      const safeName = String(believerData.name || 'new-believer').trim().replace(/\s+/g, '_') || 'new-believer';
      doc.save(`New_Believer_Report_${safeName}.pdf`);
      showToast(`Download Successful ${safeName}.pdf`);
    } catch (err) {
      console.error('PDF generation failed:', err);
      alert('Failed to generate PDF report');
    }
  };

  const believerData = {
    name: believer.namePrefix ? `${believer.namePrefix} ${believer.name}` : (believer.name || '—'),
    dob: formatDate(believer.dob),
    age: believer.age || '—',
    gender: believer.gender || '—',
    phone: believer.phone || '—',
    address: believer.address || '—',
    maritalStatus: believer.maritalStatus || '—',
    whoBroughtToChurch: believer.whoBroughtToChurch || '—',
    canContactPhoneLetter: believer.canContactPhoneLetter ? 'Yes' : 'No',
    canVisitHome: believer.canVisitHome ? 'Yes' : 'No',
    memberOfOtherChurch: believer.memberOfOtherChurch ? 'Yes' : 'No',
    otherChurchName: believer.otherChurchName || '—',
    prayerNeeds: believer.prayerNeeds || '—',
    date: formatDate(believer.date),
  };

  return (
    <div
      className="modal-overlay"
      role="presentation"
    >
      <div
        className="modal"
        style={{ maxWidth: 600, padding: 0, overflow: 'hidden', borderRadius: 12 }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-believer-modal-title"
      >
        <div
          style={{
            background: '#2D3E50',
            color: '#fff',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
          }}
        >
          <h3
            id="new-believer-modal-title"
            style={{
              margin: 0,
              fontSize: 18,
              fontWeight: 600,
              fontFamily: "'Inter', sans-serif",
            }}
          >
            New Believer Details
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={downloadPdf}
              title="Export PDF"
              aria-label="Export PDF"
              style={{
                background: 'none',
                border: 'none',
                color: '#fff',
                fontSize: 20,
                cursor: 'pointer',
                padding: '4px 8px',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <i className="bi bi-filetype-pdf"></i>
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

        <h4
          style={{
            textAlign: 'center',
            fontWeight: 700,
            marginBottom: 22,
            fontSize: 18,
            color: '#111827',
            fontFamily: "'Inter', sans-serif",
          }}
        >
          Details
        </h4>

        <div className="modal-body modal-body--view" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          <style jsx>{`
            .modal-body--view::-webkit-scrollbar {
              display: none;
            }
          `}</style>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '180px 1fr',
              gap: '14px 24px',
              fontFamily: "'Inter', sans-serif",
            }}
          >
            <DetailRow label="Name" value={believerData.name} />
            <DetailRow label="Date of Birth" value={believerData.dob} />
            <DetailRow label="Age" value={believerData.age} />
            <DetailRow label="Gender" value={believerData.gender} />
            <DetailRow label="Phone" value={believerData.phone} />
            <DetailRow label="Address" value={believerData.address} />
            <DetailRow label="Marital Status" value={believerData.maritalStatus} />
            <DetailRow label="Who Brought to Church" value={believerData.whoBroughtToChurch} />
            <DetailRow label="Can Contact (Phone/Letter)" value={believerData.canContactPhoneLetter} />
            <DetailRow label="Can Visit Home" value={believerData.canVisitHome} />
            <DetailRow label="Member of Other Church" value={believerData.memberOfOtherChurch} />
            {believerData.memberOfOtherChurch === 'Yes' && (
              <DetailRow label="Other Church Name" value={believerData.otherChurchName} />
            )}
            <DetailRow label="Prayer Needs" value={believerData.prayerNeeds} style={{ gridColumn: '1 / -1' }} />
            <DetailRow label="Registration Date" value={believerData.date} />
          </div>
        </div>

        <div
          className="modal-footer modal-footer--plain"
          style={{
            display: 'flex',
            gap: 20,
            justifyContent: 'center',
            padding: '8px 24px 24px',
            borderTop: 'none',
          }}
        >
          <button
            type="button"
            className="btn"
            onClick={() => {
              onClose?.();
              onEdit?.();
            }}
            style={{
              background: '#ffffff',
              border: '1.5px solid #2D3E50',
              color: '#2D3E50',
              padding: '10px 28px',
              fontWeight: 600,
              borderRadius: 8,
              cursor: 'pointer',
              minWidth: 100,
            }}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              onClose?.();
              onDelete?.();
            }}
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

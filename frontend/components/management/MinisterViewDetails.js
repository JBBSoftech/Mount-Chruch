"use client";
import jsPDF from "jspdf";

import ManagementViewModal, { ViewField } from "./ManagementViewModal";
import adminStyles from "../../styles/admin.module.css";
import { useToast } from "../../context/ToastContext";
import api from "../../lib/api";

export default function MinisterViewDetails({
  minister,
  open,
  onClose,
  onEdit,
}) {
  if (!minister) return null;

  const { showToast } = useToast();
  const m = minister;

  const fetchAsDataUrl = async (url) => {
    if (!url) return "";
    if (String(url).startsWith("data:")) {
      return url;
    }

    // Use backend proxy endpoint for S3 URLs to avoid CORS issues
    if (String(url).includes("s3") || String(url).includes("amazonaws")) {
      try {
        const { data: churchInfo } = await api.get("/churches/my-church");
        const churchId = churchInfo?.id;
        if (!churchId) {
          throw new Error("Church ID not available");
        }
        const proxyResp = await api.get(`/churches/${churchId}/logo-dataurl`);
        return proxyResp.data.dataUrl;
      } catch (err) {
        console.error("Logo proxy failed:", err.message);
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
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
    } catch (err) {
      console.error("Data URL conversion failed:", err.message);
      throw err;
    }
  };

  const downloadPdf = async () => {
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 40;

      // Add church logo if available
      try {
        const { data: churchInfo } = await api.get("/churches/my-church");
        if (churchInfo?.logo) {
          const dataUrl = await fetchAsDataUrl(churchInfo.logo);
          const isPng = String(dataUrl).startsWith("data:image/png");
          doc.addImage(
            dataUrl,
            isPng ? "PNG" : "JPEG",
            pageWidth - 140,
            y,
            100,
            100,
          );
          y += 110;
        }
      } catch (err) {
        console.error("Logo load failed for PDF:", err.message);
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("Minister Report", 40, y);
      y += 28;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Generated ${new Date().toLocaleString()}`, 40, y);
      y += 24;

      doc.setDrawColor(200);
      doc.line(40, y, pageWidth - 40, y);
      y += 20;

      const rows = [
        ["Minister Name", m.ministerName || "—"],
        ["Designation", m.designation || "—"],
        ["Member Status", m.isMember ? "Church Member" : "Non-Member"],
      ];

      if (!m.isMember) {
        rows.push(
          ["First Name", m.firstName || "—"],
          ["Last Name", m.lastName || "—"],
          ["Gender", m.gender || "—"],
          [
            "Birthday Date",
            m.birthdayDate
              ? new Date(m.birthdayDate).toLocaleDateString()
              : "—",
          ],
          ["Age", m.age ? `${m.age} years` : "—"],
          [
            "Wedding Date",
            m.weddingDate ? new Date(m.weddingDate).toLocaleDateString() : "—",
          ],
          ["Married Years", m.marriedYears ? `${m.marriedYears} years` : "—"],
          [
            "Date of Baptism",
            m.baptismDate ? new Date(m.baptismDate).toLocaleDateString() : "—",
          ],
          [
            "Baptized Years",
            m.baptizedYears ? `${m.baptizedYears} years` : "—",
          ],
          ["Address", m.address || "—"],
          ["Contact No", m.contactNo || "—"],
        );
      }

      const labelX = 40;
      const valueX = 180;
      const maxValueWidth = pageWidth - 40 - valueX;

      doc.setFontSize(11);
      for (const [label, value] of rows) {
        const valueText = String(value ?? "—");
        doc.setFont("helvetica", "bold");
        doc.text(`${label}:`, labelX, y);
        doc.setFont("helvetica", "normal");
        const wrapped = doc.splitTextToSize(valueText, maxValueWidth);
        doc.text(wrapped, valueX, y);
        y += Math.max(18, wrapped.length * 14);
        if (y > 760) {
          doc.addPage();
          y = 60;
        }
      }

      const safeName =
        String(m.ministerName || "minister")
          .trim()
          .replace(/\s+/g, "_") || "minister";
      doc.save(`Minister_Report_${safeName}.pdf`);
      showToast(`Download Successful ${safeName}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err.message);
      alert("Failed to generate PDF report");
    }
  };

  return (
    <ManagementViewModal
      open={open}
      onClose={onClose}
      title="Minister Details"
      headerExtra={
        <button
          type="button"
          className={adminStyles.btnPdfIcon}
          onClick={downloadPdf}
          title="generate pdf report"
          aria-label="generate pdf report"
        >
          <i className="bi bi-filetype-pdf" aria-hidden />
        </button>
      }
      footer={
        <div
          style={{
            display: "flex",
            gap: "20px",
            justifyContent: "center",
            width: "100%",
            marginTop: "8px",
            marginBottom: "8px",
          }}
        >
          <button
            type="button"
            className="btn"
            onClick={onClose}
            style={{
              background: "#ffffff",
              border: "1.5px solid #2D3E50",
              color: "#2D3E50",
              padding: "10px 28px",
              fontWeight: "600",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            Close
          </button>
          {onEdit ? (
            <button
              type="button"
              className="btn"
              onClick={() => {
                onClose?.();
                onEdit(m);
              }}
              style={{
                background: "#2D3E50",
                border: "1.5px solid #2D3E50",
                color: "#ffffff",
                padding: "10px 28px",
                fontWeight: "600",
                borderRadius: "8px",
                cursor: "pointer",
              }}
            >
              Edit
            </button>
          ) : null}
        </div>
      }
    >
      <ViewField label="Minister Name" value={m.ministerName} />
      <ViewField label="Designation" value={m.designation || "—"} />
      <ViewField
        label="Member Status"
        value={m.isMember ? "Church Member" : "Non-Member"}
      />
      {!m.isMember && (
        <>
          <ViewField label="First Name" value={m.firstName || "—"} />
          <ViewField label="Last Name" value={m.lastName || "—"} />
          <ViewField label="Gender" value={m.gender || "—"} />
          <ViewField
            label="Birthday Date"
            value={
              m.birthdayDate
                ? new Date(m.birthdayDate).toLocaleDateString()
                : "—"
            }
          />
          {m.age && <ViewField label="Age" value={`${m.age} years`} />}
          <ViewField
            label="Wedding Date"
            value={
              m.weddingDate ? new Date(m.weddingDate).toLocaleDateString() : "—"
            }
          />
          {m.marriedYears && (
            <ViewField
              label="Married Years"
              value={`${m.marriedYears} years`}
            />
          )}
          <ViewField
            label="Date of Baptism"
            value={
              m.baptismDate ? new Date(m.baptismDate).toLocaleDateString() : "—"
            }
          />
          {m.baptizedYears && (
            <ViewField
              label="Baptized Years"
              value={`${m.baptizedYears} years`}
            />
          )}
          <ViewField label="Address" value={m.address || "—"} />
          <ViewField label="Contact No" value={m.contactNo || "—"} />
        </>
      )}
    </ManagementViewModal>
  );
}

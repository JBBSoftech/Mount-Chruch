"use client";
import jsPDF from "jspdf";

import ManagementViewModal, {
  ViewField,
  ViewSectionTitle,
} from "./ManagementViewModal";
import {
  formatMissionaryStaffId,
  missionaryAddress,
  missionaryFinancialSummary,
} from "./MissionaryDirectorySection";
import adminStyles from "../../styles/admin.module.css";
import { useToast } from "../../context/ToastContext";
import api from "../../lib/api";

function fmtDate(d) {
  if (!d) return "—";
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? "—" : dt.toLocaleDateString("en-IN");
}

function fmtMonth(d) {
  if (!d) return "—";
  const dt = new Date(d);
  return Number.isNaN(dt.getTime())
    ? "—"
    : dt.toLocaleDateString("en-IN", { year: "numeric", month: "short" });
}

function childrenSummary(m) {
  const children = Array.isArray(m?.children) ? m.children : [];
  if (!children.length) return "—";
  return children
    .map((c) => {
      const parts = [
        c?.childName,
        c?.study,
        c?.dob ? fmtDate(c.dob) : "",
      ].filter(Boolean);
      return parts.join(" / ");
    })
    .join(" | ");
}

export default function MissionaryViewDetails({
  missionary,
  open,
  onClose,
  onEdit,
}) {
  if (!missionary) return null;

  const { showToast } = useToast();
  const m = missionary;
  const amount = m?.amount ?? m?.Amount ?? m?.givenAmount;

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
      doc.text("Missionary Report", 40, y);
      y += 28;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Generated ${new Date().toLocaleString()}`, 40, y);
      y += 24;

      doc.setDrawColor(200);
      doc.line(40, y, pageWidth - 40, y);
      y += 20;

      const rows = [
        ["Staff ID", formatMissionaryStaffId(m.id)],
        ["Name", m.name || "—"],
        ["Father Name", m.fatherName || "—"],
        ["Gender", m.gender || "—"],
        ["Date of Birth", fmtDate(m.dob)],
        ["Blood Group", m.bloodGroup || "—"],
        ["Marital Status", m.maritalStatus || "—"],
        ["Years of Ministry", m.yearsOfMinistry || "—"],
        ["State", m.state || "—"],
        ["Field", m.field || "—"],
        ["Address", m.address || "—"],
        ["City", m.city || "—"],
        ["Pincode", m.pincode || "—"],
        ["Phone", m.phone || "—"],
        ["Whatsapp", m.whatsapp || "—"],
        ["Email", m.email || "—"],
        ["PAN No", m.panNo || "—"],
        ["Aadhar No", m.aadharNo || "—"],
        ["Spouse Name", m.spouseName || "—"],
        ["Spouse DOB", fmtDate(m.spouseDob)],
        ["Children", childrenSummary(m)],
        ["Report Month", fmtMonth(m.reportMonth)],
        ["Sponsor Name", m.sponsorName || "—"],
        ["Sponsor Member", m.sponsorIsMember ? "Yes" : "No"],
        ["Given Amount", amount != null && amount !== "" ? `₹${amount}` : "—"],
        ["Missionary A/C No", m.missionaryAcNo || "—"],
        ["A/C Name", m.acName || m.AcName || "—"],
        ["IFSC Code", m.ifscCode || "—"],
        ["Financial Summary", missionaryFinancialSummary(m)],
        [
          "Report Received",
          m.reportReceived
            ? `Yes${m.receivedDate ? ` (${fmtDate(m.receivedDate)})` : ""}`
            : "No",
        ],
        ["Full Address", missionaryAddress(m)],
      ];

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
        String(m.name || "missionary")
          .trim()
          .replace(/\s+/g, "_") || "missionary";
      doc.save(`Missionary_Report_${safeName}.pdf`);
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
      title="Missionary Details"
      wide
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
      <ViewField label="Staff ID" value={formatMissionaryStaffId(m.id)} />
      <ViewField label="Name" value={m.name} />
      <ViewField label="Father Name" value={m.fatherName} />
      <ViewField label="Gender" value={m.gender} />
      <ViewField label="Date of Birth" value={fmtDate(m.dob)} />
      <ViewField label="Blood Group" value={m.bloodGroup} />
      <ViewField label="Marital Status" value={m.maritalStatus} />
      <ViewField label="Years of Ministry" value={m.yearsOfMinistry} />
      <ViewField label="State" value={m.state} />
      <ViewField label="Field" value={m.field} />
      <ViewField label="Address" value={m.address} multiline fullWidth />
      <ViewField label="City" value={m.city} />
      <ViewField label="Pincode" value={m.pincode} />
      <ViewField label="Phone" value={m.phone} />
      <ViewField label="Whatsapp" value={m.whatsapp} />
      <ViewField label="Email" value={m.email} />
      <ViewField label="PAN No" value={m.panNo} />
      <ViewField label="Aadhar No" value={m.aadharNo} />
      <ViewSectionTitle>Family Photo</ViewSectionTitle>
      {m.familyPhoto || m.reportFamilyPhoto ? (
        <div style={{ padding: "16px 0" }}>
          <img
            src={m.familyPhoto || m.reportFamilyPhoto}
            alt="Family Photo"
            style={{
              maxWidth: "100%",
              maxHeight: "300px",
              borderRadius: "8px",
              border: "1px solid #ddd",
            }}
            onError={(e) => {
              e.target.style.display = "none";
            }}
          />
        </div>
      ) : (
        <ViewField label="Family Photo" value="—" />
      )}
      <ViewSectionTitle>Spouse</ViewSectionTitle>
      <ViewField label="Spouse Name" value={m.spouseName} />
      <ViewField label="Spouse DOB" value={fmtDate(m.spouseDob)} />
      <ViewField
        label="Children"
        value={childrenSummary(m)}
        multiline
        fullWidth
      />
      <ViewSectionTitle>Monthly Report</ViewSectionTitle>
      <ViewField label="Report Month" value={fmtMonth(m.reportMonth)} />
      <ViewField label="Sponsor Name" value={m.sponsorName} />
      <ViewField
        label="Sponsor Member"
        value={m.sponsorIsMember ? "Yes" : "No"}
      />
      <ViewField
        label="Given Amount"
        value={amount != null && amount !== "" ? `₹${amount}` : "—"}
      />
      <ViewField label="Missionary A/C No" value={m.missionaryAcNo} />
      <ViewField label="A/C Name" value={m.acName || m.AcName} />
      <ViewField label="IFSC Code" value={m.ifscCode} />
      <ViewField
        label="Financial Summary"
        value={missionaryFinancialSummary(m)}
      />
      <ViewField
        label="Report Received"
        value={
          m.reportReceived
            ? `Yes${m.receivedDate ? ` (${fmtDate(m.receivedDate)})` : ""}`
            : "No"
        }
      />
      <ViewField
        label="Full Address"
        value={missionaryAddress(m)}
        multiline
        fullWidth
      />
    </ManagementViewModal>
  );
}

"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "../../../lib/api";
import * as XLSX from "xlsx";
import { useAuth } from "../../../context/AuthContext";
import { useToast } from "../../../context/ToastContext";
import { useActionModal } from "../../../context/ActionModalContext";
import jsPDF from "jspdf";
import familyStyles from "../../../styles/family.module.css";
import adminFamilyStyles from "../../../styles/adminFamily.module.css";
import LoadingOverlay from "../../../components/ui/LoadingOverlay";
import Cookies from "js-cookie";
import "bootstrap-icons/font/bootstrap-icons.css";
import {
  usePageSearch,
  normalizeSearchQuery,
} from "../../../hooks/usePageSearch";
import FamilyMembersViewModal from "../../../components/admin/FamilyMembersViewModal";

export default function FamiliesPage() {
  const { currentChurchId } = useAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const { confirmDelete, showSuccess } = useActionModal();
  const [user, setUser] = useState(null);
  const [families, setFamilies] = useState([]);
  const [churchInfo, setChurchInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedFamily, setSelectedFamily] = useState(null);
  const [showFamilyModal, setShowFamilyModal] = useState(false);
  const [viewingMember, setViewingMember] = useState(null);
  const search = usePageSearch();

  // Conditional styles based on user role
  const styles = user?.role === "ADMIN" ? adminFamilyStyles : familyStyles;

  // Helper: capitalize only the first letter
  const capitalizeFirst = (str) => {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  const getFamilyHeadDisplayName = (family) => {
    const prefix = family?.headNamePrefix?.trim();
    const name = family?.headName?.trim();

    return [prefix, name].filter(Boolean).join(" ") || "—";
  };
  useEffect(() => {
    try {
      const raw = Cookies.get("user");
      setUser(raw ? JSON.parse(raw) : {});
    } catch {
      setUser({});
    }
  }, []);

  const [showFilterModal, setShowFilterModal] = useState(false);
  const [activeFilters, setActiveFilters] = useState(null);
  const [tempFilters, setTempFilters] = useState({});

  useEffect(() => {
    const handleFilterClick = () => {
      setShowFilterModal((prev) => !prev);
    };

    window.addEventListener("triggerHeaderFilterClick", handleFilterClick);
    return () => {
      window.removeEventListener("triggerHeaderFilterClick", handleFilterClick);
    };
  }, []);

  useEffect(() => {
    if (showFilterModal) {
      setTempFilters(activeFilters || {});
    }
  }, [showFilterModal, activeFilters]);

  const handleApplyFilters = () => {
    const cleaned = {};
    Object.entries(tempFilters).forEach(([k, v]) => {
      if (v !== "" && v !== null && v !== undefined) {
        cleaned[k] = v;
      }
    });
    setActiveFilters(cleaned);
    setShowFilterModal(false);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setTempFilters({});
    setActiveFilters(null);
    setShowFilterModal(false);
    setCurrentPage(1);
  };

  const handleViewMember = async (memberId) => {
    try {
      const resp = await api.get(`/members/${memberId}`);
      // Check if response is an error object
      if (resp.data && (resp.data.type || resp.data.error || !resp.data.id)) {
        console.error("API returned error or invalid data:", resp.data);
        showToast(
          resp.data.message ||
            resp.data.error ||
            "Failed to load member details",
        );
        setViewingMember(null);
      } else {
        setViewingMember(resp.data);
      }
    } catch (err) {
      console.error("Failed to fetch member details:", err);
      showToast("Failed to load member details");
      setViewingMember(null);
    }
  };

  useEffect(() => {
    if (!currentChurchId) return;
    setLoading(true);
    Promise.all([
      api.get("/families", { params: { churchId: currentChurchId } }),
      api.get(`/churches/${currentChurchId}`),
    ])
      .then(([f, c]) => {
        setFamilies(f.data);
        setChurchInfo(c?.data || null);
      })
      .catch((err) => {
        console.error("Failed to load families:", err);
        setFamilies([]);
        setChurchInfo(null);
        setMsg({
          type: "danger",
          text:
            err.response?.data?.message ||
            err.response?.data?.error ||
            "Failed to load families",
        });
      })
      .finally(() => setLoading(false));
  }, [currentChurchId]);

  /* ───────── Excel export ───────── */
  const exportToExcel = () => {
    const exportData = families.map((family) => {
      const memberNames =
        family.Member?.map((m) => `${m.firstName} ${m.lastName}`).join(", ") ||
        "No members";
      return {
        "Family Head Name": getFamilyHeadDisplayName(family),
        "Family ID": family.familyIdNo,
        Gender: capitalizeFirst(family.gender) || "—",
        "Members Count": family.Member?.length || 0,
        "Family Members Names": memberNames,
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Families");
    ws["!cols"] = [
      { wch: 22 },
      { wch: 14 },
      { wch: 10 },
      { wch: 14 },
      { wch: 50 },
    ];
    const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    XLSX.writeFile(wb, `families_${timestamp}.xlsx`);
    showToast(`Download Successful families_${timestamp}.xlsx`);
  };

  /* ───────── Logo helper ───────── */
  const fetchAsDataUrl = async (url) => {
    if (String(url).startsWith("data:")) return url;
    if (String(url).includes("s3") || String(url).includes("amazonaws")) {
      const proxyResp = await api.get(
        `/churches/${currentChurchId}/logo-dataurl`,
      );
      return proxyResp.data.dataUrl;
    }
    const resp = await fetch(url);
    const blob = await resp.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  };

  /* ───────── PDF generation ───────── */
  const downloadFamilyPdf = async (family) => {
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 40;

      const toPlainNumberText = (v) => {
        if (typeof v === "number") return String(v);
        const n = Number(String(v || "").replace(/,/g, ""));
        return Number.isFinite(n) ? String(n) : "0";
      };

      const churchName = churchInfo?.name || "Church";
      const logoUrl = churchInfo?.logo;

      if (logoUrl) {
        try {
          const dataUrl = await fetchAsDataUrl(logoUrl);
          const isPng = String(dataUrl).startsWith("data:image/png");
          doc.addImage(dataUrl, isPng ? "PNG" : "JPEG", 40, 30, 60, 60);
        } catch (_) {}
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text(churchName, 110, 55);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text("Family Report", 110, 75);
      doc.setDrawColor(200);
      doc.line(40, 105, pageWidth - 40, 105);
      y = 130;

      const members = Array.isArray(family?.Member) ? family.Member : [];
      const rows = [
        ["Family ID", family?.familyIdNo || "—"],
        ["Family Head", getFamilyHeadDisplayName(family)],
        ["Members Count", String(members.length)],
        ["Offerings Total", toPlainNumberText(family?.offeringsTotal ?? 0)],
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

      if (y > 700) {
        doc.addPage();
        y = 60;
      }
      y += 8;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Family Members", 40, y);
      y += 14;
      doc.setDrawColor(220);
      doc.line(40, y, pageWidth - 40, y);
      y += 18;

      if (!members.length) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        doc.text("No members linked to this family.", 40, y);
      } else {
        const nameX = 40;
        const relX = Math.floor(pageWidth * 0.62);
        const amtX = pageWidth - 40;

        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text("Name", nameX, y);
        doc.text("Relationship", relX, y);
        doc.text("Offerings", amtX, y, { align: "right" });
        y += 14;
        doc.setFont("helvetica", "normal");

        for (const m of members) {
          const name =
            `${m?.firstName || ""} ${m?.lastName || ""}`.trim() || "—";
          const relationship = String(m?.relationship || "—");
          const offeringText = toPlainNumberText(m?.offeringsTotal ?? 0);
          const wrappedName = doc.splitTextToSize(name, relX - nameX - 10);
          doc.text(wrappedName, nameX, y);
          doc.text(relationship, relX, y);
          doc.text(offeringText, amtX, y, { align: "right" });
          y += Math.max(16, wrappedName.length * 14);
          if (y > 760) {
            doc.addPage();
            y = 60;
          }
        }
      }

      const safeName =
        String(getFamilyHeadDisplayName(family) || "family")
          .trim()
          .replace(/\s+/g, "_") || "family";
      doc.save(`Family_Report_${safeName}.pdf`);
      showToast(`Download Successful ${safeName}.pdf`);
    } catch (err) {
      console.error("Family PDF generation failed:", err);
      setMsg({ type: "danger", text: "Failed to generate Family PDF report" });
      setTimeout(() => setMsg(null), 3000);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  /* ───────── Filtering & Pagination ───────── */
  const searchQ = normalizeSearchQuery(search);
  const visibleFamilies = (() => {
    let result = families;

    if (searchQ) {
      result = result.filter((fam) => {
        const memberNames =
          fam.Member?.map((m) => `${m.firstName} ${m.lastName}`).join(" ") ||
          "";
        const memberRelations =
          fam.Member?.map((m) => m.relationship).join(" ") || "";
        const haystack = [
          fam.headNamePrefix,
          fam.headName,
          fam.familyIdNo,
          fam.gender,
          memberNames,
          memberRelations,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(searchQ);
      });
    }

    if (activeFilters && Object.keys(activeFilters).length > 0) {
      result = result.filter((fam) => {
        for (const [key, filterVal] of Object.entries(activeFilters)) {
          if (filterVal === "" || filterVal === null || filterVal === undefined)
            continue;

          if (key === "startDate") {
            if (!fam.createdAt) return false;
            if (fam.createdAt.split("T")[0] < filterVal) return false;
            continue;
          }

          if (key === "endDate") {
            if (!fam.createdAt) return false;
            if (fam.createdAt.split("T")[0] > filterVal) return false;
            continue;
          }

          if (key === "minMembers") {
            const count = fam.Member?.length || 0;
            if (count < Number(filterVal)) return false;
            continue;
          }

          if (key === "maxMembers") {
            const count = fam.Member?.length || 0;
            if (count > Number(filterVal)) return false;
            continue;
          }

          if (key === "pincode" || key === "area") {
            const matches = fam.Member?.some((m) =>
              String(m[key] || "")
                .toLowerCase()
                .includes(String(filterVal).toLowerCase()),
            );
            if (!matches) return false;
            continue;
          }

          if (key === "gender") {
            const famVal = fam[key] || "Male";
            if (
              String(famVal).toLowerCase() !== String(filterVal).toLowerCase()
            )
              return false;
            continue;
          }

          if (key === "familyId") {
            if (
              !String(fam.familyIdNo || "")
                .toLowerCase()
                .includes(String(filterVal).toLowerCase())
            )
              return false;
            continue;
          }

          if (key === "familyName") {
            const familyHeadName = getFamilyHeadDisplayName(fam);

            if (
              !familyHeadName
                .toLowerCase()
                .includes(String(filterVal).toLowerCase())
            ) {
              return false;
            }
            return false;
            continue;
          }

          if (key === "memberName") {
            const matches = fam.Member?.some((m) =>
              `${m.firstName} ${m.lastName}`
                .toLowerCase()
                .includes(String(filterVal).toLowerCase()),
            );
            if (!matches) return false;
            continue;
          }

          if (key === "relation") {
            const matches = fam.Member?.some((m) =>
              String(m.relationship || "")
                .toLowerCase()
                .includes(String(filterVal).toLowerCase()),
            );
            if (!matches) return false;
            continue;
          }

          const famVal = fam[key];
          if (famVal === undefined || famVal === null) return false;

          if (
            !String(famVal)
              .toLowerCase()
              .includes(String(filterVal).toLowerCase())
          )
            return false;
        }
        return true;
      });
    }

    return result;
  })();

  const totalPages = Math.max(
    1,
    Math.ceil(visibleFamilies.length / rowsPerPage),
  );
  const paginatedFamilies = visibleFamilies.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  const getPageNumbers = () => {
    if (totalPages <= 7)
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    if (currentPage <= 4) return [1, 2, 3, 4, 5, "...", totalPages];
    if (currentPage >= totalPages - 3)
      return [
        1,
        "...",
        totalPages - 4,
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    return [
      1,
      "...",
      currentPage - 1,
      currentPage,
      currentPage + 1,
      "...",
      totalPages,
    ];
  };

  const handleCopyViaLink = async (familyId) => {
    const viaLink = `${window.location.origin}/form/${currentChurchId}?familyId=${familyId}`;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(viaLink);
      } else {
        // Fallback for HTTP or browsers without Clipboard API support
        const textArea = document.createElement("textarea");
        textArea.value = viaLink;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        textArea.style.top = "0";

        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        const copied = document.execCommand("copy");
        document.body.removeChild(textArea);

        if (!copied) {
          throw new Error("Clipboard copy failed");
        }
      }

      showToast("Via link copied to clipboard!");
    } catch (error) {
      console.error("Failed to copy via link:", error);
      showToast("Failed to copy link");
    }
  };

  const handleDeleteFamily = async (familyId, familyName) => {
    const ok = await confirmDelete({
      message: `Are you sure you want to delete the family "${familyName}" and all its members? This action cannot be undone.`,
      title: "Delete Family",
    });
    if (!ok) return;

    try {
      await api.delete(`/families/${familyId}`);
      showSuccess({ message: "Family and all members deleted successfully" });
      const resp = await api.get("/families", {
        params: { churchId: currentChurchId },
      });
      setFamilies(resp.data);
    } catch (err) {
      console.error("Failed to delete family:", err);
      showToast(err.response?.data?.message || "Failed to delete family");
    }
  };

  /* ───────── Render ───────── */
  return (
    <>
      <style jsx>{`
        .modal-body::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      {loading && <LoadingOverlay message="Loading families…" />}

      <div className={styles.wrapper}>
        {/* Header */}
        <div className={styles.header}>
          <div>
            <h1 className={styles.title}>Families</h1>
            <p className={styles.subtitle}>
              Manage church family records and related member information.
            </p>
          </div>
          <button
            className={styles.btnExcelFamilies}
            onClick={exportToExcel}
            disabled={loading || families.length === 0}
          >
            <i className="bi bi-printer"></i> Export Excel
          </button>
        </div>

        {/* Alert */}
        {msg && (
          <div className={`${styles.alert} ${styles["alert-" + msg.type]}`}>
            {msg.text}
          </div>
        )}

        {/* Table card */}
        <div className={styles.card}>
          {activeFilters && Object.keys(activeFilters).length > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 20px",
                background: "#F8FAFC",
                borderBottom: "1px solid #E2E8F0",
                gap: 12,
                flexWrap: "wrap",
                fontFamily: "'Inter', sans-serif",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#64748B",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                  }}
                >
                  Active Filters:
                </span>
                {Object.entries(activeFilters).map(([k, v]) => {
                  const filterLabels = {
                    startDate: "Start Date",
                    endDate: "End Date",
                    minMembers: "Min Members",
                    maxMembers: "Max Members",
                    familyId: "Family ID",
                    familyName: "Family Name",
                    memberName: "Member Name",
                    relation: "Relation",
                    pincode: "Pincode",
                    area: "Area",
                  };
                  const label =
                    filterLabels[k] ||
                    k
                      .replace(/([A-Z])/g, " $1")
                      .replace(/^./, (str) => str.toUpperCase());
                  return (
                    <span
                      key={k}
                      style={{
                        background: "#F1F5F9",
                        border: "1px solid #E2E8F0",
                        color: "#334155",
                        padding: "4px 10px",
                        borderRadius: 6,
                        fontSize: 12,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <strong>{label}:</strong> {v}
                    </span>
                  );
                })}
              </div>
              <button
                onClick={handleClearFilters}
                style={{
                  background: "none",
                  border: "none",
                  color: "#EF4444",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "4px 8px",
                  borderRadius: "4px",
                  transition: "background 0.2s",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "#FEE2E2")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "none")
                }
              >
                Clear All
              </button>
            </div>
          )}

          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Family Id</th>
                  <th>Head Name</th>
                  <th>Gender</th>
                  <th>Members</th>
                  <th>Via Link</th>
                  <th>View</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedFamilies.length === 0 ? (
                  <tr>
                    <td colSpan={7} className={styles.empty}>
                      No families yet.{" "}
                      <a href="/dashboard/members">Create families</a> when
                      adding members.
                    </td>
                  </tr>
                ) : (
                  paginatedFamilies.map((fam) => (
                    <tr key={fam.id}>
                      <td className={styles.familyId}>{fam.familyIdNo}</td>
                      <td className={styles.headName}>
                        {getFamilyHeadDisplayName(fam)}
                      </td>
                      <td>{capitalizeFirst(fam.gender) || "Male"}</td>
                      <td>
                        <span className={styles.membersBadge}>
                          {fam.Member?.length || 0}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={styles.btnCopyLink}
                          title="Copy via link"
                          aria-label="Copy family registration link"
                          onClick={() => handleCopyViaLink(fam.id)}
                        >
                          <i className="bi bi-clipboard" aria-hidden="true"></i>
                          <span>Copy Link</span>
                        </button>
                      </td>
                      <td>
                        <button
                          className={styles.btnView}
                          title="View family"
                          onClick={() => {
                            setSelectedFamily(fam);
                            setShowFamilyModal(true);
                          }}
                        >
                          <img src="\images\view.png" alt="view" />
                        </button>
                      </td>
                      <td>
                        <button
                          className={styles.btnView}
                          title="Delete family"
                          onClick={() =>
                            handleDeleteFamily(fam.id, fam.headName)
                          }
                        >
                          <img src="\images\delete.png" alt="delete" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Footer: rows-per-page + pagination */}
          {!loading && visibleFamilies.length > 0 && (
            <div className={styles.footer}>
              <div className={styles.rowsSelect}>
                <span>Show</span>
                <select
                  value={rowsPerPage}
                  onChange={(e) => {
                    setRowsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                >
                  {[1, 5, 10, 20, 50].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span>Row</span>
              </div>

              <div className={styles.pagination}>
                <button
                  className={styles.pageBtn}
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                >
                  ‹
                </button>

                {getPageNumbers().map((p, i) =>
                  p === "..." ? (
                    <span key={`dots-${i}`} className={styles.pageDots}>
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      className={`${styles.pageBtn} ${currentPage === p ? styles.active : ""}`}
                      onClick={() => setCurrentPage(p)}
                    >
                      {p}
                    </button>
                  ),
                )}

                <button
                  className={styles.pageBtn}
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                >
                  ›
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Family Members Modal */}
        {showFamilyModal && selectedFamily && (
          <div className="modal-overlay">
            <div className="modal" style={{ maxWidth: 600 }}>
              <div
                className="modal-header"
                style={{
                  position: "relative",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  background: "#2D3E50",
                }}
              >
                <h3
                  style={{
                    fontFamily: "'Manrope', sans-serif",
                    margin: 0,
                    color: "#FFFFFF",
                  }}
                >
                  {getFamilyHeadDisplayName(selectedFamily)}{" "}
                </h3>
                <div
                  style={{ display: "flex", gap: "12px", alignItems: "center" }}
                >
                  <button
                    type="button"
                    onClick={() => downloadFamilyPdf(selectedFamily)}
                    title="generate pdf report"
                    aria-label="generate pdf report"
                    className={styles.btnPdfIcon}
                  >
                    <i className="bi bi-filetype-pdf" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="modal-close"
                    onClick={() => setShowFamilyModal(false)}
                    aria-label="Close"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div
                className="modal-body"
                style={{
                  maxHeight: "60vh",
                  overflowY: "auto",
                  scrollbarWidth: "none",
                  msOverflowStyle: "none",
                }}
              >
                <h4
                  style={{
                    textAlign: "center",
                    fontWeight: "700",
                    marginBottom: "20px",
                    fontSize: "18px",
                    color: "#1a2b3c",
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  Details
                </h4>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "20px",
                    marginBottom: "20px",
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  {/* Family Photo */}
                  {selectedFamily.familyPhoto && (
                    <div
                      style={{
                        width: 150,
                        height: 150,
                        overflow: "hidden",
                        backgroundColor: "#f3f4f6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        border: "1px solid #e5e7eb",
                        borderRadius: 8,
                      }}
                    >
                      <img
                        src={selectedFamily.familyPhoto}
                        alt="Family"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    </div>
                  )}

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "180px 1fr",
                      gap: "12px 100px",
                      maxWidth: "460px",
                      width: "100%",
                    }}
                  >
                    <div
                      style={{
                        fontWeight: "700",
                        color: "#111827",
                        fontSize: "15px",
                        textAlign: "right",
                      }}
                    >
                      Family ID :
                    </div>
                    <div
                      style={{
                        color: "#374151",
                        fontWeight: "500",
                        fontSize: "15px",
                        textAlign: "left",
                        wordBreak: "break-word",
                      }}
                    >
                      {selectedFamily.familyIdNo || "N/A"}
                    </div>

                    <div
                      style={{
                        fontWeight: "700",
                        color: "#111827",
                        fontSize: "15px",
                        textAlign: "right",
                      }}
                    >
                      Head Name :
                    </div>
                    <div
                      style={{
                        color: "#374151",
                        fontWeight: "500",
                        fontSize: "15px",
                        textAlign: "left",
                        wordBreak: "break-word",
                      }}
                    >
                      {getFamilyHeadDisplayName(selectedFamily) === "—"
                        ? "N/A"
                        : getFamilyHeadDisplayName(selectedFamily)}{" "}
                    </div>

                    <div
                      style={{
                        fontWeight: "700",
                        color: "#111827",
                        fontSize: "15px",
                        textAlign: "right",
                      }}
                    >
                      Gender :
                    </div>
                    <div
                      style={{
                        color: "#374151",
                        fontWeight: "500",
                        fontSize: "15px",
                        textAlign: "left",
                        wordBreak: "break-word",
                      }}
                    >
                      {capitalizeFirst(selectedFamily.gender) || "Male"}
                    </div>
                  </div>
                </div>

                {/* Members List */}
                <div
                  style={{
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: "20px",
                    marginTop: "20px",
                    maxWidth: "460px",
                    margin: "20px auto 0 auto",
                  }}
                >
                  <h3
                    style={{
                      margin: "0 0 16px 0",
                      color: "#2D3748",
                      fontSize: "18px",
                      fontWeight: "600",
                      textAlign: "center",
                    }}
                  >
                    Family Members ({selectedFamily.Member?.length || 0})
                  </h3>

                  {selectedFamily.Member && selectedFamily.Member.length > 0 ? (
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "12px",
                      }}
                    >
                      {selectedFamily.Member.map((member) => (
                        <div
                          key={member.id}
                          onClick={() => handleViewMember(member.id)}
                          style={{
                            padding: "16px",
                            backgroundColor: "#F7FAFC",
                            borderRadius: "8px",
                            border: "1px solid #E2E8F0",
                            cursor: "pointer",
                            transition: "all 0.2s",
                            textAlign: "left",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = "#EDF2F7";
                            e.currentTarget.style.borderColor = "#CBD5E0";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = "#F7FAFC";
                            e.currentTarget.style.borderColor = "#E2E8F0";
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: "8px",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                              }}
                            >
                              {member.memberPhoto && (
                                <img
                                  src={member.memberPhoto}
                                  alt={member.firstName}
                                  style={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: "50%",
                                    objectFit: "cover",
                                    border: "2px solid #E2E8F0",
                                  }}
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                  }}
                                />
                              )}
                              <div
                                style={{
                                  fontWeight: "600",
                                  color: "#2D3748",
                                  fontSize: "16px",
                                }}
                              >
                                {member.firstName} {member.lastName}
                              </div>
                            </div>
                            <i
                              className="bi bi-eye"
                              style={{ color: "#2D3E50", fontSize: "18px" }}
                            />
                          </div>
                          <div
                            style={{
                              fontSize: "14px",
                              color: "#718096",
                              lineHeight: "1.5",
                            }}
                          >
                            {member.email && (
                              <div style={{ marginBottom: "4px" }}>
                                📧 {member.email}
                              </div>
                            )}
                            {member.phone && (
                              <div style={{ marginBottom: "4px" }}>
                                📱 {member.phone}
                              </div>
                            )}
                            {member.dateOfBirth && (
                              <div style={{ marginBottom: "4px" }}>
                                🎂{" "}
                                {new Date(
                                  member.dateOfBirth,
                                ).toLocaleDateString()}
                              </div>
                            )}
                            {member.gender && (
                              <div style={{ marginBottom: "4px" }}>
                                👤 {member.gender}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div
                      style={{
                        textAlign: "center",
                        padding: "40px 20px",
                        color: "#718096",
                        fontSize: "14px",
                      }}
                    >
                      No members found in this family.
                    </div>
                  )}
                </div>
              </div>

              <div
                className="modal-footer modal-footer--plain"
                style={{
                  display: "flex",
                  justifyContent: "center",
                  marginTop: "16px",
                  marginBottom: "8px",
                }}
              >
                <button
                  className="btn"
                  onClick={() => setShowFamilyModal(false)}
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
              </div>
            </div>
          </div>
        )}

        {/* Family Members View Modal */}
        <FamilyMembersViewModal
          open={!!viewingMember}
          onClose={() => setViewingMember(null)}
          member={viewingMember}
          onEdit={() => {
            setViewingMember(null);
            router.push(
              `/dashboard/members?memberId=${encodeURIComponent(viewingMember.id)}`,
            );
          }}
          onDelete={() => {
            setViewingMember(null);
          }}
        />

        {/* ── Custom Filter Modal ── */}
        {showFilterModal && (
          <div
            className="modal-overlay"
            onClick={(e) =>
              e.target === e.currentTarget && setShowFilterModal(false)
            }
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0, 0, 0, 0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 1000,
              backdropFilter: "blur(4px)",
            }}
          >
            <div
              className="modal"
              style={{
                maxWidth: 640,
                width: "100%",
                background: "white",
                borderRadius: 12,
                boxShadow:
                  "0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04)",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {/* Header */}
              <div
                style={{
                  background: "#2D3E50",
                  padding: "16px 24px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  color: "white",
                  fontFamily: "'Inter', sans-serif",
                }}
              >
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>
                  Families Filter
                </h3>
                <button
                  type="button"
                  onClick={() => setShowFilterModal(false)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "white",
                    fontSize: 24,
                    cursor: "pointer",
                    padding: 0,
                    lineHeight: 1,
                  }}
                >
                  ×
                </button>
              </div>

              {/* Body */}
              <div
                style={{
                  padding: "24px 24px 16px 24px",
                  maxHeight: "calc(100vh - 200px)",
                  overflowY: "auto",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "16px 20px",
                  fontFamily: "'Inter', sans-serif",
                }}
              >
                {/* Date Filters */}
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  <label
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#475569",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Start Registration Date
                  </label>
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <i
                      className="bi bi-calendar3"
                      style={{
                        position: "absolute",
                        left: 14,
                        color: "#64748B",
                        fontSize: 15,
                      }}
                    />
                    <input
                      type="date"
                      value={tempFilters.startDate || ""}
                      onChange={(e) =>
                        setTempFilters((prev) => ({
                          ...prev,
                          startDate: e.target.value,
                        }))
                      }
                      style={{
                        padding: "10px 12px 10px 40px",
                        background: "#F1F5F9",
                        border: "1px solid #E2E8F0",
                        borderRadius: 8,
                        fontSize: 14,
                        color: "#1E293B",
                        width: "100%",
                        outline: "none",
                      }}
                    />
                  </div>
                </div>
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  <label
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#475569",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    End Registration Date
                  </label>
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <i
                      className="bi bi-calendar3"
                      style={{
                        position: "absolute",
                        left: 14,
                        color: "#64748B",
                        fontSize: 15,
                      }}
                    />
                    <input
                      type="date"
                      value={tempFilters.endDate || ""}
                      onChange={(e) =>
                        setTempFilters((prev) => ({
                          ...prev,
                          endDate: e.target.value,
                        }))
                      }
                      style={{
                        padding: "10px 12px 10px 40px",
                        background: "#F1F5F9",
                        border: "1px solid #E2E8F0",
                        borderRadius: 8,
                        fontSize: 14,
                        color: "#1E293B",
                        width: "100%",
                        outline: "none",
                      }}
                    />
                  </div>
                </div>

                {/* Member Count Range */}
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  <label
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#475569",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Min Family Members
                  </label>
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <i
                      className="bi bi-person"
                      style={{
                        position: "absolute",
                        left: 14,
                        color: "#64748B",
                        fontSize: 15,
                      }}
                    />
                    <input
                      type="number"
                      placeholder="e.g. 1"
                      value={tempFilters.minMembers || ""}
                      onChange={(e) =>
                        setTempFilters((prev) => ({
                          ...prev,
                          minMembers: e.target.value,
                        }))
                      }
                      style={{
                        padding: "10px 12px 10px 40px",
                        background: "#F1F5F9",
                        border: "1px solid #E2E8F0",
                        borderRadius: 8,
                        fontSize: 14,
                        color: "#1E293B",
                        width: "100%",
                        outline: "none",
                      }}
                    />
                  </div>
                </div>
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  <label
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#475569",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Max Family Members
                  </label>
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <i
                      className="bi bi-person"
                      style={{
                        position: "absolute",
                        left: 14,
                        color: "#64748B",
                        fontSize: 15,
                      }}
                    />
                    <input
                      type="number"
                      placeholder="e.g. 8"
                      value={tempFilters.maxMembers || ""}
                      onChange={(e) =>
                        setTempFilters((prev) => ({
                          ...prev,
                          maxMembers: e.target.value,
                        }))
                      }
                      style={{
                        padding: "10px 12px 10px 40px",
                        background: "#F1F5F9",
                        border: "1px solid #E2E8F0",
                        borderRadius: 8,
                        fontSize: 14,
                        color: "#1E293B",
                        width: "100%",
                        outline: "none",
                      }}
                    />
                  </div>
                </div>

                {/* Gender of Head */}
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  <label
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#475569",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Gender of Family Head
                  </label>
                  <select
                    value={tempFilters.gender || ""}
                    onChange={(e) =>
                      setTempFilters((prev) => ({
                        ...prev,
                        gender: e.target.value,
                      }))
                    }
                    style={{
                      padding: "10px 16px",
                      background: "#F1F5F9",
                      border: "1px solid #E2E8F0",
                      borderRadius: 8,
                      fontSize: 14,
                      color: "#1E293B",
                      width: "100%",
                      outline: "none",
                      height: 42,
                    }}
                  >
                    <option value="">All</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                {/* Family ID */}
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  <label
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#475569",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Family ID
                  </label>
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <i
                      className="bi bi-hash"
                      style={{
                        position: "absolute",
                        left: 14,
                        color: "#64748B",
                        fontSize: 15,
                      }}
                    />
                    <input
                      type="text"
                      placeholder="e.g. FAM001"
                      value={tempFilters.familyId || ""}
                      onChange={(e) =>
                        setTempFilters((prev) => ({
                          ...prev,
                          familyId: e.target.value,
                        }))
                      }
                      style={{
                        padding: "10px 12px 10px 40px",
                        background: "#F1F5F9",
                        border: "1px solid #E2E8F0",
                        borderRadius: 8,
                        fontSize: 14,
                        color: "#1E293B",
                        width: "100%",
                        outline: "none",
                      }}
                    />
                  </div>
                </div>

                {/* Family Name */}
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  <label
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#475569",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Family Name
                  </label>
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <i
                      className="bi bi-person"
                      style={{
                        position: "absolute",
                        left: 14,
                        color: "#64748B",
                        fontSize: 15,
                      }}
                    />
                    <input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={tempFilters.familyName || ""}
                      onChange={(e) =>
                        setTempFilters((prev) => ({
                          ...prev,
                          familyName: e.target.value,
                        }))
                      }
                      style={{
                        padding: "10px 12px 10px 40px",
                        background: "#F1F5F9",
                        border: "1px solid #E2E8F0",
                        borderRadius: 8,
                        fontSize: 14,
                        color: "#1E293B",
                        width: "100%",
                        outline: "none",
                      }}
                    />
                  </div>
                </div>

                {/* Member Name */}
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  <label
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#475569",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Member Name
                  </label>
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <i
                      className="bi bi-people"
                      style={{
                        position: "absolute",
                        left: 14,
                        color: "#64748B",
                        fontSize: 15,
                      }}
                    />
                    <input
                      type="text"
                      placeholder="e.g. Jane Doe"
                      value={tempFilters.memberName || ""}
                      onChange={(e) =>
                        setTempFilters((prev) => ({
                          ...prev,
                          memberName: e.target.value,
                        }))
                      }
                      style={{
                        padding: "10px 12px 10px 40px",
                        background: "#F1F5F9",
                        border: "1px solid #E2E8F0",
                        borderRadius: 8,
                        fontSize: 14,
                        color: "#1E293B",
                        width: "100%",
                        outline: "none",
                      }}
                    />
                  </div>
                </div>

                {/* Relation */}
                <div
                  style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                  <label
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#475569",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Relation
                  </label>
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <i
                      className="bi bi-link"
                      style={{
                        position: "absolute",
                        left: 14,
                        color: "#64748B",
                        fontSize: 15,
                      }}
                    />
                    <input
                      type="text"
                      placeholder="e.g. Son, Daughter"
                      value={tempFilters.relation || ""}
                      onChange={(e) =>
                        setTempFilters((prev) => ({
                          ...prev,
                          relation: e.target.value,
                        }))
                      }
                      style={{
                        padding: "10px 12px 10px 40px",
                        background: "#F1F5F9",
                        border: "1px solid #E2E8F0",
                        borderRadius: 8,
                        fontSize: 14,
                        color: "#1E293B",
                        width: "100%",
                        outline: "none",
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div
                style={{
                  padding: "16px 24px 24px 24px",
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 12,
                  background: "white",
                  borderBottomLeftRadius: 12,
                  borderBottomRightRadius: 12,
                  fontFamily: "'Inter', sans-serif",
                }}
              >
                <button
                  type="button"
                  onClick={handleClearFilters}
                  style={{
                    background: "white",
                    border: "1.5px solid #2D3E50",
                    color: "#2D3E50",
                    fontWeight: 600,
                    fontSize: 14,
                    padding: "10px 20px",
                    borderRadius: 8,
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "#F1F5F9";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "white";
                  }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilterModal(false)}
                  style={{
                    background: "white",
                    border: "1.5px solid #CBD5E1",
                    color: "#475569",
                    fontWeight: 600,
                    fontSize: 14,
                    padding: "10px 20px",
                    borderRadius: 8,
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "#F8FAFC";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "white";
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyFilters}
                  style={{
                    background: "#2D3E50",
                    border: "none",
                    color: "white",
                    fontWeight: 600,
                    fontSize: 14,
                    padding: "10px 24px",
                    borderRadius: 8,
                    cursor: "pointer",
                    transition: "background 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "#1E293B";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "#2D3E50";
                  }}
                >
                  Apply Filter
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

"use client";

import { useState, useEffect } from "react";
import api from "../../../lib/api";
import * as XLSX from "xlsx";
import { useAuth } from "../../../context/AuthContext";
import { useToast } from "../../../context/ToastContext";
import { useActionModal } from "../../../context/ActionModalContext";
import NewBelieverForm from "../../../components/forms/NewBelieverForm";
import NewBelieverViewModal from "../../../components/forms/NewBelieverViewModal";
import LoadingOverlay from "../../../components/ui/LoadingOverlay";
import Cookies from "js-cookie";
import "bootstrap-icons/font/bootstrap-icons.css";
import familyStyles from "../../../styles/family.module.css";
import adminFamilyStyles from "../../../styles/adminFamily.module.css";
import {
  usePageSearch,
  normalizeSearchQuery,
} from "../../../hooks/usePageSearch";

export default function NewBelieversPage() {
  const { currentChurchId } = useAuth();
  const { showToast } = useToast();
  const { confirmDelete, showSuccess } = useActionModal();
  const [user, setUser] = useState(null);
  const [newBelievers, setNewBelievers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState(null);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedBeliever, setSelectedBeliever] = useState(null);
  const search = usePageSearch();
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [activeFilters, setActiveFilters] = useState(null);
  const [tempFilters, setTempFilters] = useState({});
  const [churchCoreFeatures, setChurchCoreFeatures] = useState(null);
  const [featureDisabled, setFeatureDisabled] = useState(false);

  // Conditional styles based on user role
  const styles = user?.role === "ADMIN" ? adminFamilyStyles : familyStyles;

  useEffect(() => {
    try {
      const raw = Cookies.get("user");
      setUser(raw ? JSON.parse(raw) : {});
    } catch {
      setUser({});
    }
  }, []);

  useEffect(() => {
    const handleFilterClick = () => {
      setShowFilterModal((prev) => !prev);
    };

    window.addEventListener("triggerHeaderFilterClick", handleFilterClick);
    return () => {
      window.removeEventListener("triggerHeaderFilterClick", handleFilterClick);
    };
  }, []);

  // Fetch church config to check if new believers feature is enabled
  useEffect(() => {
    if (!user?.churchId || user?.role === "SYSTEM_ADMIN") return;

    const fetchChurchConfig = async () => {
      try {
        const res = await api.get(`/church-config/${user.churchId}`);
        if (res.data?.settings?.coreFeatures) {
          setChurchCoreFeatures(res.data.settings.coreFeatures);
          if (res.data.settings.coreFeatures.newBelievers === false) {
            setFeatureDisabled(true);
            setLoading(false);
          }
        }
      } catch (err) {
        console.error("Failed to fetch church config:", err);
      }
    };

    fetchChurchConfig();
  }, [user?.churchId, user?.role]);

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

  useEffect(() => {
    if (!currentChurchId || featureDisabled) return;
    setLoading(true);
    api
      .get("/new-believers", { params: { churchId: currentChurchId } })
      .then((res) => {
        setNewBelievers(res.data);
      })
      .catch((err) => {
        console.error("Failed to load new believers:", err);
        setNewBelievers([]);
        setMsg({
          type: "danger",
          text:
            err.response?.data?.message ||
            err.response?.data?.error ||
            "Failed to load new believers",
        });
      })
      .finally(() => setLoading(false));
  }, [currentChurchId, featureDisabled]);

  const handleDelete = async (id, name) => {
    const ok = await confirmDelete({
      message: `Are you sure you want to delete the new believer "${name}"? This action cannot be undone.`,
      title: "Delete New Believer",
    });
    if (!ok) return;

    try {
      await api.delete(`/new-believers/${id}`);
      showSuccess({ message: "New believer deleted successfully" });
      const resp = await api.get("/new-believers", {
        params: { churchId: currentChurchId },
      });
      setNewBelievers(resp.data);
    } catch (err) {
      console.error("Failed to delete new believer:", err);
      showToast(err.response?.data?.message || "Failed to delete new believer");
    }
  };

  const handleView = async (believer) => {
    try {
      const resp = await api.get(`/new-believers/${believer.id}`);
      setSelectedBeliever(resp.data);
      setShowViewModal(true);
    } catch (err) {
      console.error("Failed to fetch believer details:", err);
      showToast("Failed to load believer details");
    }
  };

  const handleAddNew = () => {
    setEditing(null);
    setShowForm(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditing(null);
  };

  const handleViewModalClose = () => {
    setShowViewModal(false);
    setSelectedBeliever(null);
  };

  const handleEditFromView = () => {
    setEditing(selectedBeliever);
    setShowForm(true);
  };

  const handleDeleteFromView = () => {
    if (selectedBeliever) {
      handleDelete(selectedBeliever.id, selectedBeliever.name);
    }
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditing(null);
    // Reload the list
    api
      .get("/new-believers", { params: { churchId: currentChurchId } })
      .then((res) => {
        setNewBelievers(res.data);
      })
      .catch((err) => {
        console.error("Failed to reload new believers:", err);
      });
  };

  const exportToExcel = () => {
    const exportData = filtered.map((believer) => ({
      ID: believer.id,
      Name: believer.name || "—",
      Phone: believer.phone || "—",
      Address: believer.address || "—",
      "Date of Birth": believer.dob
        ? new Date(believer.dob).toLocaleDateString("en-IN")
        : "—",
      Age: believer.age || "—",
      Gender: believer.gender || "—",
      "Marital Status": believer.maritalStatus || "—",
      "Who Brought to Church": believer.whoBroughtToChurch || "—",
      "Can Contact (Phone/Letter)": believer.canContactPhoneLetter
        ? "Yes"
        : "No",
      "Can Visit Home": believer.canVisitHome ? "Yes" : "No",
      "Member of Other Church": believer.memberOfOtherChurch ? "Yes" : "No",
      "Other Church Name": believer.otherChurchName || "—",
      "Prayer Needs": believer.prayerNeeds || "—",
      "Registration Date": believer.date
        ? new Date(believer.date).toLocaleDateString("en-IN")
        : "—",
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "New Believers");
    ws["!cols"] = [
      { wch: 8 }, // ID
      { wch: 25 }, // Name
      { wch: 15 }, // Phone
      { wch: 30 }, // Address
      { wch: 15 }, // Date of Birth
      { wch: 8 }, // Age
      { wch: 10 }, // Gender
      { wch: 15 }, // Marital Status
      { wch: 25 }, // Who Brought to Church
      { wch: 22 }, // Can Contact
      { wch: 15 }, // Can Visit Home
      { wch: 20 }, // Member of Other Church
      { wch: 25 }, // Other Church Name
      { wch: 30 }, // Prayer Needs
      { wch: 18 }, // Registration Date
    ];
    const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    XLSX.writeFile(wb, `new_believers_${timestamp}.xlsx`);
    showToast(`Download Successful new_believers_${timestamp}.xlsx`);
  };

  // Search and pagination
  const searchQ = normalizeSearchQuery(search);
  const filtered = newBelievers.filter((b) => {
    // Apply search filter
    if (searchQ) {
      const haystack = [b.name, b.phone, b.address, b.whoBroughtToChurch]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(searchQ)) return false;
    }

    // Apply active filters
    if (activeFilters && Object.keys(activeFilters).length > 0) {
      for (const [key, filterVal] of Object.entries(activeFilters)) {
        if (filterVal === "" || filterVal === null || filterVal === undefined)
          continue;

        if (key === "gender") {
          if (
            String(b.gender || "").toLowerCase() !==
            String(filterVal).toLowerCase()
          )
            return false;
          continue;
        }

        if (key === "maritalStatus") {
          if (
            String(b.maritalStatus || "").toLowerCase() !==
            String(filterVal).toLowerCase()
          )
            return false;
          continue;
        }

        if (key === "startDate") {
          if (!b.date) return false;
          if (b.date.split("T")[0] < filterVal) return false;
          continue;
        }

        if (key === "endDate") {
          if (!b.date) return false;
          if (b.date.split("T")[0] > filterVal) return false;
          continue;
        }

        const bVal = b[key];
        if (bVal === undefined || bVal === null) return false;
        if (
          !String(bVal).toLowerCase().includes(String(filterVal).toLowerCase())
        )
          return false;
      }
    }

    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const paginated = filtered.slice(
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

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    return new Date(dateStr).toLocaleDateString("en-IN");
  };

  return (
    <>
      {loading && <LoadingOverlay message="Loading new believers…" />}

      {featureDisabled ? (
        <div className={styles.wrapper}>
          <div className={styles.header}>
            <div>
              <h1 className={styles.title}>New Believers</h1>
              <p className={styles.subtitle}>
                Register new believers and track their information.
              </p>
            </div>
          </div>
          <div
            className={styles.card}
            style={{ padding: "40px", textAlign: "center" }}
          >
            <div style={{ fontSize: "48px", marginBottom: "16px" }}>🔒</div>
            <h2 style={{ color: "#64748B", marginBottom: "8px" }}>
              Feature Disabled
            </h2>
            <p style={{ color: "#94A3B8" }}>
              The New Believers feature has been disabled by your church
              administrator.
            </p>
          </div>
        </div>
      ) : (
        <div className={styles.wrapper}>
          {/* Header */}
          <div className={styles.header}>
            <div>
              <h1 className={styles.title}>New Believers</h1>
              <p className={styles.subtitle}>
                Register new believers and track their information.
              </p>
            </div>
            <div className={styles.buttonGroup}>
              <button className={styles.btnPrimary} onClick={handleAddNew}>
                + Add New Believer
              </button>
              <button
                className={styles.btnExcel}
                onClick={exportToExcel}
                disabled={filtered.length === 0}
              >
                <i className="bi bi-printer"></i> Export Excel
              </button>
            </div>
          </div>

          {/* Alert */}
          {msg && (
            <div className={`${styles.alert} ${styles["alert-" + msg.type]}`}>
              {msg.text}
            </div>
          )}

          {/* Table Card */}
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
                      gender: "Gender",
                      maritalStatus: "Marital Status",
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

            {/* Table */}
            <div className={styles.tableWrap}>
              <table className={`${styles.table} ${styles.familyTable}`}>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Date</th>
                    <th>View</th>
                    <th style={{ textAlign: "start" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? (
                    <tr>
                      <td colSpan={6} className={styles.empty}>
                        No new believers yet.{" "}
                        <button
                          onClick={handleAddNew}
                          style={{
                            background: "none",
                            border: "none",
                            color: "#3b82f6",
                            cursor: "pointer",
                            textDecoration: "underline",
                            fontSize: "inherit",
                          }}
                        >
                          Add your first new believer
                        </button>
                      </td>
                    </tr>
                  ) : (
                    paginated.map((believer) => (
                      <tr key={believer.id}>
                        <td className={styles.familyId}>{believer.id}</td>
                        <td className={styles.headName}>
                          {believer.namePrefix
                            ? `${believer.namePrefix} ${believer.name}`
                            : believer.name || "—"}
                        </td>
                        <td>{believer.phone || "—"}</td>
                        <td>{formatDate(believer.date)}</td>
                        <td>
                          <button
                            className={styles.btnView}
                            title="View details"
                            onClick={() => handleView(believer)}
                          >
                            <img src="\images\view.png" alt="view" />
                          </button>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              className={styles.btnView}
                              title="Edit"
                              onClick={() => {
                                setEditing(believer);
                                setShowForm(true);
                              }}
                            >
                              <img src="\images\edit.png" alt="edit" />
                            </button>
                            <button
                              className={styles.btnView}
                              title="Delete"
                              onClick={() =>
                                handleDelete(believer.id, believer.name)
                              }
                            >
                              <img src="\images\delete.png" alt="delete" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer: rows-per-page + pagination */}
            {!loading && filtered.length > 0 && (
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

          {/* Form Modal */}
          {showForm && (
            <div className="modal-overlay">
              <div
                className="modal"
                style={{ maxWidth: 800, maxHeight: "90vh" }}
              >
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
                    {editing ? "Edit New Believer" : "Add New Believer"}
                  </h3>
                  <button
                    type="button"
                    className="modal-close"
                    onClick={handleFormClose}
                    aria-label="Close"
                  >
                    ×
                  </button>
                </div>

                <div
                  className="modal-body"
                  style={{
                    maxHeight: "80vh",
                    overflowY: "auto",
                    scrollbarWidth: "none",
                    msOverflowStyle: "none",
                  }}
                >
                  <style jsx>{`
                    .modal-body::-webkit-scrollbar {
                      display: none;
                    }
                  `}</style>
                  <NewBelieverForm
                    onCancel={handleFormClose}
                    onSuccess={handleFormSuccess}
                    editing={editing}
                  />
                </div>
              </div>
            </div>
          )}

          {/* View Modal */}
          <NewBelieverViewModal
            open={showViewModal}
            onClose={handleViewModalClose}
            believer={selectedBeliever}
            onEdit={handleEditFromView}
            onDelete={handleDeleteFromView}
          />

          {/* Filter Modal */}
          {showFilterModal && (
            <div className="modal-overlay">
              <div className="modal" style={{ maxWidth: 500 }}>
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
                    Filter New Believers
                  </h3>
                  <button
                    type="button"
                    className="modal-close"
                    onClick={() => setShowFilterModal(false)}
                    aria-label="Close"
                  >
                    ×
                  </button>
                </div>

                <div className="modal-body">
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "16px",
                    }}
                  >
                    {/* Gender Filter */}
                    <div>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "6px",
                          fontWeight: 600,
                          fontSize: "14px",
                          color: "#374151",
                        }}
                      >
                        Gender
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
                          width: "100%",
                          padding: "8px 12px",
                          border: "1px solid #d1d5db",
                          borderRadius: "6px",
                          fontSize: "14px",
                        }}
                      >
                        <option value="">All</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    {/* Marital Status Filter */}
                    <div>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "6px",
                          fontWeight: 600,
                          fontSize: "14px",
                          color: "#374151",
                        }}
                      >
                        Marital Status
                      </label>
                      <select
                        value={tempFilters.maritalStatus || ""}
                        onChange={(e) =>
                          setTempFilters((prev) => ({
                            ...prev,
                            maritalStatus: e.target.value,
                          }))
                        }
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          border: "1px solid #d1d5db",
                          borderRadius: "6px",
                          fontSize: "14px",
                        }}
                      >
                        <option value="">All</option>
                        <option value="Married">Married</option>
                        <option value="Unmarried">Unmarried</option>
                        <option value="Widow/ER">Widow/ER</option>
                      </select>
                    </div>

                    {/* Start Date Filter */}
                    <div>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "6px",
                          fontWeight: 600,
                          fontSize: "14px",
                          color: "#374151",
                        }}
                      >
                        Start Date
                      </label>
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
                          width: "100%",
                          padding: "8px 12px",
                          border: "1px solid #d1d5db",
                          borderRadius: "6px",
                          fontSize: "14px",
                        }}
                      />
                    </div>

                    {/* End Date Filter */}
                    <div>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "6px",
                          fontWeight: 600,
                          fontSize: "14px",
                          color: "#374151",
                        }}
                      >
                        End Date
                      </label>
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
                          width: "100%",
                          padding: "8px 12px",
                          border: "1px solid #d1d5db",
                          borderRadius: "6px",
                          fontSize: "14px",
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div
                  className="modal-footer"
                  style={{
                    display: "flex",
                    gap: "12px",
                    justifyContent: "flex-end",
                    padding: "16px 24px",
                    borderTop: "1px solid #e5e7eb",
                  }}
                >
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    style={{
                      padding: "8px 16px",
                      border: "1px solid #d1d5db",
                      borderRadius: "6px",
                      background: "#fff",
                      color: "#374151",
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyFilters}
                    style={{
                      padding: "8px 16px",
                      border: "none",
                      borderRadius: "6px",
                      background: "#2D3E50",
                      color: "#fff",
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

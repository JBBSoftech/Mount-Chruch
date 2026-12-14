"use client";
import React, { useState, useEffect } from "react";
import api from "../../../lib/api";
import DatePicker from "../../../components/DatePicker";
import * as XLSX from "xlsx";
import {
  usePageSearch,
  normalizeSearchQuery,
} from "../../../hooks/usePageSearch";
import { useToast } from "../../../context/ToastContext";
import { useAuth } from "../../../context/AuthContext";
import ToggleSwitch from "../../../components/ui/ToggleSwitch";
import "../../../styles/attendance.css";

export default function MainChurchMinisterAttendance() {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [ministers, setMinisters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [attendanceDate, setAttendanceDate] = useState(() => {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, "0");
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const year = now.getFullYear();
    return `${day}-${month}-${year}`;
  });
  const [attendancePresent, setAttendancePresent] = useState({});
  const [absentReasons, setAbsentReasons] = useState({});
  const [existingAttendance, setExistingAttendance] = useState([]);
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [msg, setMsg] = useState(null);
  const [exportPeriod, setExportPeriod] = useState("daily");
  const [selectedMonth, setSelectedMonth] = useState(() =>
    new Date().toISOString().slice(0, 7),
  );

  const [showFilterModal, setShowFilterModal] = useState(false);
  const [activeFilters, setActiveFilters] = useState(null);
  const [tempFilters, setTempFilters] = useState({});
  const search = usePageSearch();
  const searchQ = normalizeSearchQuery(search);

  // ── Listen for header filter button ──────────────────────────────────────
  useEffect(() => {
    const handleFilterClick = () => setShowFilterModal((prev) => !prev);
    window.addEventListener("triggerHeaderFilterClick", handleFilterClick);
    return () =>
      window.removeEventListener("triggerHeaderFilterClick", handleFilterClick);
  }, []);

  // Sync tempFilters when modal opens
  useEffect(() => {
    if (showFilterModal) setTempFilters(activeFilters || {});
  }, [showFilterModal, activeFilters]);

  const handleApplyFilters = () => {
    const cleaned = {};
    Object.entries(tempFilters).forEach(([k, v]) => {
      if (v !== "" && v !== null && v !== undefined) cleaned[k] = v;
    });
    setActiveFilters(Object.keys(cleaned).length > 0 ? cleaned : null);
    setShowFilterModal(false);
  };

  const handleClearFilters = () => {
    setTempFilters({});
    setActiveFilters(null);
    setShowFilterModal(false);
  };

  // ── Data loading ───────────────────────────────────────────────────────────
  useEffect(() => {
    api
      .get("/management/main-ministers")
      .then((m) => setMinisters(m.data))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (attendanceDate) loadAttendance();
  }, [attendanceDate]);

  const loadAttendance = async () => {
    try {
      const response = await api.get(
        `/management/main-minister-attendance?date=${attendanceDate}`,
      );
      const attendance = response.data;
      setExistingAttendance(attendance);

      const presentState = {};
      const reasonsState = {};
      attendance.forEach((record) => {
        if (record.ministerId) {
          presentState[record.ministerId] = record.present;
          if (!record.present && record.absentReason) {
            reasonsState[record.ministerId] = record.absentReason;
          }
        }
      });
      setAttendancePresent(presentState);
      setAbsentReasons(reasonsState);
    } catch (error) {
      console.error("Error loading attendance:", error);
    }
  };

  // ── Helpers ────────────────────────────────────────────────────────────────
  const isToday = (d) => {
    if (!d) return false;
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const year = today.getFullYear();
    return d === `${day}-${month}-${year}`;
  };
  const isPastDate = (d) => {
    if (!d) return false;
    const [dDay, dMonth, dYear] = d.split("-").map(Number);
    const date = new Date(dYear, dMonth - 1, dDay);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };
  const canEditAttendance = () => isToday(attendanceDate);

  const toggleAttendance = (id) => {
    setAttendancePresent((prev) => ({ ...prev, [id]: !prev[id] }));
    if (attendancePresent[id]) {
      setAbsentReasons((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const updateAbsentReason = (id, reason) => {
    setAbsentReasons((prev) => ({ ...prev, [id]: reason }));
  };

  const markAllAttendance = (val) => {
    const next = {};
    ministers.forEach((m) => (next[m.id] = val));
    setAttendancePresent(next);
    if (val) setAbsentReasons({});
  };

  const saveAttendance = async () => {
    // Validate that absent ministers have reasons
    const absentWithoutReason = ministers.filter((m) => {
      const isAbsent = !attendancePresent[m.id];
      const hasReason =
        absentReasons[m.id] && absentReasons[m.id].trim() !== "";
      return isAbsent && !hasReason;
    });

    if (absentWithoutReason.length > 0) {
      setMsg({
        type: "danger",
        text: `Please provide a reason for absence for ${absentWithoutReason.length} minister(s).`,
      });
      setTimeout(() => setMsg(null), 4000);
      return;
    }

    setSavingAttendance(true);
    try {
      const records = ministers.map((m) => ({
        ministerId: m.id,
        date: attendanceDate,
        present: !!attendancePresent[m.id],
        absentReason: !attendancePresent[m.id]
          ? absentReasons[m.id] || null
          : null,
      }));

      await api.post("/management/main-ministers/attendance/bulk", { records });
      const presentCount = ministers.filter(
        (m) => attendancePresent[m.id],
      ).length;
      setMsg({
        type: "success",
        text: `Attendance saved — ${presentCount} present, ${ministers.length - presentCount} absent.`,
      });
      setTimeout(() => setMsg(null), 4000);
    } catch (error) {
      console.error("Attendance save error:", error);
      setMsg({ type: "danger", text: "Failed to save attendance" });
    }
    setSavingAttendance(false);
  };

  // ── Export to Excel ────────────────────────────────────────────────────────
  const exportToExcel = async () => {
    try {
      let attendanceData = [];

      if (exportPeriod === "daily") {
        attendanceData = ministers.map((m) => {
          const isPresent = !!attendancePresent[m.id];
          return {
            "Minister Name": m.ministerName,
            Designation: m.designation || "Minister",
            "Member Status": m.isMember ? "Member" : "Non-Member",
            Status: isPresent ? "Present" : "Absent",
            "Reason for Absence": isPresent ? "" : absentReasons[m.id] || "",
            Date: attendanceDate,
          };
        });
      } else {
        const startDate = new Date(selectedMonth + "-01");
        const endDate = new Date(
          startDate.getFullYear(),
          startDate.getMonth() + 1,
          0,
        );
        const response = await api.get(
          `/management/main-minister-attendance/range?startDate=${startDate.toISOString().split("T")[0]}&endDate=${endDate.toISOString().split("T")[0]}`,
        );
        const monthlyAttendance = response.data;

        const attendanceMap = {};
        monthlyAttendance.forEach((record) => {
          const minister = ministers.find((m) => m.id === record.ministerId);
          if (minister) {
            if (!attendanceMap[record.ministerId]) {
              attendanceMap[record.ministerId] = {
                "Minister Name": minister.ministerName,
                Designation: minister.designation || "Minister",
                "Member Status": minister.isMember ? "Member" : "Non-Member",
              };
            }
            attendanceMap[record.ministerId][record.date] = record.present
              ? "Present"
              : `Absent${record.absentReason ? " - " + record.absentReason : ""}`;
          }
        });

        const dates = [...new Set(monthlyAttendance.map((r) => r.date))].sort();
        const summaryRow = {
          "Minister Name": "SUMMARY",
          Designation: "",
          "Member Status": "",
        };
        dates.forEach((d) => {
          const dayRecords = monthlyAttendance.filter((r) => r.date === d);
          const presentCount = dayRecords.filter((r) => r.present).length;
          summaryRow[d] =
            `${presentCount} Present, ${dayRecords.length - presentCount} Absent`;
        });

        attendanceData = [...Object.values(attendanceMap), summaryRow];
      }

      const ws = XLSX.utils.json_to_sheet(attendanceData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Attendance");

      let fileName;
      if (exportPeriod === "daily") {
        const formattedDate = new Date(attendanceDate + "T00:00:00")
          .toLocaleDateString("en-IN")
          .replace(/\//g, "-");
        fileName = `Main_Church_Ministers_Attendance_${formattedDate}.xlsx`;
      } else {
        const formattedMonth = new Date(selectedMonth + "-01")
          .toLocaleDateString("en-IN", { year: "numeric", month: "long" })
          .replace(/\s+/g, "_");
        fileName = `Main_Church_Ministers_Attendance_${formattedMonth}.xlsx`;
      }

      XLSX.writeFile(wb, fileName);
      showToast(`Download Successful ${fileName}`);
    } catch (error) {
      console.error("Error exporting to Excel:", error);
      setMsg({ type: "danger", text: "Failed to export attendance data" });
      setTimeout(() => setMsg(null), 3000);
    }
  };

  // ── Filtered display list ──────────────────────────────────────────────────
  const displayList = (() => {
    let result = ministers;

    if (searchQ) {
      result = result.filter((m) =>
        `${m.ministerName || ""} ${m.designation || ""}`
          .toLowerCase()
          .includes(searchQ),
      );
    }

    if (activeFilters && Object.keys(activeFilters).length > 0) {
      result = result.filter((m) => {
        for (const [key, filterVal] of Object.entries(activeFilters)) {
          if (filterVal === "" || filterVal === null || filterVal === undefined)
            continue;

          if (key === "status") {
            const isPresent = !!attendancePresent[m.id];
            if (filterVal === "present" && !isPresent) return false;
            if (filterVal === "absent" && isPresent) return false;
            continue;
          }

          if (key === "isMember") {
            const expected = filterVal === "true";
            if (m.isMember !== expected) return false;
            continue;
          }
        }
        return true;
      });
    }

    return result;
  })();

  // ── Analytics ─────────────────────────────────────────────────────────────
  const presentCount = displayList.filter(
    (m) => attendancePresent[m.id],
  ).length;
  const absentCount = displayList.length - presentCount;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div>
      {/* ── Page header ── */}
      <div className="sunday-att-page-header">
        <div>
          <h1>Main Church Ministers Attendance</h1>
          <p className="sunday-att-page-subtitle">
            Mark daily attendance for main church ministers.
          </p>
        </div>
        <div className="sunday-att-header-actions">
          <select
            value={exportPeriod}
            onChange={(e) => setExportPeriod(e.target.value)}
            className="sunday-att-export-select"
          >
            <option value="daily">Daily</option>
            <option value="monthly">Monthly</option>
          </select>
          <button
            className="sunday-att-btn-save"
            onClick={saveAttendance}
            disabled={savingAttendance || !canEditAttendance()}
            style={{
              background: user?.role === "ADMIN" ? "#2D3E50" : "#395F94",
            }}
          >
            {savingAttendance
              ? "Saving…"
              : canEditAttendance()
                ? "Save Attendance"
                : "View Only"}
          </button>
          <button
            className="sunday-att-btn-export"
            onClick={exportToExcel}
            disabled={ministers.length === 0}
          >
            <i className="bi bi-printer"></i> Export Excel
          </button>
        </div>
      </div>

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div className="sunday-att-card">
        {/* ── Top section ── */}
        <div className="sunday-att-top-section">
          {/* Left: date picker + attendance type */}
          <div className="sunday-att-date-row">
            <div className="form-group">
              <label>
                {exportPeriod === "daily" ? "Attendance Date" : "Service Month"}
              </label>
              {exportPeriod === "daily" ? (
                <DatePicker
                  value={attendanceDate}
                  onChange={setAttendanceDate}
                  max={(() => {
                    const now = new Date();
                    const day = String(now.getDate()).padStart(2, "0");
                    const month = String(now.getMonth() + 1).padStart(2, "0");
                    const year = now.getFullYear();
                    return `${day}-${month}-${year}`;
                  })()}
                />
              ) : (
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  max={new Date().toISOString().slice(0, 7)}
                  className="sunday-att-calendar-trigger"
                />
              )}

              {exportPeriod === "daily" &&
                !existingAttendance.length &&
                isPastDate(attendanceDate) && (
                  <div className="sunday-att-date-hint sunday-att-date-hint--missing">
                    📅 No attendance recorded for this date
                  </div>
                )}
            </div>
            <div className="form-group">
              <label>Attendance Type</label>
              <div className="sunday-att-attendance-type-box">
                Main Church Ministers
              </div>
            </div>
          </div>

          {/* Right: Live Summary */}
          <div className="sunday-att-live-summary">
            <div className="sunday-att-live-summary-title">
              LIVE SUMMARY
              <img
                src="/images/staricon.png"
                alt="star"
                className="veppan"
                style={{ height: "14px", width: "19px" }}
              />
            </div>
            <div className="sunday-att-live-summary-counts">
              <span className="sunday-att-live-summary-present">
                {presentCount}
              </span>
              <span className="sunday-att-live-summary-absent">
                {absentCount}
              </span>
            </div>
            <div className="sunday-att-live-summary-labels">
              <span>PRESENT</span>
              <span className="maja">ABSENT</span>
            </div>
          </div>
        </div>

        {/* ── Action bar ── */}
        <div className="sunday-att-action-bar">
          <div className="sunday-att-action-bar-left">
            <button
              className="sunday-att-btn-mark-all"
              onClick={() => markAllAttendance(true)}
              disabled={!canEditAttendance()}
              style={{
                background: user?.role === "ADMIN" ? "#2D3E50" : "#395F94",
              }}
            >
              Mark All Present
            </button>
            <button
              className="sunday-att-btn-clear-all"
              onClick={() => markAllAttendance(false)}
              disabled={!canEditAttendance()}
            >
              Clear All
            </button>
          </div>
        </div>

        {/* ── Active filter chips ── */}
        {activeFilters && Object.keys(activeFilters).length > 0 && (
          <div className="sunday-att-filter-chips">
            <div className="sunday-att-filter-chips-left">
              <span className="sunday-att-filter-chips-label">
                Active Filters:
              </span>
              {Object.entries(activeFilters).map(([k, v]) => {
                const label =
                  k === "isMember"
                    ? "Type"
                    : k
                        .replace(/([A-Z])/g, " $1")
                        .replace(/^./, (s) => s.toUpperCase());
                const display =
                  k === "isMember"
                    ? v === "true"
                      ? "Church Member"
                      : "Non-Member"
                    : String(v);
                return (
                  <span key={k} className="sunday-att-filter-chip">
                    <strong>{label}:</strong> {display}
                  </span>
                );
              })}
            </div>
            <button
              className="sunday-att-filter-clear-btn"
              onClick={handleClearFilters}
            >
              Clear All
            </button>
          </div>
        )}

        {/* ── Member table ── */}
        {loading ? (
          <p className="sunday-att-member-empty">Loading…</p>
        ) : (
          <table className="sunday-att-member-list-table">
            <thead>
              <tr
                style={{
                  background: user?.role === "ADMIN" ? "#2D3E50" : "#33598D",
                }}
              >
                <th>Minister Name</th>
                <th>Status</th>
                <th>Absent Reason</th>
              </tr>
            </thead>
            <tbody>
              {displayList.map((m) => {
                const isPresent = !!attendancePresent[m.id];
                return (
                  <tr
                    key={m.id}
                    className={isPresent ? "att-row-present" : "att-row-absent"}
                    onClick={() =>
                      canEditAttendance() && toggleAttendance(m.id)
                    }
                  >
                    <td className="sunday-att-member-td-name">
                      <strong>{m.ministerName}</strong>
                      <span>{m.designation || "Minister"}</span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <ToggleSwitch
                        checked={isPresent}
                        onChange={() => toggleAttendance(m.id)}
                        label={isPresent ? "Present" : "Absent"}
                        disabled={!canEditAttendance()}
                      />
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {!isPresent && canEditAttendance() ? (
                        <input
                          type="text"
                          placeholder="Add reason..."
                          value={absentReasons[m.id] || ""}
                          onChange={(e) =>
                            updateAbsentReason(m.id, e.target.value)
                          }
                          className="sunday-att-reason-input"
                          maxLength={255}
                        />
                      ) : (
                        <span className="sunday-att-reason-placeholder">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {displayList.length === 0 && (
                <tr>
                  <td colSpan={3} className="sunday-att-member-empty">
                    No ministers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Filter Modal ── */}
      {showFilterModal && (
        <div
          className="sunday-att-modal-overlay"
          onClick={(e) =>
            e.target === e.currentTarget && setShowFilterModal(false)
          }
        >
          <div className="sunday-att-modal">
            <div className="sunday-att-modal-header">
              <h3>Attendance Filter</h3>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="sunday-att-modal-close-btn"
              >
                ×
              </button>
            </div>

            <div className="sunday-att-modal-body">
              {[
                {
                  key: "status",
                  label: "Attendance Status",
                  options: [
                    { value: "", label: "All Statuses" },
                    { value: "present", label: "Present Only" },
                    { value: "absent", label: "Absent Only" },
                  ],
                },
                {
                  key: "isMember",
                  label: "Membership Status",
                  options: [
                    { value: "", label: "All" },
                    { value: "true", label: "Church Member" },
                    { value: "false", label: "Non-Member" },
                  ],
                },
              ].map(({ key, label, options }) => (
                <div key={key} className="sunday-att-modal-field">
                  <label>{label}</label>
                  <select
                    value={tempFilters[key] || ""}
                    onChange={(e) =>
                      setTempFilters((prev) => ({
                        ...prev,
                        [key]: e.target.value,
                      }))
                    }
                    className="sunday-att-modal-select"
                  >
                    {options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="sunday-att-modal-footer">
              {[
                {
                  label: "Reset",
                  onClick: handleClearFilters,
                  cls: "att-modal-btn--reset",
                },
                {
                  label: "Cancel",
                  onClick: () => setShowFilterModal(false),
                  cls: "att-modal-btn--cancel",
                },
                {
                  label: "Apply Filter",
                  onClick: handleApplyFilters,
                  cls: "att-modal-btn--apply",
                  isAdmin: user?.role === "ADMIN",
                },
              ].map(({ label, onClick, cls, isAdmin }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onClick}
                  className={`sunday-att-modal-btn ${cls}`}
                  style={
                    isAdmin
                      ? { background: "#2D3E50", color: "white" }
                      : undefined
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

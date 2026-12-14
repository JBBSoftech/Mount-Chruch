"use client";
import { useState, useEffect, useRef } from "react";
import api from "../../../lib/api";
import * as XLSX from "xlsx";
import {
  usePageSearch,
  normalizeSearchQuery,
} from "../../../hooks/usePageSearch";
import { useAuth } from "../../../context/AuthContext";
import { useToast } from "../../../context/ToastContext";
import LoadingOverlay from "../../../components/ui/LoadingOverlay";
import ToggleSwitch from "../../../components/ui/ToggleSwitch";
import "../../../styles/attendance.css";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

// ─── Sunday Calendar Helpers ─────────────────────────────────────────────────

function getMostRecentSunday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = today.getDay();
  const diff = day === 0 ? 0 : -day;
  const sunday = new Date(today);
  sunday.setDate(today.getDate() + diff);
  return sunday;
}

function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// ─── Sunday Calendar Component ────────────────────────────────────────────────

function SundayCalendar({ value, onChange }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [viewYear, setViewYear] = useState(() => {
    const d = value ? new Date(value + "T00:00:00") : getMostRecentSunday();
    return d.getFullYear();
  });
  const [viewMonth, setViewMonth] = useState(() => {
    const d = value ? new Date(value + "T00:00:00") : getMostRecentSunday();
    return d.getMonth();
  });
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target))
        setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else setViewMonth((m) => m - 1);
  };

  const nextMonth = () => {
    const nextFirst = new Date(viewYear, viewMonth + 1, 1);
    if (nextFirst <= today) {
      if (viewMonth === 11) {
        setViewMonth(0);
        setViewYear((y) => y + 1);
      } else setViewMonth((m) => m + 1);
    }
  };

  const canGoNext = () => new Date(viewYear, viewMonth + 1, 1) <= today;

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const selectedDate = value ? new Date(value + "T00:00:00") : null;

  const handleSelectSunday = (day) => {
    const picked = new Date(viewYear, viewMonth, day);
    picked.setHours(0, 0, 0, 0);
    if (picked > today) return;
    if (picked.getDay() !== 0) return;
    onChange(toDateString(picked));
    setOpen(false);
  };

  const displayValue = value
    ? new Date(value + "T00:00:00").toLocaleDateString("en-IN", {
        year: "numeric",
        month: "numeric",
        day: "numeric",
      })
    : "Select a Sunday";

  const isTodayCell = (d) => {
    const cell = new Date(viewYear, viewMonth, d);
    cell.setHours(0, 0, 0, 0);
    return cell.toDateString() === today.toDateString();
  };

  const isSelected = (d) => {
    if (!selectedDate) return false;
    const cell = new Date(viewYear, viewMonth, d);
    cell.setHours(0, 0, 0, 0);
    return cell.toDateString() === selectedDate.toDateString();
  };

  const isFuture = (d) => {
    const cell = new Date(viewYear, viewMonth, d);
    cell.setHours(0, 0, 0, 0);
    return cell > today;
  };

  return (
    <div ref={wrapRef} className="sunday-att-calendar-wrap">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="sunday-att-calendar-trigger"
      >
        <span>{displayValue}</span>
        <i className="bi bi-calendar sunday-att-calendar-trigger-arrow"></i>
      </button>

      {open && (
        <div className="sunday-att-calendar-dropdown">
          <div className="sunday-att-calendar-nav">
            <button
              type="button"
              onClick={prevMonth}
              className="sunday-att-calendar-nav-btn"
            >
              ‹
            </button>
            <span className="sunday-att-calendar-month-label">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              disabled={!canGoNext()}
              className="sunday-att-calendar-nav-btn"
            >
              ›
            </button>
          </div>

          <div className="sunday-att-calendar-weekdays">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
              (label, i) => (
                <div
                  key={label}
                  className={`sunday-att-calendar-weekday${i === 0 ? " sunday-att-calendar-weekday--sun" : ""}`}
                >
                  {label}
                </div>
              ),
            )}
          </div>

          <div className="sunday-att-calendar-days">
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const cellDate = new Date(viewYear, viewMonth, day);
              cellDate.setHours(0, 0, 0, 0);
              const isSun = cellDate.getDay() === 0;
              const future = isFuture(day);
              const sel = isSelected(day);
              const todayCell = isTodayCell(day);
              const clickable = isSun && !future;

              let cls = "att-calendar-day";
              if (isSun && !future) {
                cls += " sunday-att-calendar-day--sunday";
                if (sel) cls += " sunday-att-calendar-day--selected";
                if (todayCell) cls += " sunday-att-calendar-day--today";
              }

              return (
                <div
                  key={day}
                  className={cls}
                  onClick={() => clickable && handleSelectSunday(day)}
                  title={
                    isSun && !future
                      ? todayCell
                        ? "Today"
                        : "Past Sunday"
                      : ""
                  }
                >
                  {day}
                </div>
              );
            })}
          </div>

          <div className="sunday-att-calendar-legend">
            <div className="sunday-att-calendar-legend-item">
              <div className="sunday-att-calendar-legend-dot sunday-att-calendar-legend-dot--sunday" />
              Sunday (clickable)
            </div>
            <div className="sunday-att-calendar-legend-item">
              <div className="sunday-att-calendar-legend-dot sunday-att-calendar-legend-dot--selected" />
              Selected
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Attendance Page ─────────────────────────────────────────────────────

export default function AttendancePage() {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [families, setFamilies] = useState([]);
  const [familyHeads, setFamilyHeads] = useState([]);
  const [date, setDate] = useState(() => toDateString(getMostRecentSunday()));
  const [present, setPresent] = useState({});
  const [reasons, setReasons] = useState({});
  const [existingAttendance, setExistingAttendance] = useState([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [showLoadingOverlay, setShowLoadingOverlay] = useState(true);

  // Export state
  const [exportPeriod, setExportPeriod] = useState("daily");
  const [selectedMonth, setSelectedMonth] = useState(() =>
    new Date().toISOString().slice(0, 7),
  );

  // Filter state
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [activeFilters, setActiveFilters] = useState(null);
  const [tempFilters, setTempFilters] = useState({});

  const search = usePageSearch();

  // ── Listen for header filter button ────────────────────────────────────────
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
      .get("/members")
      .then((r) => setMembers(r.data || []))
      .catch((err) => console.error("Failed to load members:", err));

    api
      .get("/families")
      .then((r) => {
        setFamilies(r.data || []);
        const heads = (r.data || []).map((family) => ({
          id: family.id,
          firstName: family.headName.split(" ")[0] || family.headName,
          lastName: family.headName.split(" ").slice(1).join(" ") || "",
          fullName: family.headName,
          familyIdNo: family.familyIdNo,
          isFamilyHead: true,
          familyId: family.id,
          gender: family.gender,
        }));
        setFamilyHeads(heads);
      })
      .catch((err) => console.error("Failed to load families:", err));

    // Add minimum delay to ensure loading overlay is visible
    const timeout = setTimeout(() => {
      setShowLoadingOverlay(false);
    }, 500);

    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (date) loadExistingAttendance();
  }, [date]);

  const loadExistingAttendance = async () => {
    try {
      const response = await api.get(`/attendance?date=${date}`);
      const attendance = response.data || [];
      setExistingAttendance(attendance);

      const presentState = {};
      const reasonsState = {};
      attendance.forEach((record) => {
        if (record.memberId) {
          // All memberIds are now familyIds
          const key = `family_${record.memberId}`;
          presentState[key] = record.present;
          if (record.absentReason) reasonsState[key] = record.absentReason;
        }
      });
      setPresent(presentState);
      setReasons(reasonsState);
    } catch (error) {
      console.error("Error loading attendance:", error);
      setExistingAttendance([]);
      setPresent({});
      setReasons({});
    }
  };

  // ── Helpers ────────────────────────────────────────────────────────────────

  const getKey = (familyId) => `family_${familyId}`;

  const toggle = (familyId) => {
    const key = getKey(familyId);
    setPresent((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const markAll = (val) => {
    const next = {};
    familyHeads.forEach((item) => {
      const key = getKey(item.familyId);
      next[key] = val;
    });
    setPresent(next);
  };

  // ── Filtered display list ──────────────────────────────────────────────────
  const searchQ = normalizeSearchQuery(search);

  const displayList = (() => {
    let result = familyHeads;

    if (searchQ) {
      result = result.filter((item) =>
        `${item.fullName || ""} ${item.familyIdNo || ""}`
          .toLowerCase()
          .includes(searchQ),
      );
    }

    if (activeFilters && Object.keys(activeFilters).length > 0) {
      result = result.filter((item) => {
        for (const [key, filterVal] of Object.entries(activeFilters)) {
          if (filterVal === "" || filterVal === null || filterVal === undefined)
            continue;

          if (key === "status") {
            const k = getKey(item.familyId);
            const isPresent = present[k];
            if (filterVal === "present" && isPresent !== true) return false;
            if (filterVal === "absent" && isPresent !== false) return false;
            if (filterVal === "unmarked" && isPresent !== undefined)
              return false;
            continue;
          }

          if (key === "gender") {
            if (
              String(item.gender || "").toLowerCase() !==
              String(filterVal).toLowerCase()
            )
              return false;
            continue;
          }
        }
        return true;
      });
    }

    return result;
  })();

  // ── Date helpers ───────────────────────────────────────────────────────────
  const isPastDate = (d) => d < new Date().toISOString().split("T")[0];
  const isToday = (d) => d === new Date().toISOString().split("T")[0];

  // ── Analytics ─────────────────────────────────────────────────────────────
  const getPresentCount = (list = displayList) =>
    list.filter((item) => {
      const k = getKey(item.familyId);
      return present[k] === true;
    }).length;

  // ── Export to Excel ────────────────────────────────────────────────────────
  const exportToExcel = async () => {
    try {
      let attendanceData = [];

      if (exportPeriod === "daily") {
        attendanceData = familyHeads.map((item) => {
          const k = getKey(item.familyId);
          const isPresent = !!present[k];
          const reason = reasons[k] || "";
          return {
            "Family ID No": item.familyIdNo,
            "Family Head Name": item.fullName,
            Status: isPresent ? "Present" : "Absent",
            "Reason for Absence": isPresent ? "" : reason,
            Date: date,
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
          `/attendance/range?startDate=${toDateString(startDate)}&endDate=${toDateString(endDate)}`,
        );
        const monthlyAttendance = response.data || [];

        const attendanceMap = {};
        monthlyAttendance.forEach((record) => {
          // memberId is now familyId
          const familyHead = familyHeads.find(
            (fh) => fh.familyId === record.memberId,
          );
          if (!familyHead) return;
          if (!attendanceMap[familyHead.familyId]) {
            attendanceMap[familyHead.familyId] = {
              "Family ID No": familyHead.familyIdNo,
              "Family Head Name": familyHead.fullName,
            };
          }
          attendanceMap[familyHead.familyId][record.date] = record.present
            ? "Present"
            : `Absent${record.absentReason ? " - " + record.absentReason : ""}`;
        });

        const dates = [...new Set(monthlyAttendance.map((r) => r.date))].sort();
        const summaryRow = {
          "Family ID No": "SUMMARY",
          "Family Head Name": "",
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
        const formattedDate = new Date(date + "T00:00:00")
          .toLocaleDateString("en-IN")
          .replace(/\//g, "-");
        fileName = `Sunday_Attendance_${formattedDate}.xlsx`;
      } else {
        const formattedMonth = new Date(selectedMonth + "-01")
          .toLocaleDateString("en-IN", { year: "numeric", month: "long" })
          .replace(/\s+/g, "_");
        fileName = `Sunday_Attendance_${formattedMonth}.xlsx`;
      }

      XLSX.writeFile(wb, fileName);
      showToast(`Download Successful ${fileName}`);
    } catch (error) {
      console.error("Error exporting to Excel:", error);
      setMsg({ type: "danger", text: "Failed to export attendance data" });
      setTimeout(() => setMsg(null), 3000);
    }
  };

  // ── Save attendance ────────────────────────────────────────────────────────
  const save = async () => {
    // Validate that absent families have reasons
    const absentWithoutReason = familyHeads.filter((familyHead) => {
      const k = getKey(familyHead.familyId);
      const isAbsent = present[k] === false;
      const hasReason = reasons[k] && reasons[k].trim() !== "";
      return isAbsent && !hasReason;
    });

    if (absentWithoutReason.length > 0) {
      setMsg({
        type: "danger",
        text: `Please provide a reason for absence for ${absentWithoutReason.length} family/families.`,
      });
      setTimeout(() => setMsg(null), 4000);
      return;
    }

    setSaving(true);
    try {
      const records = familyHeads.map((familyHead) => {
        const k = getKey(familyHead.familyId);
        const isPresent = !!present[k];

        // Send familyId as memberId for all family heads
        return {
          memberId: familyHead.familyId,
          familyId: familyHead.familyId,
          present: isPresent,
          reason: isPresent ? null : reasons[k] || null,
          date,
        };
      });

      if (records.length === 0) {
        setMsg({
          type: "warning",
          text: "No valid members found to save attendance.",
        });
        setTimeout(() => setMsg(null), 4000);
        setSaving(false);
        return;
      }

      await api.post("/attendance/bulk", { records });

      const presentCount = records.filter((r) => r.present).length;
      setMsg({
        type: "success",
        text: `Attendance saved — ${presentCount} present, ${records.length - presentCount} absent.`,
      });
      setTimeout(() => setMsg(null), 4000);
    } catch (error) {
      console.error("Attendance save error:", error);
      const errorData = error.response?.data;
      let errorMessage = "Failed to save attendance";
      if (errorData) {
        const errorMap = {
          DATABASE_FIELD_ERROR:
            "🗄️ Database schema issue - contact administrator",
          DATE_RESTRICTION_ERROR: "📅 Only today's attendance can be marked.",
          AUTHENTICATION_ERROR: "🔐 Please login again",
          AUTHORIZATION_ERROR: "⛔ Access denied - check church permissions",
          DATABASE_CONSTRAINT_ERROR:
            "⚠️ Attendance already recorded for this date",
          FOREIGN_KEY_ERROR: "🔗 Invalid family or member reference",
          CONNECTION_ERROR: "🌐 Database connection failed - try again",
        };
        errorMessage =
          errorMap[errorData.errorType] || errorData.message || errorMessage;
      }
      setMsg({ type: "danger", text: errorMessage });
    }
    setSaving(false);
  };

  // ── Derived values ─────────────────────────────────────────────────────────
  const presentCount = getPresentCount();
  const absentCount = displayList.length - presentCount;
  const attendancePct =
    displayList.length > 0
      ? Math.round((presentCount / displayList.length) * 100)
      : 0;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      {showLoadingOverlay && <LoadingOverlay message="Loading attendance…" />}
      <div>
        {/* ── Page header ── */}
        <div className="sunday-att-page-header">
          <div>
            <h1>Sunday Attendance</h1>
            <p className="sunday-att-page-subtitle">
              Mark attendance for Sunday Service and Ministers
            </p>
          </div>
          <div className="sunday-att-header-actions sunday-att-header-actions-right">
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
              onClick={save}
              disabled={saving}
              style={{
                background: user?.role === "ADMIN" ? "#2D3E50" : "#395F94",
              }}
            >
              {saving ? "Saving…" : "Save Attendance"}
            </button>
            <button className="sunday-att-btn-export" onClick={exportToExcel}>
              <i className="bi bi-printer"></i> Export Excel
            </button>
          </div>
        </div>

        {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

        <div className="sunday-att-card">
          {/* ── Top section ── */}
          <div className="sunday-att-top-section">
            <div className="sunday-att-date-row">
              <div className="form-group">
                <label>
                  {exportPeriod === "daily" ? "Service Date" : "Service Month"}
                </label>
                {exportPeriod === "daily" ? (
                  <SundayCalendar value={date} onChange={setDate} />
                ) : (
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    max={new Date().toISOString().slice(0, 7)}
                    className="sunday-att-calendar-trigger"
                  />
                )}
                {exportPeriod === "daily" && existingAttendance.length > 0 && (
                  <div
                    className={`sunday-att-date-hint ${isToday(date) ? "att-date-hint--today" : "att-date-hint--past"}`}
                  />
                )}
                {exportPeriod === "daily" &&
                  !existingAttendance.length &&
                  isPastDate(date) && (
                    <div className="sunday-att-date-hint sunday-att-date-hint--missing" />
                  )}
              </div>
              <div className="form-group">
                <label>Attendance Type</label>
                <div className="sunday-att-attendance-type-box">
                  Sunday Attendance
                </div>
              </div>
            </div>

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
                onClick={() => markAll(true)}
                style={{
                  background: user?.role === "ADMIN" ? "#2D3E50" : "#395F94",
                }}
              >
                Mark All Present
              </button>
              <button
                className="sunday-att-btn-clear-all"
                onClick={() => markAll(false)}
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
                  const label = k
                    .replace(/([A-Z])/g, " $1")
                    .replace(/^./, (s) => s.toUpperCase());
                  return (
                    <span key={k} className="sunday-att-filter-chip">
                      <strong>{label}:</strong> {String(v)}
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
          <table className="sunday-att-member-list-table">
            <thead>
              <tr
                style={{
                  background: user?.role === "ADMIN" ? "#2D3E50" : "#33598D",
                }}
              >
                <th>Member Name</th>
                <th>Status</th>
                <th>Absent Reason</th>
              </tr>
            </thead>
            <tbody>
              {displayList.map((item) => {
                const k = getKey(item.familyId);
                const isPresent = !!present[k];

                return (
                  <tr
                    key={item.id}
                    className={
                      isPresent
                        ? "sunday-att-row-present"
                        : "sunday-att-row-absent"
                    }
                    onClick={() => toggle(item.familyId)}
                  >
                    <td className="sunday-att-member-td-name">
                      <strong>{item.fullName}</strong>
                      <span>{item.familyIdNo}</span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <ToggleSwitch
                        checked={isPresent}
                        onChange={() => toggle(item.familyId)}
                        label={isPresent ? "Present" : "Absent"}
                      />
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {!isPresent ? (
                        <input
                          type="text"
                          placeholder="Add reason..."
                          value={reasons[k] || ""}
                          onChange={(e) =>
                            setReasons((prev) => ({
                              ...prev,
                              [k]: e.target.value,
                            }))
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
                    No members found. Add members first.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
                      { value: "unmarked", label: "Unmarked Only" },
                    ],
                  },
                  {
                    key: "gender",
                    label: "Gender of Family Head",
                    options: [
                      { value: "", label: "All" },
                      { value: "Male", label: "Male" },
                      { value: "Female", label: "Female" },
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
                    style={isAdmin ? { background: "#2D3E50" } : undefined}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

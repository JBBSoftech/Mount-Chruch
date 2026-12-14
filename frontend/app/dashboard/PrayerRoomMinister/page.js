"use client";
import React, { useState, useEffect, useRef } from "react";
import Cookies from "js-cookie";
import api from "../../../lib/api";
import { useActionModal } from "../../../context/ActionModalContext";
import { useToast } from "../../../context/ToastContext";
import * as XLSX from "xlsx";
import dtStyles from "../../../styles/dataTable.module.css";
import MinisterDirectorySection from "../../../components/management/MinisterDirectorySection";
import ManagementFormModal from "../../../components/management/ManagementFormModal";
import MinisterViewDetails from "../../../components/management/MinisterViewDetails";
import NameInputWithPrefix from "../../../components/ui/NameInputWithPrefix";
import DatePicker from "../../../components/DatePicker";
import LoadingOverlay from "../../../components/ui/LoadingOverlay";
import adminStyles from "../../../styles/admin.module.css";
import {
  usePageSearch,
  normalizeSearchQuery,
} from "../../../hooks/usePageSearch";
import { capitalizeWords } from "../../../lib/textFormat";
import "bootstrap-icons/font/bootstrap-icons.css";

const EMPTY = {
  isMember: null,
  ministerPrefix: "",
  ministerName: "",
  designation: "",
  churchId: "",
  // Non-member fields
  firstName: "",
  lastName: "",
  gender: "",
  birthdayDate: "",
  age: "",
  weddingDate: "",
  marriedYears: "",
  baptismDate: "",
  baptizedYears: "",
  address: "",
  contactNo: "",
};

const PREFIXES = ["Mr", "Mrs", "Ms"];
const cardStyle = {
  border: "1px solid #e2e8f0",
  borderRadius: 8,
  padding: 12,
  backgroundColor: "#f8fafc",
};
const inputStyle = {
  width: "100%",
  padding: 8,
  border: "1px solid #ccc",
  borderRadius: 4,
};
const errStyle = { color: "#DC2626", fontSize: 12, margin: "4px 0 0 0" };

export default function PrayeRoomMinister() {
  const { confirmDelete, showSuccess } = useActionModal();
  const { showToast } = useToast();
  const [ministers, setMinisters] = useState([]);
  const [members, setMembers] = useState([]);
  const [churches, setChurches] = useState([]);
  const [loading, setLoading] = useState(true);
  const search = usePageSearch();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedMinister, setSelectedMinister] = useState(null);

  // Member autocomplete state
  const [memberSuggestions, setMemberSuggestions] = useState([]);
  const [showMemberSuggestions, setShowMemberSuggestions] = useState(false);

  useEffect(() => {
    const fetchChurches = async () => {
      try {
        const raw = Cookies.get("user");
        if (!raw) return [];
        const u = JSON.parse(raw);
        // Super Admin and System Admin can see all churches, regular admins see only their own
        if (u.role === "SUPER_ADMIN" || u.role === "SYSTEM_ADMIN") {
          const res = await api.get("/churches");
          return res.data;
        } else {
          const res = await api.get("/churches/my-church");
          return res.data ? [res.data] : [];
        }
      } catch (err) {
        console.error("Error fetching churches:", err);
        return [];
      }
    };

    Promise.all([
      api.get("/management/prayer-room-ministers"),
      api.get("/members"),
      fetchChurches(),
    ])
      .then(([m, mem, c]) => {
        setMinisters(m.data);
        setMembers(mem.data);
        setChurches(c);
      })
      .finally(() => setLoading(false));
  }, []);

  // Member autocomplete effect
  const memberSearchTimerRef = useRef(null);
  const memberSearchRequestRef = useRef(0);
  const skipNextSearchRef = useRef(false);

  useEffect(() => {
    clearTimeout(memberSearchTimerRef.current);
    const requestId = ++memberSearchRequestRef.current;

    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return undefined;
    }

    const q = String(form.ministerName || "").trim();
    const looksLikeMemberId = /^[a-z]{0,3}\d+$/i.test(q) || /^f/i.test(q);
    const minLen = looksLikeMemberId ? 1 : 2;

    if (form.isMember !== true || q.length < minLen) {
      setMemberSuggestions([]);
      setShowMemberSuggestions(false);
      return undefined;
    }

    memberSearchTimerRef.current = setTimeout(async () => {
      try {
        const { data } = await api.get("/members/search", {
          params: { q, take: 15 },
        });
        if (requestId !== memberSearchRequestRef.current) return;
        const results = Array.isArray(data) ? data : [];
        setMemberSuggestions(results);
        setShowMemberSuggestions(results.length > 0);
      } catch {
        if (requestId !== memberSearchRequestRef.current) return;
        setMemberSuggestions([]);
        setShowMemberSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(memberSearchTimerRef.current);
  }, [form.ministerName, form.isMember]);

  useEffect(() => {
    return () => {
      clearTimeout(memberSearchTimerRef.current);
      memberSearchRequestRef.current += 1;
    };
  }, []);

  // Calculate years in real-time when date fields change
  useEffect(() => {
    const today = new Date();

    // Helper function to parse DD-MM-YYYY format
    const parseDmy = (s) => {
      if (!s || typeof s !== "string") return null;
      const [d, m, y] = s.split("-").map(Number);
      if (!y || !m || !d) return null;
      const dt = new Date(y, m - 1, d);
      return Number.isNaN(dt.getTime()) ? null : dt;
    };

    // Calculate age
    if (form.birthdayDate) {
      const birthDate = parseDmy(form.birthdayDate);
      if (birthDate) {
        let calculatedAge = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (
          monthDiff < 0 ||
          (monthDiff === 0 && today.getDate() < birthDate.getDate())
        ) {
          calculatedAge--;
        }
        setForm((prev) => ({ ...prev, age: calculatedAge }));
      } else {
        setForm((prev) => ({ ...prev, age: "" }));
      }
    } else {
      setForm((prev) => ({ ...prev, age: "" }));
    }

    // Calculate married years
    if (form.weddingDate) {
      const weddingDate = parseDmy(form.weddingDate);
      if (weddingDate) {
        let marriedYears = today.getFullYear() - weddingDate.getFullYear();
        const monthDiff = today.getMonth() - weddingDate.getMonth();
        if (
          monthDiff < 0 ||
          (monthDiff === 0 && today.getDate() < weddingDate.getDate())
        ) {
          marriedYears--;
        }
        setForm((prev) => ({ ...prev, marriedYears }));
      } else {
        setForm((prev) => ({ ...prev, marriedYears: "" }));
      }
    } else {
      setForm((prev) => ({ ...prev, marriedYears: "" }));
    }

    // Calculate baptized years
    if (form.baptismDate) {
      const baptismDate = parseDmy(form.baptismDate);
      if (baptismDate) {
        let baptizedYears = today.getFullYear() - baptismDate.getFullYear();
        const monthDiff = today.getMonth() - baptismDate.getMonth();
        if (
          monthDiff < 0 ||
          (monthDiff === 0 && today.getDate() < baptismDate.getDate())
        ) {
          baptizedYears--;
        }
        setForm((prev) => ({ ...prev, baptizedYears }));
      } else {
        setForm((prev) => ({ ...prev, baptizedYears: "" }));
      }
    } else {
      setForm((prev) => ({ ...prev, baptizedYears: "" }));
    }
  }, [form.birthdayDate, form.weddingDate, form.baptismDate]);

  const searchQ = normalizeSearchQuery(search);
  const filtered = ministers.filter((m) =>
    `${m.ministerName} ${m.designation || ""} ${m.phone || ""}`
      .toLowerCase()
      .includes(searchQ),
  );

  const set = (k, v) => {
    setForm((p) => ({ ...p, [k]: v }));
    if (fieldErrors[k]) {
      setFieldErrors((p) => ({ ...p, [k]: null }));
    }
  };

  const handleMemberSelect = (member) => {
    skipNextSearchRef.current = true;
    setForm((p) => ({
      ...p,
      ministerName: capitalizeWords(member.name || ""),
      memberId: member.id || "",
      isMember: true,
    }));
    setMemberSuggestions([]);
    setShowMemberSuggestions(false);
  };

  const restrictSpecialChars = (value) => {
    return value.replace(/[^a-zA-Z0-9\s.,'-]/g, "");
  };

  const restrictToLettersOnly = (value) => {
    return value.replace(/[^a-zA-Z\s]/g, "");
  };

  const handleInputChange = (field, value) => {
    let filteredValue;
    if (field === "ministerName" || field === "designation") {
      filteredValue = restrictToLettersOnly(value);
    } else {
      filteredValue = restrictSpecialChars(value);
    }
    setForm((p) => ({ ...p, [field]: filteredValue }));
    if (fieldErrors[field]) {
      setFieldErrors((p) => ({ ...p, [field]: null }));
    }
  };

  const getUserChurchId = () => {
    try {
      const raw = Cookies.get("user");
      if (!raw) return "";
      const u = JSON.parse(raw);
      return u?.churchId || "";
    } catch {
      return "";
    }
  };

  const openNew = () => {
    setForm({ ...EMPTY, churchId: getUserChurchId() || churches[0]?.id || "" });
    setEditing(null);
    setMsg(null);
    setFieldErrors({});
    setShowForm(true);
  };

  const openEdit = (m) => {
    // Helper function to convert ISO date to DD-MM-YYYY format
    const formatDateToDmy = (date) => {
      if (!date) return "";
      const d = new Date(date);
      if (Number.isNaN(d.getTime())) return "";
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}-${month}-${year}`;
    };

    const draft = {
      ...m,
      ministerPrefix: "",
      ministerName: m.ministerName,
      // Ensure non-member fields are loaded
      firstName: m.firstName || "",
      lastName: m.lastName || "",
      gender: m.gender || "",
      birthdayDate: formatDateToDmy(m.birthdayDate),
      weddingDate: formatDateToDmy(m.weddingDate),
      baptismDate: formatDateToDmy(m.baptismDate),
      address: m.address || "",
      contactNo: m.contactNo || "",
    };
    const prefixMatch = /^((Mr|Mrs|Ms))\s+(.+)$/.exec(m.ministerName || "");
    if (prefixMatch) {
      draft.ministerPrefix = prefixMatch[1];
      draft.ministerName = prefixMatch[3];
    }
    setForm(draft);
    setEditing(m.id);
    setMsg(null);
    setFieldErrors({});
    setShowForm(true);
  };

  const openView = (m) => {
    setSelectedMinister(m);
    setShowViewModal(true);
  };

  const save = async () => {
    const churchId =
      form.churchId || getUserChurchId() || churches[0]?.id || "";
    const errors = {};

    if (!form.ministerName) {
      errors.ministerName = "Minister name is required";
    }
    if (!form.designation) {
      errors.designation = "Designation is required";
    }
    if (!churchId) {
      errors.churchId = "Church is required";
    }

    // Validate non-member fields if isMember is false
    if (form.isMember === false) {
      if (!form.firstName) {
        errors.firstName = "First name is required for non-members";
      }
      if (!form.lastName) {
        errors.lastName = "Last name is required for non-members";
      }
      if (!form.gender) {
        errors.gender = "Gender is required for non-members";
      }
      if (!form.contactNo) {
        errors.contactNo = "Contact number is required for non-members";
      }
      if (
        form.contactNo &&
        !/^\d{10}$/.test(form.contactNo.replace(/\D/g, ""))
      ) {
        errors.contactNo = "Contact number must be exactly 10 digits";
      }
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      const formData = {
        isMember: form.isMember,
        ministerName: [form.ministerPrefix, form.ministerName]
          .filter(Boolean)
          .join(" ")
          .substring(0, 100),
        designation: form.designation
          ? form.designation.substring(0, 100)
          : null,
        churchId: churchId.substring(0, 20),
      };

      // Add non-member fields if isMember is false
      if (form.isMember === false) {
        formData.firstName = form.firstName
          ? form.firstName.substring(0, 100)
          : null;
        formData.lastName = form.lastName
          ? form.lastName.substring(0, 100)
          : null;
        formData.gender = form.gender ? form.gender.substring(0, 20) : null;

        // Helper function to parse DD-MM-YYYY format
        const parseDmy = (s) => {
          if (!s || typeof s !== "string") return null;
          const [d, m, y] = s.split("-").map(Number);
          if (!y || !m || !d) return null;
          const dt = new Date(y, m - 1, d);
          return Number.isNaN(dt.getTime()) ? null : dt;
        };

        formData.birthdayDate = parseDmy(form.birthdayDate);
        formData.weddingDate = parseDmy(form.weddingDate);
        formData.baptismDate = parseDmy(form.baptismDate);
        formData.address = form.address ? form.address.substring(0, 255) : null;
        formData.contactNo = form.contactNo
          ? form.contactNo.substring(0, 20)
          : null;

        // Calculate age and years
        const today = new Date();

        // Calculate age
        if (formData.birthdayDate) {
          const birthDate = formData.birthdayDate;
          let calculatedAge = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          if (
            monthDiff < 0 ||
            (monthDiff === 0 && today.getDate() < birthDate.getDate())
          ) {
            calculatedAge--;
          }
          formData.age = calculatedAge;
        }

        // Calculate married years
        if (formData.weddingDate) {
          const weddingDate = formData.weddingDate;
          let marriedYears = today.getFullYear() - weddingDate.getFullYear();
          const monthDiff = today.getMonth() - weddingDate.getMonth();
          if (
            monthDiff < 0 ||
            (monthDiff === 0 && today.getDate() < weddingDate.getDate())
          ) {
            marriedYears--;
          }
          formData.marriedYears = marriedYears;
        }

        // Calculate baptized years
        if (formData.baptismDate) {
          const baptismDate = formData.baptismDate;
          let baptizedYears = today.getFullYear() - baptismDate.getFullYear();
          const monthDiff = today.getMonth() - baptismDate.getMonth();
          if (
            monthDiff < 0 ||
            (monthDiff === 0 && today.getDate() < baptismDate.getDate())
          ) {
            baptizedYears--;
          }
          formData.baptizedYears = baptizedYears;
        }
      }

      if (editing) {
        await api.put(`/management/prayer-room-ministers/${editing}`, formData);
      } else {
        await api.post("/management/prayer-room-ministers", formData);
      }
      const { data } = await api.get("/management/prayer-room-ministers");
      setMinisters(data);
      setShowForm(false);
      showSuccess({ message: "Minister saved successfully." });
      setMsg({ type: "success", text: "Minister saved successfully." });
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      setMsg({
        type: "danger",
        text: err.response?.data?.message || "Failed to save minister",
      });
    }
    setSaving(false);
  };

  const del = async (id) => {
    const ok = await confirmDelete({
      message: "Are you Sure you want to Delete this minister?",
    });
    if (!ok) return;
    try {
      await api.delete(`/management/prayer-room-ministers/${id}`);
      setMinisters((p) => p.filter((m) => m.id !== id));
      setMsg({ type: "success", text: "Minister deleted successfully." });
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      setMsg({ type: "danger", text: "Failed to delete minister" });
    }
  };

  const exportMinistersList = () => {
    const exportData = filtered.map((m) => {
      const baseData = {
        "Member/Not Member": m.isMember ? "Church Member" : "Non-Member",
        "Minister Name": m.ministerName,
        Designation: m.designation || "",
      };

      if (!m.isMember) {
        return {
          ...baseData,
          "First Name": m.firstName || "",
          "Last Name": m.lastName || "",
          Gender: m.gender || "",
          "Birthday Date": m.birthdayDate
            ? new Date(m.birthdayDate).toLocaleDateString()
            : "",
          Age: m.age || "",
          "Wedding Date": m.weddingDate
            ? new Date(m.weddingDate).toLocaleDateString()
            : "",
          "Married Years": m.marriedYears || "",
          "Date of Baptism": m.baptismDate
            ? new Date(m.baptismDate).toLocaleDateString()
            : "",
          "Baptized Years": m.baptizedYears || "",
          Address: m.address || "",
          "Contact No": m.contactNo || "",
        };
      }

      return baseData;
    });
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Ministers");
    XLSX.writeFile(
      wb,
      `Prayer_Room_Ministers_${new Date().toISOString().slice(0, 10)}.xlsx`,
    );
    showToast(
      `Download Successful Prayer_Room_Ministers_${new Date().toISOString().slice(0, 10)}.xlsx`,
    );
  };

  const downloadMinisterAttendance = async (minister) => {
    try {
      const { data } = await api.get(
        "/management/prayer-room-minister-attendance",
        {
          params: { ministerId: minister.id },
        },
      );

      if (!data || data.length === 0) {
        showToast("No attendance records found for this minister");
        return;
      }

      const exportData = data.map((record) => ({
        "Minister Name": minister.ministerName,
        Date: new Date(record.date).toLocaleDateString(),
        Present: record.present ? "Yes" : "No",
        "Absent Reason": record.absentReason || "",
      }));

      // Create worksheet with title and header rows
      const wsData = [
        ["MINISTER ATTENDANCE REPORT"],
        [""],
        [`Minister: ${minister.ministerName}`],
        [`Report Date: ${new Date().toLocaleDateString()}`],
        [""],
        ["Minister Name", "Date", "Present", "Absent Reason"],
        ...exportData.map((row) => [
          row["Minister Name"],
          row["Date"],
          row["Present"],
          row["Absent Reason"],
        ]),
      ];

      const ws = XLSX.utils.aoa_to_sheet(wsData);

      // Set column widths
      ws["!cols"] = [
        { wch: 25 }, // Minister Name
        { wch: 15 }, // Date
        { wch: 10 }, // Present
        { wch: 30 }, // Absent Reason
      ];

      // Merge title row
      ws["!merges"] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } }, // Merge title row across all columns
      ];

      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Attendance");

      const fileName = `${minister.ministerName.replace(/\s+/g, "_")}_Attendance_${new Date().toISOString().slice(0, 10)}.xlsx`;
      XLSX.writeFile(wb, fileName);
      showToast(`Download Successful ${fileName}`);
    } catch (err) {
      console.error("Error downloading attendance:", err);
      showToast("Failed to download attendance");
    }
  };

  return (
    <div className={dtStyles.wrapper}>
      {loading && <LoadingOverlay message="Loading ministers…" />}
      {msg && (
        <div
          className={`${dtStyles.alert} ${msg.type === "success" ? dtStyles.alertSuccess : dtStyles.alertDanger}`}
        >
          {msg.text}
        </div>
      )}

      <MinisterDirectorySection
        title="Prayer Room Ministers"
        subtitle="Oversee and manage the spiritual leadership team for the sanctuary."
        ministers={ministers}
        loading={loading}
        search={search}
        exportLabel="Export Excel"
        onExport={exportMinistersList}
        exportDisabled={filtered.length === 0}
        onAdd={openNew}
        onEdit={openEdit}
        onDelete={del}
        onView={openView}
        onDownloadAttendance={downloadMinisterAttendance}
        showNonMemberColumn={true}
        emptyMessage="No ministers found. Click Add New to create one."
      />

      <ManagementFormModal
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? "Edit Minister" : "Add New Minister"}
        isAddNew={!editing}
        footer={
          <>
            <button
              type="button"
              className={adminStyles.btnCancel}
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={adminStyles.btnSubmit}
              onClick={save}
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editing
                  ? "Update Minister"
                  : "Add Minister"}
            </button>
          </>
        }
      >
        <div className="form-grid form-grid-2">
          <div className="form-section-title" style={{ gridColumn: "1 / -1" }}>
            Minister Information
          </div>

          {/* Minister Name card */}
          <div className="form-group" data-field="ministerName">
            <label
              style={{
                display: "block",
                fontWeight: 600,
                marginTop: 0,
                marginLeft: 5,
                marginBottom: 6,
              }}
            >
              Minister Name *
            </label>

            <div style={cardStyle}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 30,
                  whiteSpace: "nowrap",
                  paddingBottom: 10,
                }}
              >
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name="memberStatus"
                    checked={form.isMember === true}
                    onChange={() => set("isMember", true)}
                  />
                  Member
                </label>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="radio"
                    name="memberStatus"
                    checked={form.isMember === false}
                    onChange={() => {
                      set("isMember", false);
                      setForm((p) => ({ ...p, memberId: "" }));
                      setMemberSuggestions([]);
                      setShowMemberSuggestions(false);
                    }}
                  />
                  Not Member
                </label>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <select
                  value={form.ministerPrefix || ""}
                  onChange={(e) => set("ministerPrefix", e.target.value)}
                  style={{
                    width: 80,
                    padding: 8,
                    border: "1px solid #ccc",
                    borderRadius: 4,
                  }}
                >
                  <option value="">Select</option>
                  {PREFIXES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>

                <div style={{ flex: 1, position: "relative" }}>
                  <input
                    type="text"
                    name="ministerName"
                    value={form.ministerName || ""}
                    placeholder="Enter minister's full name"
                    onChange={(e) =>
                      handleInputChange("ministerName", e.target.value)
                    }
                    onFocus={() => {
                      if (
                        form.isMember === true &&
                        memberSuggestions.length > 0
                      )
                        setShowMemberSuggestions(true);
                    }}
                    style={inputStyle}
                  />

                  {form.isMember === true &&
                    showMemberSuggestions &&
                    memberSuggestions.length > 0 && (
                      <div
                        style={{
                          position: "absolute",
                          top: "100%",
                          left: 0,
                          right: 0,
                          zIndex: 1000,
                          background: "#fff",
                          border: "1px solid #ddd",
                          borderRadius: 4,
                          maxHeight: 180,
                          overflowY: "auto",
                        }}
                      >
                        {memberSuggestions.map((m) => (
                          <div
                            key={m.id || m.memberId || m.uniqueId}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleMemberSelect(m)}
                            style={{
                              padding: "12px 16px",
                              cursor: "pointer",
                              borderBottom: "1px solid #e5e7eb",
                            }}
                          >
                            <div
                              style={{
                                fontWeight: 700,
                                textTransform: "capitalize",
                              }}
                            >
                              {m.name}
                            </div>
                            <div
                              style={{
                                fontSize: 13,
                                color: "#64748b",
                                marginTop: 3,
                              }}
                            >
                              {m.memberId}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                </div>
              </div>
            </div>

            {fieldErrors.ministerName && (
              <p style={errStyle}>{fieldErrors.ministerName}</p>
            )}
          </div>

          {/* Designation */}
          <div className="form-group" style={{ marginTop: 0, marginBottom: 6 }}>
            <label
              style={{ display: "block", fontWeight: 600, marginBottom: 6 }}
            >
              Designation *
            </label>
            <input
              value={form.designation}
              onChange={(e) => handleInputChange("designation", e.target.value)}
              placeholder="e.g., Senior Pastor, Associate Pastor"
            />
            {fieldErrors.designation && (
              <div style={{ color: "#DC2626", fontSize: 12, marginTop: 4 }}>
                {fieldErrors.designation}
              </div>
            )}
          </div>

          {form.isMember === false && (
            <>
              {/* Non-Member Details: unchanged from your file */}
              <div
                className="form-section-title"
                style={{ gridColumn: "1 / -1", marginBottom: 0 }}
              >
                Non-Member Details
              </div>
              <div className="form-group" style={{}}>
                <label>First Name *</label>
                <input
                  value={form.firstName}
                  onChange={(e) =>
                    handleInputChange("firstName", e.target.value)
                  }
                  placeholder="Enter first name"
                />
                {fieldErrors.firstName && (
                  <div style={{ color: "#DC2626", fontSize: 12, marginTop: 4 }}>
                    {fieldErrors.firstName}
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Last Name *</label>
                <input
                  value={form.lastName}
                  onChange={(e) =>
                    handleInputChange("lastName", e.target.value)
                  }
                  placeholder="Enter last name"
                />
                {fieldErrors.lastName && (
                  <div style={{ color: "#DC2626", fontSize: 12, marginTop: 4 }}>
                    {fieldErrors.lastName}
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Gender *</label>
                <select
                  value={form.gender}
                  onChange={(e) => set("gender", e.target.value)}
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
                {fieldErrors.gender && (
                  <div style={{ color: "#DC2626", fontSize: 12, marginTop: 4 }}>
                    {fieldErrors.gender}
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Birthday Date</label>
                <DatePicker
                  value={form.birthdayDate}
                  onChange={(value) => set("birthdayDate", value)}
                />
                {form.birthdayDate && (
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                    Age: {form.age} years
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Wedding Date</label>
                <DatePicker
                  value={form.weddingDate}
                  onChange={(value) => set("weddingDate", value)}
                />
                {form.weddingDate && (
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                    Married: {form.marriedYears} years
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Date of Baptism</label>
                <DatePicker
                  value={form.baptismDate}
                  onChange={(value) => set("baptismDate", value)}
                />
                {form.baptismDate && (
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                    Baptized: {form.baptizedYears} years
                  </div>
                )}
              </div>
              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label>Address</label>
                <input
                  value={form.address}
                  onChange={(e) => handleInputChange("address", e.target.value)}
                  placeholder="Enter address"
                />
              </div>
              <div className="form-group" style={{ gridColumn: "1 / -1" }}>
                <label>Contact No. *</label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={10}
                  value={form.contactNo}
                  onChange={(e) => {
                    const value = e.target.value.replace(/[^0-9]/g, "");
                    handleInputChange("contactNo", value);
                  }}
                  placeholder="Enter 10 digit contact number"
                />
                {form.contactNo && form.contactNo.length !== 10 && (
                  <div style={{ color: "#DC2626", fontSize: 12, marginTop: 4 }}>
                    Contact number must be exactly 10 digits
                  </div>
                )}
                {fieldErrors.contactNo && (
                  <div style={{ color: "#DC2626", fontSize: 12, marginTop: 4 }}>
                    {fieldErrors.contactNo}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </ManagementFormModal>

      <MinisterViewDetails
        minister={selectedMinister}
        open={showViewModal}
        onClose={() => setShowViewModal(false)}
        onEdit={openEdit}
      />
    </div>
  );
}

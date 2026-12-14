"use client";
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import api from "../../lib/api";
import ExcelJS from "exceljs";
import { Buffer } from "buffer";
import jsPDF from "jspdf";
import { capitalizeWords } from "../../lib/textFormat";
import BibleApiFetcher from "./BibleApiFetcher";
import DatePicker from "../DatePicker";
import NameInputWithPrefix from "../ui/NameInputWithPrefix";
import dataStyles from "../../styles/dataTable.module.css";
import adminStyles from "../../styles/adminTable.module.css";
import LoadingOverlay from "../ui/LoadingOverlay";
import Cookies from "js-cookie";
import "bootstrap-icons/font/bootstrap-icons.css";
import { useActionModal } from "../../context/ActionModalContext";
import { useToast } from "../../context/ToastContext";
import ServiceLeaderEntries from "./ServiceLeaderEntries";
import { getMyChurch } from "../../lib/churchCache";

// ─── Constants ────────────────────────────────────────────────────────────────
const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/jpg"];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB for non-image files
const IMAGE_ONLY_ENDPOINTS = ["marriage", "funeral", "baptism"];
const PREFIXES = ["Mr", "Mrs", "Ms"];
const ATTENDANCE_FIELDS = [
  "totalMale",
  "totalFemale",
  "totalChildren",
  "total",
];
const RADIO_CLASS =
  "fasting-role-radio focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0";
const OFFERING_TYPES = [
  "Tithe Offering",
  "Missionary Offering",
  "Building Fund Offering",
  "Old Age Home offering",
  "Village Ministry Offering",
  "Thanksgiving Offering",
  "1st Service Offering",
  "IInd Service Offering",
  "Promise Service Offering",
  "Family Prayer Offering",
  "Special Meetings Offering",
  "Special Missionary Offering",
  "Box Offering",
];
const CHURCH_PLACE_FIELD = {
  marriage: "marriagePlace",
  baptism: "churchPlace",
  "baby-dedication": "churchPlace",
  funeral: "churchPlace",
};
const MONTH_NAMES = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];
const MONTH_ABBR = MONTH_NAMES.map((m) => m.slice(0, 3));

const PERSON_NAME_FIELDS = [
  "name",
  "babyName",
  "fatherName",
  "motherName",
  "groomName",
  "groomFatherName",
  "groomWitnessName",
  "brideName",
  "brideFatherName",
  "brideWitnessName",
  "witness",
  "believerName",
  "patientName",
  "memberName",
  "prayerLead",
  "whoWent",
  "givenBy",
  "whoConducuted",
  "headName",
  "familyHead",
  "childName",
  "spouseName",
  "firstName",
  "lastName",
];
const NAME_FIELDS = new Set(PERSON_NAME_FIELDS);
const LETTER_ONLY_FIELDS = new Set([...PERSON_NAME_FIELDS, "PrayerLeadby"]);
const PLACE_FIELDS = new Set([
  "village",
  "area",
  "whichArea",
  "churchPlace",
  "marriagePlace",
  "event",
]);
const NUMBER_ONLY_FIELDS = new Set([
  "phone",
  "groomPhone",
  "bridePhone",
  "pincode",
  "amount",
  "yearsOfMinistry",
  "aadharNumber",
]);
const SERVICE_MEMBER_FIELDS = [
  "message",
  "offeringSong",
  "offeringSongs",
  "givenBy",
  "whoConducuted",
];
const HIDDEN_BREAKDOWN_COLS = [
  "totalMale",
  "totalFemale",
  "totalChildren",
  "ministerMale",
  "ministerFemale",
  "ministerChildren",
];
const LEADBY_MULTI_FIELDS = [
  "leadBy",
  "PrayerLeadby",
  "bibleReading",
  "songAndWorship",
  "message",
  "offeringSong",
  "offeringSongs",
];

// ─── Shared styles ────────────────────────────────────────────────────────────
const filterBox = {
  padding: "10px 16px",
  background: "#F1F5F9",
  border: "1px solid #E2E8F0",
  borderRadius: 8,
  fontSize: 14,
  color: "#1E293B",
  width: "100%",
  outline: "none",
};
const S = {
  err: { color: "#B45309", fontSize: "12px", margin: "4px 0 0 0" },
  warnBox: {
    background: "#FFFBEB",
    border: "1px solid #FCD34D",
    color: "#92400E",
    padding: "10px 14px",
    borderRadius: 8,
    fontSize: 13,
    marginBottom: 12,
  },
  card: {
    border: "1px solid #e2e8f0",
    borderRadius: 8,
    padding: "14px",
    backgroundColor: "#f8fafc",
  },
  input8: {
    width: "100%",
    padding: 8,
    border: "1px solid #eef2f5",
    borderRadius: 4,
  },
  listBtn: { minWidth: "40px", padding: "6px 15px" },
  roleBtn: { minWidth: "15px", padding: "4px 8px" },
  smallLabel: {
    fontSize: "12px",
    fontWeight: 600,
    color: "#64748b",
    marginBottom: "4px",
    display: "block",
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: 700,
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
  },
  filterInput: { ...filterBox, padding: "10px 12px 10px 40px" },
  filterSelect: { ...filterBox, height: 40 },
  filterIcon: {
    position: "absolute",
    left: 14,
    color: "#64748B",
    fontSize: 15,
  },
  chip: {
    background: "#F1F5F9",
    border: "1px solid #E2E8F0",
    color: "#334155",
    padding: "4px 10px",
    borderRadius: 6,
    fontSize: 12,
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
  },
  viewLabel: {
    fontWeight: "500",
    color: "#6b7280",
    fontSize: "13px",
    width: "160px",
    flexShrink: 0,
  },
  viewValue: {
    margin: 0,
    marginLeft: "10px",
    color: "#000000",
    fontSize: "13px",
    fontWeight: "400",
    textAlign: "left",
  },
  dropdownBase: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  parentCard: {
    border: "1px solid #e5e7eb",
    borderRadius: "6px",
    padding: "14px",
    width: "100%",
    backgroundColor: "#f8fafc",
    boxSizing: "border-box",
  },
  fontInter: { fontFamily: "'Inter', sans-serif" },
  modalHeaderBtn: {
    background: "none",
    border: "none",
    color: "white",
    fontSize: 24,
    cursor: "pointer",
    padding: 0,
    lineHeight: 1,
  },
};

// ─── Pure helpers ─────────────────────────────────────────────────────────────
function getPageNumbers(totalPages, currentPage) {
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
}

const toTitleCase = (v) =>
  v.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
const isNameField = (n) => NAME_FIELDS.has(n);
const strip = (re) => (v) => (v == null ? "" : String(v).replace(re, ""));
const restrictSpecialChars = strip(/[^a-zA-Z0-9\s.,'-]/g);
const restrictPlaceChars = strip(/[^\p{L}\p{M}\p{N}\s.,'-]/gu);
const restrictToLettersOnly = strip(/[^\p{L}\p{M}\s.'-]/gu);
const restrictToNumbersOnly = strip(/[^0-9]/g);
const humanizeKey = (k) =>
  String(k)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());

// Characters each rule allows; used to find out WHAT the user typed that was removed
const ALLOWED_CHARS = {
  letters: /[\p{L}\p{M}\s.'-]/gu,
  numbers: /[0-9]/g,
  place: /[\p{L}\p{M}\p{N}\s.,'-]/gu,
  alnum: /[a-zA-Z0-9\s.,'-]/g,
};

// e.g. "Baby Name cannot contain numbers"
const charWarning = (label, kind, original) => {
  const removed = String(original).replace(ALLOWED_CHARS[kind], "");
  const parts = [];
  if (kind === "numbers") parts.push("letters or symbols");
  else {
    if (/\d/.test(removed)) parts.push("numbers");
    if (/\D/.test(removed)) parts.push("special characters");
  }
  return `${label} cannot contain ${parts.join(" or ") || "those characters"}`;
};

// Turns a backend error { field, code, max, detail } into a readable message
const ruleMessage = (label, e) => {
  switch (e.code) {
    case "required":
      return `${label} is required`;
    case "too_long":
      return `${label} must be at most ${e.max} characters`;
    case "letters_only":
      return `${label} cannot contain ${e.detail}`;
    case "phone":
      return `${label} must be exactly 10 digits`;
    case "aadhar":
      return `${label} must be exactly 12 digits`;
    case "not_number":
      return `${label} must be a number`;
    case "negative":
      return `${label} cannot be negative`;
    case "too_big":
      return `${label} must be at most ${e.max}`;
    case "bad_date":
      return `${label} is not a valid date`;
    default:
      return e.message || `${label} is invalid`;
  }
};
const withPrefix = (prefix, name) => (prefix ? `${prefix} ${name}` : name);
const joinTrim = (list) =>
  list
    .map((s) => String(s || "").trim())
    .filter(Boolean)
    .join(", ");
const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const toInt = (v) => {
  if (v === "" || v === null || v === undefined) return 0;
  const n = Number.parseInt(String(v), 10);
  return Number.isFinite(n) ? n : 0;
};
const isEmpty = (v) => v === "" || v === null || v === undefined;
const memberMinLen = (q) =>
  /^[a-z]{0,3}\d+$/i.test(q) || /^f/i.test(q) ? 1 : 2;

const to12h = (hour, minute) =>
  `${String(hour % 12 || 12).padStart(2, "0")}:${minute} ${hour >= 12 ? "PM" : "AM"}`;

function formatTableDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatViewValue(value) {
  if (isEmpty(value)) return "—";
  return typeof value === "string" ? capitalizeWords(value) : value;
}

function formatTableTime(value) {
  if (!value) return "—";
  if (typeof value === "string") {
    const iso = value.match(/T(\d{2}):(\d{2})(:\d{2})?/);
    if (iso) return to12h(parseInt(iso[1], 10), iso[2]);
    if (/^\d{2}:\d{2}(:\d{2})?$/.test(value)) {
      const [h, m] = value.split(":");
      return to12h(parseInt(h, 10), m);
    }
  }
  const d = new Date(value);
  if (!Number.isNaN(d.getTime()))
    return to12h(d.getHours(), String(d.getMinutes()).padStart(2, "0"));
  return String(value);
}

// Parses JSON arrays / comma strings into a raw array (non-strings pass through)
const parseList = (value) => {
  if (typeof value !== "string") return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : value.split(",");
  } catch {
    return value.split(",");
  }
};

const emptyRole = () => ({
  name: "",
  isMember: null,
  memberId: null,
  prefix: "",
});

const normalizeRoleList = (value) => {
  if (!value) return [emptyRole()];
  const parsed = parseList(value);
  const entries =
    parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? [parsed]
      : parsed;
  if (!Array.isArray(entries)) return [emptyRole()];

  const result = entries.map((item) =>
    typeof item === "string"
      ? { ...emptyRole(), name: item.trim() }
      : {
          name: item?.name || "",
          isMember:
            item?.isMember === true
              ? true
              : item?.isMember === false
                ? false
                : null,
          memberId: item?.memberId || null,
          prefix: item?.prefix || "",
        },
  );
  return result.length ? result : [emptyRole()];
};

// song, worship, songAndWorship
const normalizeNameList = (value) => {
  if (!value) return [""];
  const entries = parseList(value);
  if (!Array.isArray(entries)) return [""];
  const names = entries
    .map((i) =>
      typeof i === "string" ? i.trim() : String(i?.name ?? "").trim(),
    )
    .filter(Boolean);
  return names.length ? names : [""];
};

const normalizePointsList = (value) => {
  if (isEmpty(value)) return [""];
  const entries = parseList(value);
  if (!Array.isArray(entries)) return [""];
  return entries.map((i) =>
    typeof i === "string" ? i : String(i?.name ?? ""),
  );
};

// assignee, action
const normalizeCommaList = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    const parts = value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return parts.length ? parts : [""];
  }
  return [""];
};

// Form keys for single-person fields: [isMember key, prefix key, memberId key]
const SINGLE_META = {
  name: ["isMember", "namePrefix", "nameMemberId"], // baptism / funeral
  groomName: ["groomIsMember", "groomPrefix", "groomMemberId"],
  brideName: ["brideIsMember", "bridePrefix", "brideMemberId"],
  fatherName: ["fatherIsMember", "fatherNamePrefix", "fatherNameMemberId"],
  motherName: ["motherIsMember", "motherNamePrefix", "motherNameMemberId"],
};
const singleKeys = (n) =>
  SINGLE_META[n] || [`${n}IsMember`, `${n}Prefix`, `${n}MemberId`];

const EXTRA_PERSON_FIELDS = {
  "baby-dedication": ["babyName"],
  baptism: ["fatherName", "witness"],
  "care-cell": ["believerName"],
};

const cleanPerson = (p) => {
  const isMember = p?.isMember === true;
  return {
    isMember,
    prefix: p?.prefix || "",
    name: String(p?.name || "").trim(),
    memberId: isMember ? p?.memberId || null : null,
  };
};

const formatPersons = (value) =>
  normalizeRoleList(value)
    .filter((p) => p.name)
    .map((p) => withPrefix(p.prefix, p.name))
    .join(", ");

const extractNamePrefix = (name) => {
  const match = /^((Mr|Mrs|Ms))\.?\s+(.+)$/i.exec(String(name || ""));
  return {
    prefix: match ? match[1] : "",
    name: match ? match[3] : String(name || ""),
  };
};

const resolveFileUrl = (fileUrl) => {
  if (typeof fileUrl !== "string" || !fileUrl.trim()) return "";
  const url = fileUrl.trim();
  if (/^(?:data:|blob:|https?:|\/\/)/i.test(url)) return url;
  const browserOrigin =
    typeof window === "undefined" ? "http://localhost" : window.location.origin;
  const apiOrigin = new URL(
    api.defaults.baseURL || browserOrigin,
    browserOrigin,
  ).origin;
  return new URL(url, `${apiOrigin}/`).toString();
};

// Fetch as data URL (S3 URLs go through the backend proxy to avoid CORS)
const fetchAsDataUrl = async (url) => {
  if (!url) return "";
  if (String(url).startsWith("data:")) return url;
  if (String(url).includes("s3") || String(url).includes("amazonaws")) {
    const proxyResp = await api.get("/upload/image-base64", {
      params: { url },
    });
    return proxyResp.data.base64;
  }
  const response = await fetch(resolveFileUrl(url));
  if (!response.ok) throw new Error(`Failed to fetch: ${response.status}`);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
};

const addDataImage = (doc, dataUrl, x, y, w, h) =>
  doc.addImage(
    dataUrl,
    String(dataUrl).startsWith("data:image/png") ? "PNG" : "JPEG",
    x,
    y,
    w,
    h,
  );

const monthKeyForRecord = (rec) => {
  if (rec?.month) return rec.month;
  if (rec?.date) {
    const d = new Date(rec.date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }
  return "";
};

const sortRecordsNewestFirst = (arr) => {
  const toTime = (r) => {
    const d = r?.date ?? r?.createdAt ?? r?.updatedAt;
    const t = d ? new Date(d).getTime() : 0;
    return Number.isFinite(t) ? t : 0;
  };
  return (Array.isArray(arr) ? [...arr] : []).sort(
    (a, b) => toTime(b) - toTime(a),
  );
};

// ─── Member suggestion hook ───────────────────────────────────────────────────
function useMemberSuggest() {
  const [list, setList] = useState([]);
  const [show, setShow] = useState(false);
  const timerRef = useRef(null);
  const requestIdRef = useRef(0);

  const clear = useCallback(() => {
    clearTimeout(timerRef.current);
    requestIdRef.current += 1;
    setList([]);
    setShow(false);
  }, []);

  const search = useCallback(
    (query = "") => {
      const q = String(query || "").trim();
      if (q.length < memberMinLen(q)) return clear();

      clearTimeout(timerRef.current);
      const requestId = ++requestIdRef.current;

      timerRef.current = setTimeout(async () => {
        try {
          const response = await api.get("/members/search", {
            params: { q, take: 15 },
          });
          if (requestId !== requestIdRef.current) return; // stale result
          const results = Array.isArray(response.data) ? response.data : [];
          setList(results);
          setShow(results.length > 0);
        } catch (error) {
          if (requestId !== requestIdRef.current) return;
          console.error(
            "Member autocomplete API error:",
            error.response?.data || error.message,
          );
          setList([]);
          setShow(false);
        }
      }, 300);
    },
    [clear],
  );

  useEffect(
    () => () => {
      clearTimeout(timerRef.current);
      requestIdRef.current += 1;
    },
    [],
  );

  return {
    list,
    show,
    setShow,
    search,
    clear,
    visible: show && list.length > 0,
  };
}

// ─── Small presentational components ──────────────────────────────────────────
const ErrorText = ({ msg }) => (msg ? <p style={S.err}>⚠ {msg}</p> : null);
const Icon = ({ name, alt, style }) => (
  <img src={`/images/${name}.png`} alt={alt} style={style} />
);

const PrefixSelect = ({ value, onChange, style, emptyLabel = "Select" }) => (
  <select
    value={value || ""}
    onChange={(e) => onChange(e.target.value)}
    style={style}
  >
    <option value="">{emptyLabel}</option>
    {PREFIXES.map((p) => (
      <option key={p} value={p}>
        {p}
      </option>
    ))}
  </select>
);

const MemberRadios = ({
  name,
  isMember,
  onChange,
  gap = 40,
  labelGap = 5,
  className,
  style,
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap,
      whiteSpace: "nowrap",
      flexShrink: 0,
      ...style,
    }}
  >
    {[
      ["Member", true],
      ["Not Member", false],
    ].map(([label, val]) => (
      <label
        key={label}
        style={{ display: "flex", alignItems: "center", gap: labelGap }}
      >
        <input
          type="radio"
          className={className}
          name={name}
          checked={isMember === val}
          onChange={() => onChange(val)}
        />
        {label}
      </label>
    ))}
  </div>
);

// Dropdown used by role / baptism / funeral / marriage name inputs
const SuggestionList = ({ items, onPick, capitalize }) => (
  <div
    style={{
      ...S.dropdownBase,
      background: "#fff",
      border: "1px solid #ddd",
      borderRadius: 4,
      maxHeight: 180,
      overflowY: "auto",
    }}
  >
    {items.map((m) => (
      <div
        key={m.id}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onPick(m)}
        style={{
          padding: "12px 16px",
          cursor: "pointer",
          borderBottom: "1px solid #e5e7eb",
        }}
      >
        <div
          style={{
            fontWeight: 700,
            textTransform: capitalize ? "capitalize" : undefined,
          }}
        >
          {m.name}
        </div>
        <div
          style={{
            fontSize: 13,
            color: "#64748b",
            marginTop: capitalize ? 3 : 0,
          }}
        >
          {m.memberId}
        </div>
      </div>
    ))}
  </div>
);

// Dropdown used by offerings and father/mother/service member names
const AutocompleteDropdown = ({ suggestions, onSelect }) => (
  <div
    style={{
      ...S.dropdownBase,
      background: "white",
      border: "1px solid #e2e8f0",
      borderRadius: 8,
      marginTop: 6,
      maxHeight: 240,
      overflow: "auto",
      boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
    }}
  >
    {suggestions.map((m) => (
      <div
        key={m.id}
        onMouseDown={(e) => {
          e.preventDefault();
          onSelect(m);
        }}
        style={{
          padding: "12px 14px",
          cursor: "pointer",
          borderBottom: "1px solid #f1f5f9",
          backgroundColor: "#f8fafc",
        }}
        onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#f8fafc")}
        onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "white")}
      >
        <div style={{ fontWeight: 600, color: "#1e293b" }}>{m.name}</div>
        <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
          {m.memberId}
        </div>
      </div>
    ))}
  </div>
);

// Card: [Member | Not Member] + [prefix select][name input + dropdown] (+ footer)
function MemberNameCard({
  radioProps,
  prefixValue,
  onPrefixChange,
  prefixWidth = 100,
  nameValue,
  onNameChange,
  onNameFocus,
  placeholder,
  inputStyle = S.input8,
  cardStyle,
  wrapStyle = { flex: 1, position: "relative", minWidth: 0 },
  dropdown,
  footer,
}) {
  return (
    <div style={cardStyle}>
      <MemberRadios {...radioProps} />
      <div style={{ display: "flex", gap: 8 }}>
        <PrefixSelect
          value={prefixValue}
          onChange={onPrefixChange}
          style={{ ...S.input8, width: prefixWidth, flexShrink: 0 }}
        />
        <div style={wrapStyle}>
          <input
            type="text"
            value={nameValue || ""}
            placeholder={placeholder}
            onChange={(e) => onNameChange(e.target.value)}
            onFocus={onNameFocus}
            style={inputStyle}
          />
          {dropdown}
        </div>
      </div>
      {footer}
    </div>
  );
}

// + / − button pair used by list editors
const AddRemoveButtons = ({
  onAdd,
  onRemove,
  showRemove,
  addTitle,
  removeTitle,
  removeLabel = "−",
  style,
}) => (
  <>
    <button
      type="button"
      className="btn btn-outline btn-sm"
      title={addTitle}
      style={style}
      onClick={onAdd}
    >
      +
    </button>
    {showRemove && (
      <button
        type="button"
        className="btn btn-outline btn-sm"
        title={removeTitle}
        style={style}
        onClick={onRemove}
      >
        {removeLabel}
      </button>
    )}
  </>
);

// Repeating list of { name, isMember, memberId, prefix }
function RoleListField({
  field,
  items,
  onChange,
  suggest,
  active,
  setActive,
  fasting,
  onWarn,
}) {
  const update = (idx, patch) =>
    onChange(items.map((it, i) => (i === idx ? { ...it, ...patch } : it)));

  return (
    <div style={{ display: "grid", gap: 12 }}>
      {items.map((v, idx) => {
        const key = `${field.name}_${idx}`;
        const search = (q) => {
          setActive(key);
          suggest.search(q);
        };
        return (
          <MemberNameCard
            key={idx}
            cardStyle={S.card}
            radioProps={{
              name: `${field.name}_member_${idx}`,
              isMember: v.isMember,
              className: RADIO_CLASS,
              labelGap: fasting ? 5 : 4,
              style: { paddingBottom: 10 },
              onChange: (isMember) => {
                update(
                  idx,
                  isMember
                    ? { isMember: true }
                    : { isMember: false, memberId: null },
                );
                if (!isMember) suggest.setShow(false);
              },
            }}
            prefixValue={v.prefix}
            onPrefixChange={(prefix) => update(idx, { prefix })}
            nameValue={v.name}
            placeholder={`Enter ${field.label.toLowerCase()} name`}
            onNameChange={(val) => {
              let next = restrictToLettersOnly(val);
              let warning =
                next !== val ? charWarning(field.label, "letters", val) : "";
              const max = field.maxLength;
              if (max && next.length > max) {
                next = next.slice(0, max);
                warning = `${field.label} can have at most ${max} characters`;
              }
              onWarn?.(field.name, warning);
              update(idx, { name: next, memberId: null });
              if (v.isMember && next.trim()) search(next);
              else suggest.setShow(false);
            }}
            onNameFocus={() => {
              if (v.isMember && v.name) search(v.name);
            }}
            dropdown={
              suggest.show &&
              active === key &&
              v.isMember &&
              suggest.list.length > 0 && (
                <SuggestionList
                  items={suggest.list}
                  capitalize={!fasting}
                  onPick={(m) => {
                    update(idx, {
                      name: m.name,
                      isMember: true,
                      memberId: m.id,
                    });
                    suggest.setShow(false);
                    setActive(null);
                  }}
                />
              )
            }
            footer={
              <div
                style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}
              >
                <AddRemoveButtons
                  style={{ ...S.roleBtn, marginTop: 10 }}
                  addTitle="Add"
                  removeTitle="Remove"
                  showRemove={items.length > 1}
                  onAdd={() => onChange([...items, emptyRole()])}
                  onRemove={() => {
                    onChange(items.filter((_, i) => i !== idx));
                    suggest.setShow(false);
                    setActive(null);
                  }}
                />
              </div>
            }
          />
        );
      })}
    </div>
  );
}

// Repeating list of plain strings with + / − buttons
function MultiInput({
  values,
  onChange,
  placeholder,
  textarea,
  rows = 3,
  transform,
  addTitle,
  removeTitle,
  removeLabel = "−",
  onAdd,
  onRemove,
  maxLength,
  onWarn,
  label,
}) {
  const Tag = textarea ? "textarea" : "input";
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {values.map((v, idx) => (
        <div
          key={idx}
          style={{ display: "flex", gap: 8, alignItems: "center" }}
        >
          <Tag
            {...(textarea ? { rows } : { type: "text" })}
            value={v || ""}
            placeholder={placeholder}
            style={{ flex: 1 }}
            onChange={(e) => {
              let val = transform ? transform(e.target.value) : e.target.value;
              if (maxLength && val.length > maxLength) {
                val = val.slice(0, maxLength);
                onWarn?.(
                  `${label || "This field"} can have at most ${maxLength} characters`,
                );
              } else onWarn?.("");
              const next = values.slice();
              next[idx] = val;
              onChange(next);
            }}
          />
          <AddRemoveButtons
            style={S.listBtn}
            addTitle={addTitle}
            removeTitle={removeTitle}
            removeLabel={removeLabel}
            showRemove={values.length > 1}
            onAdd={() => (onAdd ? onAdd() : onChange([...values, ""]))}
            onRemove={() =>
              onRemove
                ? onRemove(idx)
                : onChange(values.filter((_, i) => i !== idx))
            }
          />
        </div>
      ))}
    </div>
  );
}

const FilterField = ({ label, icon, span = 1, children }) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      gap: 6,
      gridColumn: `span ${span}`,
    }}
  >
    <label style={S.filterLabel}>{label}</label>
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        width: "100%",
      }}
    >
      {icon}
      {children}
    </div>
  </div>
);

// ─── Main component ───────────────────────────────────────────────────────────
export default function ServicePage({
  title,
  endpoint,
  fields,
  tableColumns = null,
  embedded = false,
  hidePageHeader = false,
  externalAddTrigger = 0,
}) {
  const { confirmDelete, showSuccess } = useActionModal();
  const { showToast } = useToast();
  const [user, setUser] = useState(null);
  const [records, setRecords] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  // Member autocomplete (one hook instance per input group)
  const member = useMemberSuggest(); // offerings / baptism / funeral
  const groom = useMemberSuggest();
  const bride = useMemberSuggest();
  const father = useMemberSuggest();
  const mother = useMemberSuggest();
  const roleSuggest = useMemberSuggest(); // leadBy / PrayerLeadby / fasting roles
  const messageSuggest = useMemberSuggest();
  const offeringSongSuggest = useMemberSuggest();
  const givenBySuggest = useMemberSuggest();
  const whoConductedSuggest = useMemberSuggest();
  const [activeRole, setActiveRole] = useState(null);

  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [baptismRange, setBaptismRange] = useState("");
  const [baptismMonth, setBaptismMonth] = useState("");
  const [showBibleFetcher, setShowBibleFetcher] = useState(false);
  const [bibleFieldTarget, setBibleFieldTarget] = useState("");
  const [uploadingFields, setUploadingFields] = useState({});
  const [fileErrors, setFileErrors] = useState({});
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [activeFilters, setActiveFilters] = useState(null);
  const [tempFilters, setTempFilters] = useState({});
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);
  const [churchName, setChurchName] = useState("");
  const [fieldWarnings, setFieldWarnings] = useState({});
  const [saveWarning, setSaveWarning] = useState("");

  const tableStyles = user?.role === "ADMIN" ? adminStyles : dataStyles;

  const realFields = fields.filter((f) => f.type !== "section");
  const fieldNames = realFields.map((f) => f.name);
  const hasField = (name) => fieldNames.includes(name);
  const fieldMap = Object.fromEntries(realFields.map((f) => [f.name, f]));

  const personFields = realFields.filter(
    (f) =>
      endpoint !== "offerings" && // offerings uses memberName (String), not Json
      (f.memberOrNot === true ||
        (EXTRA_PERSON_FIELDS[endpoint] || []).includes(f.name)),
  );
  const personFieldNames = personFields.map((f) => f.name);

  const isServiceMember = (f) =>
    SERVICE_MEMBER_FIELDS.includes(f.name) &&
    !(f.multi === true && f.memberOrNot === true);

  // ── Initial effects ─────────────────────────────────────────────────────────
  useEffect(() => {
    try {
      const raw = Cookies.get("user");
      setUser(raw ? JSON.parse(raw) : {});
    } catch {
      setUser({});
    }
  }, []);

  useEffect(() => {
    getMyChurch()
      .then((c) => setChurchName(c?.name || ""))
      .catch((err) => console.error("Church name fetch failed:", err.message));
  }, []);

  useEffect(() => {
    fetchRecords();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setCurrentPage(1);
  }, [
    endpoint,
    selectedMonth,
    baptismRange,
    baptismMonth,
    searchQuery,
    rowsPerPage,
  ]);

  useEffect(() => {
    const handleSearch = (e) => {
      if (typeof e?.detail?.value === "string") setSearchQuery(e.detail.value);
    };
    const handleToggle = (e) => {
      if (typeof e?.detail?.open === "boolean") setShowFilters(e.detail.open);
    };
    const handleHeaderFilterClick = () => setShowFilterModal((p) => !p);
    window.addEventListener("serviceSearchQueryChange", handleSearch);
    window.addEventListener("serviceToggleFilters", handleToggle);
    window.addEventListener(
      "triggerHeaderFilterClick",
      handleHeaderFilterClick,
    );
    return () => {
      window.removeEventListener("serviceSearchQueryChange", handleSearch);
      window.removeEventListener("serviceToggleFilters", handleToggle);
      window.removeEventListener(
        "triggerHeaderFilterClick",
        handleHeaderFilterClick,
      );
    };
  }, []);

  useEffect(() => {
    if (showFilterModal) setTempFilters(activeFilters || {});
  }, [showFilterModal, activeFilters]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("servicePageHeaderSync", {
        detail: { searchQuery, showFilters },
      }),
    );
    window.dispatchEvent(
      new CustomEvent("pageHeaderSearchSync", { detail: { searchQuery } }),
    );
  }, [searchQuery, showFilters]);

  // ── Totals ──────────────────────────────────────────────────────────────────
  const computeSum = (draft, totalKey, parts) => {
    if (!hasField(totalKey) || !parts.some(hasField)) return draft;
    return {
      ...draft,
      [totalKey]: parts.reduce(
        (sum, p) => sum + (hasField(p) ? toInt(draft[p]) : 0),
        0,
      ),
    };
  };
  const TOTAL_PARTS = ["totalMale", "totalFemale", "totalChildren"];
  const MINISTER_PARTS = ["ministerMale", "ministerFemale", "ministerChildren"];
  const computeTotal = (d) => computeSum(d, "total", TOTAL_PARTS);
  const computeMinistersTotal = (d) =>
    computeSum(d, "ministerTotal", MINISTER_PARTS);

  // ── Form helpers ────────────────────────────────────────────────────────────
  const isAttendanceField = (n) => ATTENDANCE_FIELDS.includes(n);
  const attendanceFields = fields.filter((f) => isAttendanceField(f.name));

  const emptyForm = () => {
    const f = {};
    realFields.forEach((field) => {
      f[field.name] =
        field.type === "number" ? (field.default ?? 0) : (field.default ?? "");
    });
    [
      "isMember",
      "fatherIsMember",
      "motherIsMember",
      "groomIsMember",
      "brideIsMember",
    ].forEach((k) => (f[k] = null));
    SERVICE_MEMBER_FIELDS.forEach((name) => {
      if (hasField(name)) {
        f[`${name}IsMember`] = null;
        f[`${name}MemberId`] = "";
      }
    });
    return f;
  };

  const clearWarn = (name) =>
    setFieldWarnings((p) => {
      if (!p[name]) return p;
      const n = { ...p };
      delete n[name];
      return n;
    });

  const warn = (name, text) => {
    if (!text) return clearWarn(name);
    setFieldWarnings((p) => ({ ...p, [name]: text }));
    setTimeout(
      () =>
        setFieldWarnings((p) => {
          if (p[name] !== text) return p;
          const n = { ...p };
          delete n[name];
          return n;
        }),
      5000,
    );
  };

  // Cleans a typed value and returns a warning if something had to be cut
  const sanitizeValue = (name, value) => {
    if (typeof value !== "string" && typeof value !== "number")
      return { value, warning: "" };

    const f = fieldMap[name];
    const label = f?.label || humanizeKey(name);
    let v = value;
    let warning = "";

    const kind = NUMBER_ONLY_FIELDS.has(name)
      ? "numbers"
      : LETTER_ONLY_FIELDS.has(name)
        ? "letters"
        : PLACE_FIELDS.has(name)
          ? "place"
          : isNameField(name)
            ? "alnum"
            : personFieldNames.includes(name) && f?.multi !== true
              ? "letters"
              : null;

    if (kind) {
      const cleaner = {
        numbers: restrictToNumbersOnly,
        letters: restrictToLettersOnly,
        place: restrictPlaceChars,
        alnum: restrictSpecialChars,
      }[kind];
      const s = String(v);
      const cleaned = cleaner(s);
      if (cleaned !== s) warning = charWarning(label, kind, s);
      v = cleaned;
    }

    if (f && typeof v === "string") {
      if (f.maxLength && f.type !== "number" && v.length > f.maxLength) {
        v = v.slice(0, f.maxLength);
        warning = `${label} can have at most ${f.maxLength} characters`;
      }
      if (f.maxWords) {
        const words = v.trim().split(/\s+/).filter(Boolean);
        if (words.length > f.maxWords) {
          v = words.slice(0, f.maxWords).join(" ");
          warning = `${label} can have at most ${f.maxWords} words`;
        }
      }
    }
    if (f && f.type === "number" && v !== "" && v !== null) {
      const n = Number(v);
      if (Number.isFinite(n)) {
        if (f.max !== undefined && n > f.max) {
          v = String(f.max);
          warning = `${label} can be at most ${f.max}`;
        } else if (n < (f.min ?? 0)) {
          v = String(f.min ?? 0);
          warning = `${label} must be at least ${f.min ?? 0}`;
        }
      }
    }
    return { value: v, warning };
  };

  const clearError = (name) => {
    if (formErrors[name]) setFormErrors({ ...formErrors, [name]: "" });
  };

  const set = (name, value) => {
    const { value: clean, warning } = sanitizeValue(name, value);
    if (warning) warn(name, warning);
    else if (!Array.isArray(value) && fieldWarnings[name]) clearWarn(name);
    setForm((p) => {
      const next = { ...p, [name]: clean };
      if (TOTAL_PARTS.includes(name)) return computeTotal(next);
      if (MINISTER_PARTS.includes(name)) return computeMinistersTotal(next);
      return next;
    });
  };

  // ── Filtering ───────────────────────────────────────────────────────────────
  const displayedRecords = (() => {
    if (endpoint === "offerings" && selectedMonth)
      return records.filter((r) => monthKeyForRecord(r) === selectedMonth);
    if (endpoint === "baptism" && baptismRange === "month" && baptismMonth)
      return records.filter((r) => monthKeyForRecord(r) === baptismMonth);
    return records;
  })();

  const matchesFilters = (rec) => {
    for (const [key, fv] of Object.entries(activeFilters)) {
      if (isEmpty(fv)) continue;

      if (key === "startDate" || key === "endDate") {
        const rd =
          rec.date ||
          rec.dayOfEntry ||
          rec.dateOfMaintained ||
          rec.dateOfDeath ||
          rec.dob ||
          rec.createdAt;
        if (!rd) return false;
        const d = rd.split("T")[0];
        if (key === "startDate" ? d < fv : d > fv) return false;
        continue;
      }

      if (
        endpoint === "offerings" &&
        (key === "minAmount" || key === "maxAmount")
      ) {
        const amt = Number(rec.amount || rec.totalAmount || 0);
        if (key === "minAmount" ? amt < Number(fv) : amt > Number(fv))
          return false;
        continue;
      }

      if (key === "month") {
        const lower = String(fv).toLowerCase();
        let monthNum = null;
        if (MONTH_NAMES.includes(lower))
          monthNum = String(MONTH_NAMES.indexOf(lower) + 1).padStart(2, "0");
        else if (MONTH_ABBR.includes(lower))
          monthNum = String(MONTH_ABBR.indexOf(lower) + 1).padStart(2, "0");
        else if (!isNaN(Number(fv)))
          monthNum = String(Number(fv)).padStart(2, "0");
        if (monthNum) {
          if (!rec[key] || !String(rec[key]).endsWith(`-${monthNum}`))
            return false;
          continue;
        }
      }
      if (personFieldNames.includes(key)) {
        if (
          !formatPersons(rec[key])
            .toLowerCase()
            .includes(String(fv).toLowerCase())
        )
          return false;
        continue;
      }
      const recVal = rec[key];
      if (recVal === undefined || recVal === null) return false;
      if (typeof recVal === "boolean") {
        if (recVal !== (fv === "true" || fv === true)) return false;
        continue;
      }
      if (typeof recVal === "number" || !isNaN(Number(recVal))) {
        if (Number(recVal) !== Number(fv)) return false;
        continue;
      }
      if (!String(recVal).toLowerCase().includes(String(fv).toLowerCase()))
        return false;
    }
    return true;
  };

  const normalizedSearch = String(searchQuery || "")
    .trim()
    .toLowerCase();
  const visibleRecords = (() => {
    let result = displayedRecords;
    if (normalizedSearch) {
      result = result.filter(
        (rec) =>
          Object.entries(rec || {}).some(
            ([k, v]) =>
              k !== "photo" &&
              v !== null &&
              v !== undefined &&
              typeof v !== "object" &&
              String(v).toLowerCase().includes(normalizedSearch),
          ) ||
          personFieldNames.some((n) =>
            formatPersons(rec[n]).toLowerCase().includes(normalizedSearch),
          ),
      );
    }
    if (activeFilters && Object.keys(activeFilters).length > 0)
      result = result.filter(matchesFilters);
    return result;
  })();

  const handleApplyFilters = () => {
    const cleaned = {};
    Object.entries(tempFilters).forEach(([k, v]) => {
      if (!isEmpty(v)) cleaned[k] = v;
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

  const monthOptions = (ep) =>
    endpoint === ep
      ? Array.from(new Set(records.map(monthKeyForRecord).filter(Boolean)))
          .sort()
          .reverse()
      : [];
  const offeringsMonthOptions = monthOptions("offerings");
  const baptismMonthOptions = monthOptions("baptism");
  const offeringsMonthTotal =
    endpoint === "offerings"
      ? visibleRecords.reduce(
          (sum, r) => sum + (Number(r.totalAmount ?? r.amount ?? 0) || 0),
          0,
        )
      : 0;

  // ── Data fetching ───────────────────────────────────────────────────────────
  const fetchRecords = async () => {
    setLoading(true);
    const timeoutId = setTimeout(() => {
      setLoading(false);
      setMsg({ type: "danger", text: "Request timeout. Please try again." });
    }, 15000);
    try {
      const { data } = await api.get(`/services/${endpoint}`);
      setRecords(sortRecordsNewestFirst(data));
    } catch (error) {
      console.error("Records load failed:", error.message);
      setMsg({ type: "danger", text: "Failed to load records" });
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  // ── Open / save / delete ────────────────────────────────────────────────────
  const openNew = () => {
    const newForm = computeTotal(computeMinistersTotal(emptyForm()));
    const placeField = CHURCH_PLACE_FIELD[endpoint];
    if (placeField && hasField(placeField))
      newForm[placeField] = churchName || "";
    if (endpoint === "offerings") newForm.memberPrefix = "";
    setForm(newForm);
    setFileErrors({});
    setFormErrors({});
    setEditing(null);
    setShowForm(true);
  };

  useEffect(() => {
    if (!externalAddTrigger) return;
    openNew();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalAddTrigger]);

  const openEdit = (rec) => {
    const mapped =
      endpoint === "hospital-visiting"
        ? { ...rec, name: rec.patientName, hospital: rec.hospitalName }
        : { ...rec };
    const draft = computeTotal(
      computeMinistersTotal({
        ...mapped,
        date: rec.date ? String(rec.date).slice(0, 10) : "",
      }),
    );
    realFields.forEach((f) => {
      const v = rec[f.name];
      if (f.type === "date") draft[f.name] = v ? String(v).slice(0, 10) : "";
      if (f.type === "time") {
        const m = String(v || "").match(/(?:T|^)(\d{2}):(\d{2})/);
        draft[f.name] = m ? `${m[1]}:${m[2]}` : "";
      }
    });
    if (
      endpoint === "offerings" &&
      rec.offeringType &&
      !OFFERING_TYPES.includes(rec.offeringType)
    ) {
      draft.offeringType = "Other";
      draft.customOfferingType = rec.offeringType;
    }

    // People: split saved objects back into the form's keys
    personFields.forEach((f) => {
      const list = normalizeRoleList(rec[f.name]).filter((p) => p.name);
      if (f.multi === true) {
        draft[f.name] = list.length ? list : [emptyRole()];
        return;
      }
      const [flagKey, prefixKey, idKey] = singleKeys(f.name);
      const p = list[0];
      const legacy = p ? extractNamePrefix(p.name) : { prefix: "", name: "" };
      draft[f.name] = legacy.name;
      draft[flagKey] = p ? p.isMember : null;
      draft[prefixKey] = p?.prefix || legacy.prefix;
      draft[idKey] = p?.memberId || "";
    });

    ["assignee", "action"].forEach((key) => {
      if (has(draft, key)) draft[key] = normalizeCommaList(draft[key]);
    });
    ["song", "worship", "songAndWorship"].forEach((key) => {
      if (personFieldNames.includes(key) || !has(draft, key)) return;
      draft[key] = normalizeNameList(draft[key]);
    });
    if (has(draft, "communionService")) {
      draft.communionService =
        draft.communionService == null ||
        String(draft.communionService).trim() === ""
          ? null
          : String(draft.communionService).trim();
    }

    if (endpoint === "offerings") {
      if (has(draft, "memberNamePrefix") && draft.memberNamePrefix) {
        draft.memberPrefix = draft.memberNamePrefix;
      } else {
        const m = /^((Mr|Mrs|Ms))\s+(.+)$/.exec(String(draft.memberName || ""));
        draft.memberPrefix = m ? m[1] : "";
        if (m) draft.memberName = m[3];
      }
    }

    setForm(draft);
    setFileErrors({});
    setEditing(rec.id);
    setShowForm(true);
  };

  const scrollToField = (name) =>
    setTimeout(() => {
      const el =
        document.querySelector(`[name="${name}"]`) ||
        document.querySelector(`[data-field="${name}"]`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);

  const handleSave = async () => {
    if (!validateForm()) return;
    setSaveWarning("");
    setSaving(true);
    try {
      const payload = { ...form };

      if (endpoint === "offerings") {
        payload.memberNamePrefix = payload.memberPrefix || "";
        delete payload.memberPrefix;
        if (payload.offeringType === "Other" && payload.customOfferingType)
          payload.offeringType = payload.customOfferingType;
        delete payload.customOfferingType;
      }

      // People → { isMember, prefix, name, memberId }
      personFields.forEach((f) => {
        if (f.multi === true) {
          payload[f.name] = normalizeRoleList(payload[f.name])
            .map(cleanPerson)
            .filter((p) => p.name);
          return;
        }
        const [flagKey, prefixKey, idKey] = singleKeys(f.name);
        const p = cleanPerson({
          name: payload[f.name],
          isMember: payload[flagKey],
          prefix: payload[prefixKey],
          memberId: payload[idKey],
        });
        payload[f.name] = p.name ? p : null; // backend turns null into DbNull
      });

      ["assignee", "action"].forEach((key) => {
        if (has(payload, key))
          payload[key] = joinTrim(normalizeCommaList(payload[key]));
      });

      if (has(payload, "communionService")) {
        payload.communionService =
          payload.communionService == null ||
          String(payload.communionService).trim() === ""
            ? null
            : String(payload.communionService).trim();
      }

      realFields
        .filter((f) => f.type === "number")
        .forEach((f) => {
          payload[f.name] = isEmpty(payload[f.name])
            ? 0
            : Number.parseInt(String(payload[f.name]), 10) || 0;
        });

      Object.assign(payload, computeTotal(payload));

      if (editing) await api.put(`/services/${endpoint}/${editing}`, payload);
      else await api.post(`/services/${endpoint}`, payload);

      setShowForm(false);
      fetchRecords();
      showSuccess({ message: "Your changes have been updated successfully." });
      setMsg({ type: "success", text: `${title} saved successfully.` });
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data;

      if (
        status === 400 &&
        Array.isArray(data?.errors) &&
        data.errors.length &&
        typeof data.errors[0] === "object"
      ) {
        const byField = {};
        data.errors.forEach((e) => {
          if (!e.field || byField[e.field]) return;
          const label = fieldMap[e.field]?.label || humanizeKey(e.field);
          byField[e.field] = ruleMessage(label, e);
        });
        setFormErrors(byField);
        setSaveWarning(
          "The server could not accept these values:\n" +
            Object.values(byField)
              .map((m) => `• ${m}`)
              .join("\n"),
        );
        const first = Object.keys(byField)[0];
        if (first) scrollToField(first);
      } else {
        setSaveWarning(
          data?.message ||
            (!err.response
              ? "Cannot reach the server. Please check your internet connection and try again."
              : status === 413
                ? "The data is too large. Please shorten the text or use smaller files."
                : "Could not save. Please check the form and try again."),
        );
      }
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    const ok = await confirmDelete({
      message: "Are you Sure you want to Delete?",
    });
    if (!ok) return;
    try {
      await api.delete(`/services/${endpoint}/${id}`);
      fetchRecords();
    } catch {
      setMsg({ type: "danger", text: "Delete failed" });
    }
  };

  const validateForm = () => {
    const errors = {};
    let firstErrorField = null;
    const addError = (name, text) => {
      errors[name] = text;
      if (!firstErrorField) firstErrorField = name;
    };

    realFields.forEach((field) => {
      const { name, label } = field;
      const value = form[name];

      if (field.required) {
        if (field.type === "date") {
          if (!value) addError(name, `${label} is required`);
        } else if (field.multi === true) {
          if (!normalizeRoleList(value).some((i) => i.name && i.name.trim()))
            addError(name, `${label} is required`);
        } else if (!value?.trim()) {
          addError(name, `${label} is required`);
        }
      }
      // Names: letters only (also catches old records opened for editing)
      if (personFieldNames.includes(name) || LETTER_ONLY_FIELDS.has(name)) {
        const texts =
          field.multi === true
            ? normalizeRoleList(value).map((i) => i.name)
            : [value];
        for (const t of texts) {
          if (!t || typeof t !== "string") continue;
          if (t.replace(ALLOWED_CHARS.letters, "")) {
            if (!errors[name]) addError(name, charWarning(label, "letters", t));
            break;
          }
        }
      }
      if (name === "aadharNumber" && value && value.length !== 12)
        addError(name, `${label} must be exactly 12 digits`);

      if (
        typeof value === "string" &&
        field.maxLength &&
        field.type !== "number" &&
        value.length > field.maxLength
      )
        addError(
          name,
          `${label} must be at most ${field.maxLength} characters`,
        );

      if (field.maxWords && typeof value === "string") {
        const words = value.trim().split(/\s+/).filter(Boolean).length;
        if (words > field.maxWords)
          addError(name, `${label} must be at most ${field.maxWords} words`);
      }

      if (
        value &&
        field.pattern &&
        !new RegExp(field.pattern).test(String(value))
      )
        addError(
          name,
          field.pattern === "^[0-9]{10}$"
            ? `${label} must be exactly 10 digits`
            : `${label} is invalid`,
        );

      if (field.type === "number" && !isEmpty(value)) {
        const n = Number(value);
        if (!Number.isFinite(n)) addError(name, `${label} must be a number`);
        else if (n < (field.min ?? 0))
          addError(name, `${label} must be at least ${field.min ?? 0}`);
        else if (field.max !== undefined && n > field.max)
          addError(name, `${label} must be at most ${field.max}`);
      }
    });

    setFormErrors(errors);
    setSaveWarning(
      firstErrorField
        ? "Please fix these before saving:\n" +
            Object.values(errors)
              .filter(Boolean)
              .map((m) => `• ${m}`)
              .join("\n")
        : "",
    );

    if (firstErrorField) {
      setTimeout(() => {
        const el =
          document.querySelector(`[name="${firstErrorField}"]`) ||
          document.querySelector(`[data-field="${firstErrorField}"]`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.focus();
        }
      }, 100);
    }
    return !firstErrorField;
  };

  // ── View modal / Bible / file helpers ───────────────────────────────────────
  const handleViewRecord = (rec) => {
    setSelectedRecord(computeTotal(computeMinistersTotal(rec)));
    setShowViewModal(true);
  };

  const openBibleFetcher = (fieldName) => {
    setBibleFieldTarget(fieldName);
    setShowBibleFetcher(true);
  };

  const closeBibleFetcher = () => {
    setShowBibleFetcher(false);
    setBibleFieldTarget("");
  };

  const handleVerseSelect = (verseText) => {
    setForm((prev) => ({ ...prev, [bibleFieldTarget]: verseText }));
    closeBibleFetcher();
  };

  const handleFileUpload = async (fieldName, file) => {
    if (!file) return;
    const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
    const label = fieldMap[fieldName]?.label || humanizeKey(fieldName);

    if (IMAGE_ONLY_ENDPOINTS.includes(endpoint) && !isImage)
      return warn(
        fieldName,
        `${label}: only image files (PNG, JPEG, JPG) are allowed.`,
      );
    if (isImage && file.size > MAX_IMAGE_SIZE_BYTES)
      return warn(
        fieldName,
        `${label}: image must be less than 5MB. Please choose a smaller image.`,
      );
    if (!isImage && file.size > MAX_FILE_SIZE_BYTES)
      return warn(
        fieldName,
        `${label}: file must be less than 10MB. Please choose a smaller file.`,
      );
    clearWarn(fieldName);
    setUploadingFields((prev) => ({ ...prev, [fieldName]: true }));
    const formData = new FormData();
    formData.append("file", file);
    try {
      const { data } = await api.post("/upload/single", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setForm((prev) => ({ ...prev, [fieldName]: data.url }));
    } catch (err) {
      warn(
        fieldName,
        `${label}: ${
          err.response?.status === 413
            ? "file is too large for the server. Please choose a smaller file."
            : err.response?.data?.message || "upload failed. Please try again."
        }`,
      );
    } finally {
      setUploadingFields((prev) => ({ ...prev, [fieldName]: false }));
    }
  };

  const handleViewFile = async (fileUrl) => {
    if (!fileUrl) return;
    if (!fileUrl.includes(".s3.") && !fileUrl.includes("amazonaws.com")) {
      window.open(resolveFileUrl(fileUrl), "_blank");
      return;
    }
    try {
      const { data } = await api.get("/upload/presigned-url", {
        params: { url: fileUrl },
      });
      window.open(data.url, "_blank");
    } catch {
      setMsg({ type: "danger", text: "Failed to open file" });
    }
  };

  // ── Field accessors / name formatting ───────────────────────────────────────
  const getFieldValue = (rec, fieldName) => {
    if (endpoint === "hospital-visiting") {
      if (fieldName === "name") return rec.patientName;
      if (fieldName === "hospital") return rec.hospitalName;
    }
    if (endpoint === "offerings") {
      if (fieldName === "name") return rec.memberName;
      if (fieldName === "customOfferingType")
        return rec.offeringType && !OFFERING_TYPES.includes(rec.offeringType)
          ? rec.offeringType
          : "";
    }
    return rec[fieldName];
  };

  const rawViewPhotoUrl = hasField("photo")
    ? getFieldValue(selectedRecord || {}, "photo")
    : "";
  const viewPhotoUrl =
    typeof rawViewPhotoUrl === "string" ? rawViewPhotoUrl.trim() : "";
  const hasViewPhotoUrl = Boolean(
    viewPhotoUrl &&
    !["null", "undefined", "false"].includes(viewPhotoUrl.toLowerCase()),
  );
  const resolvedViewPhotoUrl = hasViewPhotoUrl
    ? resolveFileUrl(viewPhotoUrl)
    : "";

  const getNamePrefixValue = (rec, sourceName) => {
    const prefixField = `${sourceName}Prefix`;
    const explicit = [];
    if (has(rec, prefixField) && rec[prefixField])
      explicit.push(String(rec[prefixField]).trim());
    for (let i = 1; has(rec, `${prefixField}_${i}`); i += 1) {
      if (rec[`${prefixField}_${i}`])
        explicit.push(String(rec[`${prefixField}_${i}`]).trim());
    }
    if (explicit.length > 0) return explicit.join(", ");

    const rawValue = getFieldValue(rec, sourceName);
    if (sourceName === "leadBy") {
      const prefixes = normalizeRoleList(rawValue)
        .map((item) => extractNamePrefix(item.name).prefix)
        .filter(Boolean);
      if (prefixes.length > 0) return prefixes.join(", ");
    }
    return extractNamePrefix(rawValue).prefix;
  };

  const formatNameWithPrefix = (rec, fieldName) => {
    if (fieldName === "leadBy" || fieldName === "PrayerLeadby") {
      return normalizeRoleList(getFieldValue(rec, fieldName))
        .map((item, idx) => {
          const { prefix, name } = extractNamePrefix(item.name);
          const explicit = String(
            rec[
              idx === 0 ? `${fieldName}Prefix` : `${fieldName}Prefix_${idx}`
            ] || "",
          ).trim();
          return withPrefix(explicit || prefix, name);
        })
        .filter(Boolean)
        .join(", ");
    }
    if (["whoConducuted", "givenBy", "prayerLead"].includes(fieldName)) {
      return withPrefix(
        String(rec[`${fieldName}Prefix`] || "").trim(),
        String(getFieldValue(rec, fieldName) || "").trim(),
      );
    }
    const name = String(getFieldValue(rec, fieldName) || "").trim();
    return name ? withPrefix(getNamePrefixValue(rec, fieldName), name) : "";
  };

  const isSongMulti = (f) =>
    f.name === "song" &&
    [
      "funeral",
      "special-meeting",
      "sunday-mount",
      "service",
      "vision-fasting",
    ].includes(endpoint);
  const isWorshipMulti = (f) =>
    f.name === "worship" &&
    ["funeral", "special-meeting", "sunday-mount", "vision-fasting"].includes(
      endpoint,
    );
  const isLeadByMulti = (f) =>
    LEADBY_MULTI_FIELDS.includes(f.name) &&
    f.multi === true &&
    f.memberOrNot === true;
  const isFastingRoleMulti = (f) =>
    ["song", "worship", "prayer"].includes(f.name) &&
    f.multi === true &&
    f.memberOrNot === true;

  // ── PDF ─────────────────────────────────────────────────────────────────────
  const downloadRecordPdf = async (record) => {
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 130;
      const ensureSpace = (limit) => {
        if (y > limit) {
          doc.addPage();
          y = 60;
        }
      };
      const setFont = (style, size) => {
        doc.setFont("helvetica", style);
        doc.setFontSize(size);
      };

      let churchInfo = null;
      try {
        churchInfo = (await api.get("/churches/my-church")).data;
      } catch (e) {
        console.warn("Church info fetch failed:", e.message);
      }

      let headerTextX = 110;
      if (churchInfo?.logo) {
        try {
          addDataImage(
            doc,
            await fetchAsDataUrl(churchInfo.logo),
            40,
            30,
            45,
            45,
          );
          headerTextX = 40 + 45 + 12;
        } catch (e) {
          console.warn("Logo load failed for PDF:", e.message);
        }
      }

      setFont("bold", 16);
      doc.text(churchInfo?.name || "Church", headerTextX, 55);
      setFont("normal", 11);
      doc.text(`${title} Report`, headerTextX, 75);
      doc.setDrawColor(200);
      doc.line(40, 105, pageWidth - 40, 105);

      // Build rows
      const rows = [];
      const photoFields = [];
      const imageEndpoint = IMAGE_ONLY_ENDPOINTS.includes(endpoint);
      realFields.forEach((field) => {
        let value = getFieldValue(record, field.name);
        if (field.type === "date")
          value = value ? new Date(value).toLocaleDateString("en-IN") : "—";
        else if (field.type === "time") value = formatTableTime(value);
        else if (field.type === "checkbox") value = value ? "Yes" : "No";
        else if (field.type === "file") {
          if (imageEndpoint && value) {
            photoFields.push({ label: field.label, url: value });
            value = "See photos below";
          } else value = value ? "Yes" : "No";
        } else if (personFieldNames.includes(field.name))
          value = formatPersons(value) || "—";
        else if (field.name === "leadBy" || isNameField(field.name))
          value = formatNameWithPrefix(record, field.name) || "—";
        else if (field.name === "assignee")
          value = joinTrim(normalizeCommaList(value)) || "—";
        else if (isSongMulti(field) || isWorshipMulti(field))
          value = joinTrim(normalizeNameList(value)) || "—";
        else value = value || "—";
        rows.push([field.label, value]);
      });

      // Details
      const valueX = 180;
      const maxValueWidth = pageWidth - 40 - valueX;
      doc.setFontSize(11);
      for (const [label, value] of rows) {
        doc.setFont("helvetica", "bold");
        doc.text(`${label}:`, 40, y);
        doc.setFont("helvetica", "normal");
        const wrapped = doc.splitTextToSize(
          String(value ?? "—"),
          maxValueWidth,
        );
        doc.text(wrapped, valueX, y);
        y += Math.max(18, wrapped.length * 14);
        ensureSpace(760);
      }

      // Photos
      if (imageEndpoint && photoFields.length > 0) {
        y += 20;
        ensureSpace(700);
        setFont("bold", 14);
        doc.text("Uploaded Photos", 40, y);
        y += 20;
        setFont("normal", 11);

        const photoSize = 80;
        const photoGap = 15;
        const photosPerRow = 2;
        let inRow = 0;

        for (const photo of photoFields) {
          if (inRow === 0) y += 10;
          const photoX = 40 + inRow * (photoSize + photoGap);
          let rowAdvance;
          try {
            addDataImage(
              doc,
              await fetchAsDataUrl(photo.url),
              photoX,
              y,
              photoSize,
              photoSize,
            );
            doc.setFontSize(9);
            doc.text(
              doc.splitTextToSize(photo.label, photoSize),
              photoX,
              y + photoSize + 8,
            );
            rowAdvance = photoSize + 25;
          } catch (e) {
            console.warn("Photo load failed for PDF:", photo.label, e.message);
            doc.setFontSize(9);
            doc.text(`${photo.label}: (Failed to load)`, photoX, y);
            rowAdvance = 25;
          }
          doc.setFontSize(11);
          inRow += 1;
          if (inRow >= photosPerRow) {
            inRow = 0;
            y += rowAdvance;
            if (rowAdvance > 25) ensureSpace(700);
          }
        }
        if (inRow > 0) y += photoSize + 25;
      }

      // Updated by
      if (record.updatedBy) {
        ensureSpace(700);
        y += 10;
        setFont("bold", 12);
        doc.text("Updated By:", 40, y);
        y += 20;
        const { photo, name, email } = record.updatedBy;
        let drewPhoto = false;
        if (photo) {
          try {
            addDataImage(doc, await fetchAsDataUrl(photo), 40, y, 60, 60);
            setFont("normal", 11);
            doc.text(`${name}`, 110, y + 20);
            doc.text(`${email}`, 110, y + 35);
            y += 70;
            drewPhoto = true;
          } catch {
            /* fall through to text-only */
          }
        }
        if (!drewPhoto) {
          setFont("normal", 11);
          doc.text(`${name} (${email})`, 40, y);
          y += 20;
        }
      }

      const safeTitle = title.replace(/\s+/g, "_");
      const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      doc.save(`${safeTitle}_Report_${timestamp}.pdf`);
      showToast(`Download Successful ${safeTitle}_Report_${timestamp}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err.message);
      setMsg({ type: "danger", text: "Failed to generate PDF report" });
      setTimeout(() => setMsg(null), 3000);
    }
  };

  // ── Excel ───────────────────────────────────────────────────────────────────
  const exportToExcel = async () => {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet(title);
      const fillOf = (argb) => ({
        type: "pattern",
        pattern: "solid",
        fgColor: { argb },
      });

      const headerRow = worksheet.addRow(realFields.map((f) => f.label));
      headerRow.font = { bold: true };
      headerRow.fill = fillOf("FFE0E0E0");

      for (let rowIndex = 0; rowIndex < visibleRecords.length; rowIndex++) {
        const record = visibleRecords[rowIndex];
        const rowData = realFields.map((field) => {
          let value = record[field.name];
          if (field.type === "date" && value)
            value = new Date(value).toLocaleDateString("en-IN");
          if (field.type === "time" && value) value = formatTableTime(value);
          if (field.type === "checkbox") value = value ? "Yes" : "No";
          if (personFieldNames.includes(field.name))
            value = formatPersons(value);
          if (field.type === "select" && value && field.options) {
            const opt = field.options.find((o) => (o.value || o) === value);
            value = opt ? opt.label || opt : value;
          }
          if (field.step === "0.01" && value)
            value = parseFloat(value).toFixed(2);
          if (field.type === "file" && value) return "";
          return value || "";
        });
        const row = worksheet.addRow(rowData);

        // Embed images
        for (let colIndex = 0; colIndex < realFields.length; colIndex++) {
          const field = realFields[colIndex];
          if (field.type !== "file" || !record[field.name]) continue;
          try {
            const { data } = await api.get("/upload/image-base64", {
              params: { url: record[field.name] },
            });
            const buffer = Buffer.from(
              data.base64.replace(/^data:image\/\w+;base64,/, ""),
              "base64",
            );
            const imageId = workbook.addImage({
              buffer,
              extension: data.mimeType === "image/png" ? "png" : "jpeg",
            });
            worksheet.addImage(imageId, {
              tl: { col: colIndex, row: rowIndex + 1 },
              br: { col: colIndex + 1, row: rowIndex + 2 },
              editAs: "oneCell",
            });
            row.height = 80;
          } catch (imgErr) {
            console.error("Image embed failed:", imgErr.message);
            worksheet.getCell(rowIndex + 2, colIndex + 1).value =
              imgErr.response?.status === 404
                ? "Image not found"
                : record[field.name];
          }
        }
      }

      worksheet.columns.forEach((col) => {
        let max = 0;
        col.eachCell({ includeEmpty: true }, (cell) => {
          max = Math.max(max, cell.value ? String(cell.value).length : 0);
        });
        col.width = Math.min(max + 2, 50);
      });

      if (endpoint === "offerings") {
        const totalAmount = visibleRecords.reduce(
          (sum, r) => sum + (Number(r.amount || r.totalAmount || 0) || 0),
          0,
        );
        worksheet.addRow([]);
        const summaryRow = worksheet.addRow(
          realFields.map((f) =>
            f.name === "amount" ? `TOTAL AMOUNT = ${totalAmount}` : "",
          ),
        );
        summaryRow.font = { bold: true };
        summaryRow.fill = fillOf("FFFFE0B0");
      }

      const fileName = `${title.replace(/[^a-zA-Z0-9]/g, "_")}_${new Date().toISOString().split("T")[0]}.xlsx`;
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      window.URL.revokeObjectURL(url);

      showToast(`Download Successful ${fileName}`);
      setMsg({ type: "success", text: `Excel exported: ${fileName}` });
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      console.error("Excel export failed:", err.message);
      setMsg({ type: "danger", text: "Excel export failed" });
    }
  };

  // ── Table columns / pagination ──────────────────────────────────────────────
  let summaryFields = realFields.slice(0, 4);
  if (endpoint === "cry-for-revival") {
    summaryFields = [
      ...summaryFields.slice(0, 3),
      {
        name: "bibleMeditation",
        label: "Bible Meditation",
        type: "textarea",
      },
      { name: "totalMale", label: "Male", type: "number" },
      { name: "totalFemale", label: "Female", type: "number" },
      { name: "totalChildren", label: "Children", type: "number" },
      { name: "total", label: "Total", type: "number" },
    ];
  }
  if (endpoint === "offerings") {
    summaryFields = realFields.filter((f) =>
      ["date", "memberName", "offeringType", "amount", "month"].includes(
        f.name,
      ),
    );
  }

  const listColumns =
    Array.isArray(tableColumns) && tableColumns.length > 0
      ? tableColumns
      : summaryFields;
  const tableColumnsWithPrefix = (
    endpoint === "event-prep"
      ? listColumns.filter((c) => c.name !== "action")
      : listColumns.filter((c) => !HIDDEN_BREAKDOWN_COLS.includes(c.name))
  ).filter((c) => c.type !== "prefix");

  const totalPages = Math.max(
    1,
    Math.ceil(visibleRecords.length / rowsPerPage),
  );
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return visibleRecords.slice(start, start + rowsPerPage);
  }, [visibleRecords, currentPage, rowsPerPage]);
  const pageNumbers = useMemo(
    () => getPageNumbers(totalPages, currentPage),
    [totalPages, currentPage],
  );

  const renderCellValue = (rec, col) => {
    const raw = getFieldValue(rec, col.name);
    if (col.type === "date") return formatTableDate(raw);
    if (col.type === "time") return formatTableTime(raw);
    if (col.type === "checkbox")
      return raw ? (
        <span className="badge badge-green">Yes</span>
      ) : (
        <span className="badge badge-gray">No</span>
      );
    if (personFieldNames.includes(col.name)) return formatPersons(raw) || "—";
    if (isNameField(col.name))
      return formatNameWithPrefix(rec, col.name) || "—";
    if (col.name === "assignee") {
      if (endpoint === "event-prep") {
        const actions = normalizeCommaList(rec.action);
        return (
          normalizeCommaList(raw)
            .map((a, idx) => `${a}: ${actions[idx] || ""}`)
            .join("; ") || "—"
        );
      }
      return joinTrim(normalizeCommaList(raw)) || "—";
    }
    if (col.name === "serviceNumber" && raw) {
      const s = String(raw);
      return /^\d/.test(s)
        ? s.replace(/\D/g, "") || s
        : s.replace(/\s*Service/i, "").trim() || s;
    }
    if (raw && typeof raw === "object") return formatPersons(raw) || "—";
    return raw ?? "—";
  };

  // ── Form field rendering ────────────────────────────────────────────────────
  const nameInputProps = (field, onNameChange) => ({
    nameValue: form[field.name] || "",
    prefixValue: form[`${field.name}Prefix`] || "",
    onNameChange: onNameChange || ((val) => handleNameChange(field, val)),
    onPrefixChange: (val) => set(`${field.name}Prefix`, val),
    error: formErrors[field.name],
    disabled: false,
  });

  const handleNameChange = (field, val) => {
    set(field.name, val);
    set(`${field.name}MemberId`, "");
    clearError(field.name);
    const target = {
      fatherName: [father, form.fatherIsMember],
      motherName: [mother, form.motherIsMember],
    }[field.name];
    if (target && target[1] === true) target[0].search(val.trim());
  };

  // Groom / Bride card (marriage)
  const renderMarriagePerson = (who) => {
    const sug = who === "groom" ? groom : bride;
    const isMember = form[`${who}IsMember`] ?? null;
    return (
      <div>
        <label
          style={{
            display: "block",
            fontWeight: 600,
            marginBottom: 5,
            color: "#43474C",
          }}
        >
          {who === "groom" ? "Groom Name" : "Bride Name"}
        </label>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 50,
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          <MemberNameCard
            cardStyle={{ ...S.card, display: "grid", gap: 10 }}
            radioProps={{
              name: `${who}_member`,
              isMember,
              onChange: (val) => {
                set(`${who}IsMember`, val);
                if (!val) {
                  set(`${who}MemberId`, null);
                  sug.clear();
                }
              },
            }}
            prefixValue={form[`${who}Prefix`]}
            onPrefixChange={(val) => set(`${who}Prefix`, val)}
            nameValue={form[`${who}Name`]}
            placeholder={`Enter ${who} name`}
            onNameChange={(val) => {
              clearError(`${who}Name`);
              set(`${who}Name`, val);
              set(`${who}MemberId`, null);
              if (isMember && val.trim()) sug.search(val);
              else sug.clear();
            }}
            dropdown={
              sug.show &&
              isMember &&
              sug.list.length > 0 && (
                <SuggestionList
                  items={sug.list}
                  onPick={(m) => {
                    set(`${who}Name`, m.name);
                    set(`${who}MemberId`, m.id);
                    set(`${who}IsMember`, true);
                    sug.clear();
                  }}
                />
              )
            }
          />
        </div>
        <ErrorText msg={formErrors[`${who}Name`]} />
      </div>
    );
  };

  // Baptism / Funeral "name" card
  const renderBaptismFuneralName = (isFuneral) => (
    <>
      <label
        style={{
          display: "block",
          fontWeight: 600,
          marginLeft: 10,
          color: "#43474C",
        }}
      >
        Name
      </label>
      <MemberNameCard
        prefixWidth={80}
        cardStyle={
          isFuneral
            ? { ...S.card, padding: 16 }
            : {
                border: "1px solid #eef2f5",
                borderRadius: "6px",
                padding: "14px",
                width: "100%",
                backgroundColor: "#f8fafc",
                boxSizing: "border-box",
              }
        }
        radioProps={{
          name: "baptism_member",
          isMember: form.isMember,
          className: RADIO_CLASS,
          gap: 24,
          style: { marginBottom: 14 },
          onChange: (val) => {
            set("isMember", val);
            if (!val) {
              set("nameMemberId", "");
              member.clear();
            }
          },
        }}
        prefixValue={form.namePrefix}
        onPrefixChange={(val) => set("namePrefix", val)}
        nameValue={form.name}
        placeholder="Enter name"
        inputStyle={{
          width: "100%",
          padding: 10,
          border: "1px solid #eef2f5",
          borderRadius: 5,
          backgroundColor: "#eef2f5",
          boxSizing: "border-box",
        }}
        onNameChange={(val) => {
          clearError("name");
          set("name", val);
          set("nameMemberId", "");
          if (form.isMember === true) member.search(val);
          else member.clear();
        }}
        dropdown={
          form.isMember === true &&
          member.visible && (
            <SuggestionList
              items={member.list}
              onPick={(m) => {
                set("name", m.name || "");
                set("nameMemberId", m.id);
                member.clear();
              }}
            />
          )
        }
      />
      <ErrorText msg={formErrors.name} />
    </>
  );

  const renderOfferingName = (field) => (
    <>
      <label style={{ display: "block", color: "#43474C", fontWeight: 600 }}>
        {field.label}
        {field.required && <span style={{ color: "#dc2626" }}> *</span>}
      </label>
      <MemberNameCard
        cardStyle={{ ...S.card, display: "grid", gap: 10 }}
        radioProps={{
          name: "offering_member",
          isMember: form.isMember,
          gap: 30,
          onChange: (val) => {
            set("isMember", val);
            if (!val) {
              set("memberId", "");
              member.clear();
            }
          },
        }}
        prefixValue={form.memberPrefix}
        onPrefixChange={(val) => set("memberPrefix", val)}
        nameValue={form.memberName}
        placeholder="Enter name"
        inputStyle={{ ...S.input8, boxSizing: "border-box" }}
        onNameFocus={() => {
          if (form.isMember === true) member.search(form.memberName || "");
        }}
        onNameChange={(val) => {
          set("memberName", val);
          if (form.memberId) set("memberId", "");
          if (form.isMember === true) member.search(val);
          else member.clear();
        }}
        dropdown={
          form.isMember === true &&
          member.visible && (
            <AutocompleteDropdown
              suggestions={member.list}
              onSelect={(m) => {
                set("memberName", m.name || "");
                set("memberId", m.id);
                set("isMember", true);
                member.clear();
              }}
            />
          )
        }
      />
    </>
  );

  // Shared card: [Member | Not Member] + NameInputWithPrefix + suggestion dropdown
  const renderMemberCard = ({
    field,
    isMember,
    sug,
    onMemberToggle,
    onNameChange,
    onPick,
    cardStyle,
    extra,
  }) => (
    <div style={cardStyle}>
      <MemberRadios
        name={`${field.name}Membership`}
        isMember={isMember}
        gap={40}
        labelGap={6}
        style={{ marginBottom: "14px" }}
        onChange={onMemberToggle}
      />
      <div style={{ position: "relative" }}>
        <NameInputWithPrefix
          label=""
          {...nameInputProps(field, onNameChange)}
          restrictFn={(v) => v}
          placeholderText="Enter name"
        />
        {isMember === true && sug.visible && (
          <AutocompleteDropdown suggestions={sug.list} onSelect={onPick} />
        )}
      </div>
      {extra}
    </div>
  );

  // Father / Mother card
  const renderParentName = (field) => {
    const isFather = field.name === "fatherName";
    const memberKey = isFather ? "fatherIsMember" : "motherIsMember";
    const sug = isFather ? father : mother;
    return (
      <>
        <label
          style={{ display: "block", color: "#43474C", marginBottom: "8px" }}
        >
          {field.label}
          {field.required && <span style={{ color: "#dc2626" }}> *</span>}
        </label>
        {renderMemberCard({
          field,
          isMember: form[memberKey],
          sug,
          cardStyle: S.parentCard,
          onMemberToggle: (val) => {
            set(memberKey, val);
            set(`${field.name}MemberId`, "");
            if (!val) sug.clear();
          },
          onPick: (m) => {
            set(field.name, m.name || "");
            set(`${field.name}MemberId`, m.id);
            sug.setShow(false);
          },
          extra: <ErrorText msg={formErrors[field.name]} />,
        })}
      </>
    );
  };

  // message / offeringSong(s) / givenBy / whoConducuted
  const renderServiceMemberName = (field) => {
    const sug = {
      message: messageSuggest,
      offeringSong: offeringSongSuggest,
      offeringSongs: offeringSongSuggest,
      givenBy: givenBySuggest,
      whoConducuted: whoConductedSuggest,
    }[field.name];
    if (!sug) return null;

    const memberKey = `${field.name}IsMember`;
    const memberIdKey = `${field.name}MemberId`;
    const isMember = form[memberKey] ?? null;

    return (
      <>
        <label
          style={{ display: "block", width: "100%", boxSizing: "border-box" }}
        >
          {field.label}
        </label>
        {renderMemberCard({
          field,
          isMember,
          sug,
          cardStyle: { ...S.card, width: "100%", boxSizing: "border-box" },
          onMemberToggle: (value) => {
            set(memberKey, value);
            set(memberIdKey, "");
            if (!value) sug.clear();
            else if (form[field.name]) sug.search(form[field.name]);
          },
          onNameChange: (value) => {
            set(field.name, value);
            set(memberIdKey, "");
            clearError(field.name);
            if (isMember && value.trim().length >= 2) sug.search(value.trim());
            else sug.clear();
          },
          onPick: (m) => {
            set(field.name, m.name || "");
            set(memberIdKey, m.id);
            sug.setShow(false);
            clearError(field.name);
          },
          extra: <ErrorText msg={formErrors[field.name]} />,
        })}
      </>
    );
  };

  // event-prep: paired assignee + action cards
  const renderEventPrepAssignees = () => {
    const assignees = normalizeCommaList(form.assignee);
    const actions = normalizeCommaList(form.action);
    const sync = (a, b) => {
      set("assignee", a.length ? a : [""]);
      set("action", b.length ? b : [""]);
    };
    const boxStyle = {
      width: "100%",
      padding: "8px",
      border: "1px solid #eef2f5",
      borderRadius: "4px",
    };
    return (
      <div style={{ display: "grid", gap: 12 }}>
        {assignees.map((v, idx) => (
          <div
            key={idx}
            style={{
              border: "1px solid #f0f0e2",
              borderRadius: "8px",
              padding: "12px",
              backgroundColor: "#f8fafc",
            }}
          >
            <div style={{ display: "grid", gap: 8 }}>
              <div>
                <label style={S.smallLabel}>Assignee {idx + 1}</label>
                <input
                  type="text"
                  value={v || ""}
                  placeholder="Enter assignee name"
                  style={boxStyle}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const cleaned = restrictToLettersOnly(raw);
                    warn(
                      "assignee",
                      cleaned !== raw
                        ? charWarning("Assignee", "letters", raw)
                        : "",
                    );
                    const next = assignees.slice();
                    next[idx] = cleaned;
                    set("assignee", next);
                  }}
                />
              </div>
              <div>
                <label style={S.smallLabel}>Action / Task {idx + 1}</label>
                <textarea
                  value={actions[idx] || ""}
                  placeholder="Enter action/task"
                  rows={2}
                  style={{ ...boxStyle, resize: "vertical" }}
                  onChange={(e) => {
                    const next = actions.slice();
                    next[idx] = e.target.value;
                    set("action", next);
                  }}
                />
              </div>
            </div>
            <div
              style={{
                display: "flex",
                gap: 8,
                marginTop: "8px",
                justifyContent: "flex-end",
              }}
            >
              <AddRemoveButtons
                style={S.listBtn}
                showRemove={assignees.length > 1}
                onAdd={() => sync([...assignees, ""], [...actions, ""])}
                onRemove={() =>
                  sync(
                    assignees.filter((_, i) => i !== idx),
                    actions.filter((_, i) => i !== idx),
                  )
                }
              />
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderField = (field) => {
    const { name } = field;
    if (isServiceMember(field)) return renderServiceMemberName(field);

    const value = form[name];
    const onValue = (val) => {
      set(name, val);
      clearError(name);
    };
    const err = <ErrorText msg={formErrors[name]} />;
    const roleProps = {
      field,
      suggest: roleSuggest,
      active: activeRole,
      setActive: setActiveRole,
      onWarn: warn,
      items: normalizeRoleList(value),
      onChange: onValue,
    };

    // Multi-value / special editors
    if (isFastingRoleMulti(field))
      return (
        <>
          <RoleListField {...roleProps} fasting />
          {err}
        </>
      );
    if (isLeadByMulti(field))
      return (
        <>
          <RoleListField {...roleProps} />
          {err}
        </>
      );
    if (name === "points" && endpoint === "watchman-prayer") {
      return (
        <MultiInput
          values={normalizePointsList(value)}
          onChange={(next) => set(name, next)}
          placeholder={
            field.placeholder || `Enter ${field.label.toLowerCase()}`
          }
          maxLength={field.maxLength}
          onWarn={(t) => warn(name, t)}
        />
      );
    }
    if (name === "assignee" && endpoint === "event-prep")
      return renderEventPrepAssignees();

    // song / worship / songAndWorship: simple repeating text lists
    const nameListConfig = isSongMulti(field)
      ? { placeholder: "Enter song name", addTitle: "Add another song" }
      : isWorshipMulti(field)
        ? {
            placeholder: "Enter worship leader name",
            addTitle: "Add another worship",
            transform: toTitleCase,
          }
        : name === "songAndWorship" && endpoint === "service"
          ? {
              placeholder: "Enter song & worship",
              addTitle: "Add",
              removeLabel: "-",
            }
          : null;
    if (nameListConfig) {
      const { placeholder, ...rest } = nameListConfig;
      return (
        <MultiInput
          {...rest}
          removeTitle="Remove"
          values={normalizeNameList(form[name])}
          onChange={(next) => set(name, next)}
          placeholder={field.placeholder || placeholder}
          maxLength={field.maxLength}
          onWarn={(t) => warn(name, t)}
        />
      );
    }

    if (field.type === "textarea" && name === "action") {
      if (endpoint === "event-prep") return null; // rendered together with assignee
      const removeAt = (list, idx) =>
        normalizeCommaList(list).filter((_, i) => i !== idx);
      return (
        <MultiInput
          textarea
          values={normalizeCommaList(form.action)}
          placeholder={field.placeholder || "Enter action/task"}
          onChange={onValue}
          maxLength={field.maxLength}
          onWarn={(t) => warn(name, t)}
          onAdd={() => {
            set("action", [...normalizeCommaList(form.action), ""]);
            set("assignee", [...normalizeCommaList(form.assignee), ""]);
          }}
          onRemove={(idx) => {
            const a = removeAt(form.action, idx);
            const b = removeAt(form.assignee, idx);
            set("action", a.length ? a : [""]);
            set("assignee", b.length ? b : [""]);
          }}
        />
      );
    }
    if (field.type === "textarea") {
      return (
        <>
          <textarea
            name={name}
            value={value || ""}
            onChange={(e) => onValue(e.target.value)}
            placeholder={field.placeholder || "Enter text"}
            rows={3}
          />
          {err}
        </>
      );
    }

    // Member-aware name cards
    if (endpoint === "offerings" && name === "name")
      return renderOfferingName(field);
    if (endpoint === "marriage" && name === "groomName")
      return renderMarriagePerson("groom");
    if (endpoint === "marriage" && name === "brideName")
      return renderMarriagePerson("bride");

    // Basic input types
    if (field.type === "select") {
      return (
        <>
          <select
            name={name}
            value={value || ""}
            onChange={(e) => {
              const val = e.target.value;
              onValue(val);
              if (
                endpoint === "offerings" &&
                name === "offeringType" &&
                val === "Box Offering"
              ) {
                set("isMember", false);
                set("memberName", "");
                set("memberId", "");
                set("memberPrefix", "");
                member.setShow(false);
              }
            }}
          >
            <option value="">— Select —</option>
            {field.options.map((opt) => (
              <option key={opt.value ?? opt} value={opt.value ?? opt}>
                {opt.label ?? opt}
              </option>
            ))}
          </select>
          {err}
        </>
      );
    }
    if (field.type === "checkbox") {
      return (
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: 14,
            cursor: "pointer",
            marginTop: 4,
          }}
        >
          <input
            type="checkbox"
            checked={!!value}
            style={{ width: 16, height: 16 }}
            onChange={(e) => {
              const checked = e.target.checked;
              set(name, checked);
              if (endpoint === "offerings" && name === "isMember" && !checked) {
                if (form.memberId) set("memberId", "");
                member.setShow(false);
              }
            }}
          />
          {field.checkLabel || field.label}
        </label>
      );
    }
    if (field.type === "number") {
      return (
        <>
          <input
            name={name}
            type="number"
            value={value !== undefined && value !== null ? value : "0"}
            onChange={(e) => {
              if (field.maxLength && e.target.value.length > field.maxLength)
                e.target.value = e.target.value.slice(0, field.maxLength);
              onValue(e.target.value);
            }}
            onKeyDown={(e) => {
              if (["+", "-", "*", "/", "e", "E", "."].includes(e.key))
                e.preventDefault();
            }}
            min={field.min !== undefined ? field.min : 0}
            max={field.max}
            step={field.step}
            maxLength={field.maxLength}
            placeholder={field.placeholder || "Enter number"}
          />
          {err}
        </>
      );
    }
    if (field.type === "time") {
      return (
        <input
          name={name}
          type="time"
          value={value || ""}
          onChange={(e) => set(name, e.target.value)}
          placeholder={field.placeholder || "Select time"}
        />
      );
    }
    if (field.type === "date") {
      return (
        <>
          <DatePicker
            name={name}
            label={field.label}
            value={value || ""}
            onChange={onValue}
            required={field.required}
          />
          {err}
        </>
      );
    }
    if (field.type === "file") {
      return (
        <div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {value && (
              <img
                src={resolveFileUrl(value)}
                alt={field.label}
                style={{
                  width: 48,
                  height: 48,
                  objectFit: "cover",
                  borderRadius: 4,
                  border: "1px solid #e5e7eb",
                }}
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            )}
            <input
              type="file"
              accept={
                endpoint === "marriage"
                  ? "image/png,image/jpeg,image/jpg"
                  : field.accept || "*/*"
              }
              disabled={!!uploadingFields[name]}
              style={{ flex: 1 }}
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  setFileErrors({ ...fileErrors, [name]: "" });
                  handleFileUpload(name, file);
                }
                e.target.value = ""; // allow re-selecting the same filename
              }}
            />
            {uploadingFields[name] && (
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Uploading...
              </span>
            )}
            {value && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleViewFile(value)}
                title="View uploaded file"
              >
                <Icon name="view" alt="View" />
                View
              </button>
            )}
          </div>
          {IMAGE_ONLY_ENDPOINTS.includes(endpoint) && (
            <p
              style={{
                color: "#6b7280",
                fontSize: "11px",
                margin: "4px 0 0 0",
              }}
            >
              Only image files (PNG, JPEG, JPG) allowed. Maximum size: 5MB
            </p>
          )}
          <ErrorText msg={fileErrors[name]} />
        </div>
      );
    }

    // Name cards (after basic types)
    if ((endpoint === "baptism" || endpoint === "funeral") && name === "name")
      return renderBaptismFuneralName(endpoint === "funeral");
    if (field.memberOrNot) return renderParentName(field);
    if (isNameField(name)) {
      return (
        <NameInputWithPrefix
          label={field.label}
          required={field.required}
          {...nameInputProps(field)}
          restrictFn={(v) => v}
          placeholderText={field.placeholder || "Enter name"}
          titleOptions={
            name === "babyName"
              ? [
                  { value: "", label: "-Select-" },
                  { value: "Mr", label: "Mr" },
                  { value: "Ms", label: "Ms" },
                ]
              : undefined
          }
        />
      );
    }

    // Default text input
    return (
      <>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            type={field.type || "text"}
            value={value || ""}
            onChange={(e) => onValue(e.target.value)}
            placeholder={field.placeholder || "Enter text"}
            pattern={field.pattern || undefined}
            style={{ flex: 1 }}
          />
          {name === "biblePortion" && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => openBibleFetcher(name)}
              title="Fetch Bible Verse"
              style={S.listBtn}
            >
              📖
            </button>
          )}
        </div>
        {err}
      </>
    );
  };

  // ── View modal rendering ────────────────────────────────────────────────────
  const renderViewValue = (field) => {
    const val = getFieldValue(selectedRecord, field.name);

    if (personFieldNames.includes(field.name)) {
      const list = normalizeRoleList(val).filter((p) => p.name);
      if (!list.length) return "—";
      return list.map((p, idx) => (
        <div key={idx} style={{ marginBottom: idx < list.length - 1 ? 4 : 0 }}>
          {withPrefix(p.prefix, p.name)}
          {p.isMember === true
            ? " (Member)"
            : p.isMember === false
              ? " (Not Member)"
              : ""}{" "}
        </div>
      ));
    }
    if (field.type === "date")
      return val ? new Date(val).toLocaleDateString("en-IN") : "—";
    if (field.type === "time") return formatTableTime(val) || "—";
    if (field.type === "checkbox") return val ? "Yes" : "No";
    if (endpoint === "event-prep" || field.type === "select")
      return formatViewValue(val);

    if (field.type === "file") {
      if (!val) return "—";
      return endpoint === "marriage" ? (
        <img
          src={val}
          alt={field.label}
          style={{
            maxWidth: "100px",
            maxHeight: "100px",
            objectFit: "cover",
            borderRadius: "4px",
            border: "1px solid #e5e7eb",
            cursor: "pointer",
          }}
          onClick={() => handleViewFile(val)}
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <button
          className="btn btn-outline btn-sm"
          onClick={() => handleViewFile(val)}
          style={{ marginTop: 0, padding: "2px 8px", fontSize: "12px" }}
        >
          <Icon name="view" alt="View" />
          View Photo
        </button>
      );
    }
    if (field.name === "leadBy" || isNameField(field.name))
      return formatViewValue(formatNameWithPrefix(selectedRecord, field.name));
    if (field.name === "assignee")
      return formatViewValue(joinTrim(normalizeCommaList(val)));
    if (isSongMulti(field) || isWorshipMulti(field))
      return formatViewValue(joinTrim(normalizeNameList(val)));
    return formatViewValue(val);
  };

  // ── Filter modal bits ───────────────────────────────────────────────────────
  const chipLabel = (k) =>
    ({
      startDate: "Start",
      endDate: "End",
      minAmount: "Min Amt",
      maxAmount: "Max Amt",
    })[k] ||
    fields.find((f) => f.name === k)?.label ||
    k;

  const dateIcon = <i className="bi bi-calendar3" style={S.filterIcon} />;
  const hashIcon = <i className="bi bi-hash" style={S.filterIcon} />;
  const setTemp = (key) => (e) =>
    setTempFilters((p) => ({ ...p, [key]: e.target.value }));

  const ActionButtons = () => (
    <>
      <button type="button" className={tableStyles.btnAdd} onClick={openNew}>
        + Add New
      </button>
      <button
        type="button"
        className={tableStyles.btnExport}
        onClick={exportToExcel}
        disabled={loading || visibleRecords.length === 0}
        title="Export to Excel"
      >
        <Icon name="export" alt="Export" />
        Export Excel
      </button>
    </>
  );

  const filterRow = {
    display: "flex",
    gap: 12,
    alignItems: "center",
    flexWrap: "wrap",
  };
  const filterItem = { display: "flex", gap: 8, alignItems: "center" };
  const mutedLabel = { fontSize: 13, color: "var(--text-muted)" };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div>
      {!hidePageHeader && (
        <div className={tableStyles.header}>
          <div>
            <h1 className={tableStyles.title}>{title}</h1>
            <p className={tableStyles.subtitle}>
              {visibleRecords.length} records
            </p>
          </div>
          <div className={tableStyles.headerActions}>
            <ActionButtons />
          </div>
        </div>
      )}

      {embedded && (
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            marginBottom: 12,
            gap: 10,
          }}
        >
          <ActionButtons />
        </div>
      )}

      {showFilters && (
        <div className="card" style={{ marginBottom: 16, padding: 12 }}>
          {endpoint === "offerings" && (
            <div style={filterRow}>
              <div style={filterItem}>
                <label style={mutedLabel}>Month</label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                >
                  <option value="">All</option>
                  {offeringsMonthOptions.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ marginLeft: "auto", fontWeight: 600 }}>
                Total Amount: {offeringsMonthTotal.toFixed(2)}
              </div>
            </div>
          )}

          {endpoint === "baptism" && (
            <div style={filterRow}>
              <div style={filterItem}>
                <label style={mutedLabel}>Filter</label>
                <select
                  value={baptismRange}
                  onChange={(e) => setBaptismRange(e.target.value)}
                >
                  <option value="">All</option>
                  <option value="month">Monthly</option>
                </select>
              </div>
              {baptismRange === "month" && (
                <div style={filterItem}>
                  <label style={mutedLabel}>Month</label>
                  <select
                    value={baptismMonth}
                    onChange={(e) => setBaptismMonth(e.target.value)}
                  >
                    <option value="">Select</option>
                    {baptismMonthOptions.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div style={{ marginLeft: "auto", fontWeight: 600 }}>
                Total: {visibleRecords.length}
              </div>
            </div>
          )}

          {endpoint !== "offerings" && endpoint !== "baptism" && (
            <div style={{ color: "var(--text-muted)", fontSize: 13 }}>
              No filters available.
            </div>
          )}
        </div>
      )}

      {msg && (
        <div
          className={`alert alert-${msg.type}`}
          style={msg.type === "warning" ? S.warnBox : undefined}
        >
          {msg.type === "warning" ? "⚠ " : ""}
          {msg.text}
        </div>
      )}

      {/* ── Add / Edit form modal ── */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 760 }}>
            <div className="modal-header">
              <h3>{editing ? `Edit ${title}` : `New ${title}`}</h3>
              <button
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <div
              className={`modal-body modal-body--form ${!editing ? "add-new-modal" : ""}`}
            >
              {saveWarning && (
                <div style={{ ...S.warnBox, whiteSpace: "pre-line" }}>
                  ⚠ {saveWarning}
                </div>
              )}
              <div className="form-grid form-grid-2">
                {fields.map((field, i) => {
                  if (field.type === "section") {
                    return field.label === "Attendance" ? null : (
                      <div key={i} className="form-section-title">
                        {field.label}
                      </div>
                    );
                  }
                  if (isAttendanceField(field.name)) return null;
                  if (
                    endpoint === "offerings" &&
                    form.offeringType === "Box Offering" &&
                    field.name === "name"
                  )
                    return null;
                  if (
                    field.conditional?.field === "offeringType" &&
                    field.conditional.value === "Other" &&
                    form.offeringType !== "Other"
                  )
                    return null;

                  const showLabel =
                    !isNameField(field.name) &&
                    !(
                      endpoint === "event-prep" &&
                      (field.name === "assignee" || field.name === "action")
                    ) &&
                    field.type !== "date" &&
                    !(
                      ["message", "offeringSong", "offeringSongs"].includes(
                        field.name,
                      ) && isServiceMember(field)
                    );

                  return (
                    <div
                      key={field.name}
                      className="form-group"
                      data-field={field.name}
                      style={field.fullWidth ? { gridColumn: "1/-1" } : {}}
                    >
                      {showLabel && (
                        <label>
                          {field.label}
                          {field.required && (
                            <span style={{ color: "#dc2626" }}> *</span>
                          )}{" "}
                        </label>
                      )}
                      {renderField(field)}
                      <ErrorText msg={fieldWarnings[field.name]} />
                    </div>
                  );
                })}
              </div>

              {attendanceFields.length > 0 && (
                <div className="attendance-section">
                  <div className="attendance-grid">
                    {attendanceFields.map((field) => (
                      <div key={field.name} className="attendance-field">
                        <label>{field.label}</label>
                        <input
                          type="number"
                          name={field.name}
                          value={form[field.name] || ""}
                          onChange={(e) => {
                            set(field.name, e.target.value);
                            clearError(field.name);
                          }}
                          className={
                            field.name === "total"
                              ? "attendance-total"
                              : "attendance-count"
                          }
                          min="0"
                          max={field.max}
                          placeholder="Enter count"
                        />
                        <ErrorText msg={formErrors[field.name]} />
                        <ErrorText msg={fieldWarnings[field.name]} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                className="btn btn-outline"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? "Saving…" : editing ? "Update" : "Submit Details"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Records table ── */}
      <div className={tableStyles.card}>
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
              ...S.fontInter,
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
              {Object.entries(activeFilters).map(([k, v]) => (
                <span key={k} style={S.chip}>
                  <strong>{chipLabel(k)}:</strong>{" "}
                  {v === "true" ? "Yes" : v === "false" ? "No" : String(v)}
                </span>
              ))}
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
              onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
            >
              Clear All
            </button>
          </div>
        )}

        <div className={tableStyles.tableWrap}>
          <table className={tableStyles.table}>
            <thead>
              <tr>
                {tableColumnsWithPrefix.map((f) => (
                  <th key={f.name}>{f.label}</th>
                ))}
                <th>View</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan={tableColumnsWithPrefix.length + 2}
                    className={tableStyles.empty}
                  >
                    No records yet. Add the first one.
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((rec) => (
                  <tr key={rec.id}>
                    {tableColumnsWithPrefix.map((f) => (
                      <td key={f.name}>{renderCellValue(rec, f)}</td>
                    ))}
                    <td>
                      <button
                        type="button"
                        className={tableStyles.btnView}
                        onClick={() => handleViewRecord(rec)}
                        title="View"
                      >
                        <Icon name="view" alt="View" />
                      </button>
                    </td>
                    <td className={tableStyles.colActions}>
                      <span className={tableStyles.actionGroup}>
                        <button
                          type="button"
                          className={tableStyles.btnIconEdit}
                          onClick={() => openEdit(rec)}
                          title="Edit"
                        >
                          <Icon name="edit" alt="Edit" />
                        </button>
                        <button
                          type="button"
                          className={tableStyles.btnIconDelete}
                          onClick={() => handleDelete(rec.id)}
                          title="Delete"
                        >
                          <Icon name="delete" alt="Delete" />
                        </button>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {!loading && visibleRecords.length > 0 && (
          <div className={tableStyles.footer}>
            <div className={tableStyles.rowsSelect}>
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
            <div className={tableStyles.pagination}>
              <button
                type="button"
                className={tableStyles.pageBtn}
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                ‹
              </button>
              {pageNumbers.map((p, i) =>
                p === "..." ? (
                  <span key={`dots-${i}`} className={tableStyles.pageDots}>
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    className={`${tableStyles.pageBtn} ${currentPage === p ? tableStyles.active : ""}`}
                    onClick={() => setCurrentPage(p)}
                  >
                    {p}
                  </button>
                ),
              )}
              <button
                type="button"
                className={tableStyles.pageBtn}
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                ›
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── View record modal ── */}
      {showViewModal && selectedRecord && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 600 }}>
            <div
              className={`modal-header ${tableStyles.viewModalHeader}`}
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 18px",
              }}
            >
              <h3 style={{ margin: 0 }}>{title}</h3>
              <div
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <button
                  type="button"
                  className={adminStyles.btnPdfIcon}
                  onClick={() => downloadRecordPdf(selectedRecord)}
                  title="generate pdf report"
                  aria-label="generate pdf report"
                  style={{ color: "#fff" }}
                >
                  <i className="bi bi-filetype-pdf" aria-hidden />
                </button>
                <button
                  type="button"
                  className="modal-close"
                  onClick={() => setShowViewModal(false)}
                  aria-label="Close"
                  style={{
                    ...S.modalHeaderBtn,
                    fontSize: "22px",
                    padding: "2px 6px",
                  }}
                >
                  ×
                </button>
              </div>
            </div>

            <div
              style={{
                marginBottom: "16px",
                fontWeight: "600",
                fontSize: "14px",
                color: "#111827",
                textAlign: "center",
                marginTop: "16px",
              }}
            >
              Details
            </div>

            <div className="modal-body modal-body--view">
              <div style={{ display: "flex", gap: "20px" }}>
                {hasField("photo") &&
                  getFieldValue(selectedRecord, "photo") && (
                    <div style={{ flexShrink: 0 }}>
                      <img
                        src={resolvedViewPhotoUrl}
                        alt="Profile"
                        style={{
                          width: "120px",
                          height: "120px",
                          borderRadius: "8px",
                          objectFit: "cover",
                          border: "2px solid #e5e7eb",
                        }}
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    </div>
                  )}
                <div style={{ flex: 1, display: "grid", gap: "8px" }}>
                  {realFields
                    .filter(
                      (f) =>
                        f.name !== "photo" &&
                        !(
                          endpoint === "event-prep" &&
                          (f.name === "assignee" || f.name === "action")
                        ),
                    )
                    .map((field) => (
                      <div
                        key={field.name}
                        style={{ display: "flex", alignItems: "center" }}
                      >
                        <label style={S.viewLabel}>{field.label}:</label>
                        <div style={S.viewValue}>{renderViewValue(field)}</div>
                      </div>
                    ))}

                  {endpoint === "event-prep" && (
                    <div
                      style={{
                        marginTop: "12px",
                        paddingTop: "12px",
                        borderTop: "1px solid #e5e7eb",
                      }}
                    >
                      <label
                        style={{
                          fontWeight: "600",
                          color: "#374151",
                          fontSize: "14px",
                          display: "block",
                          marginBottom: "8px",
                        }}
                      >
                        Assignees & Actions:
                      </label>
                      {(() => {
                        const assignees = normalizeCommaList(
                          getFieldValue(selectedRecord, "assignee"),
                        );
                        const actions = normalizeCommaList(
                          getFieldValue(selectedRecord, "action"),
                        );
                        const cell = (label, content, extra) => (
                          <div style={{ flex: 1 }}>
                            <label
                              style={{
                                fontWeight: "500",
                                color: "#6b7280",
                                fontSize: "12px",
                                display: "block",
                                marginBottom: "4px",
                              }}
                            >
                              {label}
                            </label>
                            <p
                              style={{
                                margin: 0,
                                color: "#000000",
                                fontSize: "13px",
                                fontWeight: "400",
                                ...extra,
                              }}
                            >
                              {content || "—"}
                            </p>
                          </div>
                        );
                        return assignees.map((assignee, idx) => (
                          <div
                            key={idx}
                            style={{
                              backgroundColor: "#f9fafb",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              marginBottom: "8px",
                              border: "1px solid #e5e7eb",
                            }}
                          >
                            <div style={{ display: "flex", gap: "16px" }}>
                              {cell(
                                `Assignee ${idx + 1}:`,
                                formatViewValue(assignee),
                              )}
                              {cell(
                                `Action ${idx + 1}:`,
                                formatViewValue(actions[idx]),
                                {
                                  whiteSpace: "pre-wrap",
                                },
                              )}
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div
              className="modal-footer"
              style={{
                display: "flex",
                gap: "12px",
                justifyContent: "center",
              }}
            >
              <button
                className="btn btn-primary"
                onClick={() => {
                  setShowViewModal(false);
                  openEdit(selectedRecord);
                }}
                style={{
                  backgroundColor: "transparent",
                  borderColor: "#2D3E50",
                  color: "#2D3E50",
                }}
              >
                Edit
              </button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  setShowViewModal(false);
                  handleDelete(selectedRecord.id);
                }}
                style={{ backgroundColor: "#2D3E50", borderColor: "#2D3E50" }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Bible API Fetcher Modal ── */}
      {showBibleFetcher && (
        <BibleApiFetcher
          onVerseSelect={handleVerseSelect}
          onClose={closeBibleFetcher}
        />
      )}

      {/* ── Dynamic Custom Filter Modal ── */}
      {showFilterModal && (
        <div
          className="modal-overlay"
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
            <div
              style={{
                background: "#2D3E50",
                padding: "16px 24px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                color: "white",
                ...S.fontInter,
              }}
            >
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>
                {title} Filter
              </h3>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                style={S.modalHeaderBtn}
              >
                ×
              </button>
            </div>

            <div
              style={{
                padding: "24px 24px 16px 24px",
                maxHeight: "calc(100vh - 200px)",
                overflowY: "auto",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "16px 20px",
                ...S.fontInter,
              }}
            >
              {fields.some((f) => f.type === "date") &&
                [
                  ["startDate", "Start Date"],
                  ["endDate", "End Date"],
                ].map(([key, label]) => (
                  <FilterField key={key} label={label} icon={dateIcon}>
                    <input
                      type="date"
                      value={tempFilters[key] || ""}
                      onChange={setTemp(key)}
                      style={S.filterInput}
                    />
                  </FilterField>
                ))}

              {endpoint === "offerings" &&
                [
                  ["minAmount", "Min Amount", "0"],
                  ["maxAmount", "Max Amount", "9999999"],
                ].map(([key, label, ph]) => (
                  <FilterField key={key} label={label} icon={hashIcon}>
                    <input
                      type="number"
                      placeholder={ph}
                      value={tempFilters[key] || ""}
                      onChange={setTemp(key)}
                      style={S.filterInput}
                    />
                  </FilterField>
                ))}

              {realFields
                .filter(
                  (f) =>
                    !["file", "date"].includes(f.type) &&
                    f.name !== "photo" &&
                    f.name !== "signature" &&
                    !(endpoint === "offerings" && f.name === "amount"),
                )
                .map((field) => {
                  const isNumber = field.type === "number";
                  const isSelect = field.type === "select";
                  const isCheckbox = field.type === "checkbox";
                  const lower = field.name.toLowerCase();
                  const isUserIcon = [
                    "total",
                    "male",
                    "female",
                    "children",
                    "member",
                    "minister",
                    "went",
                    "name",
                    "by",
                  ].some((k) => lower.includes(k));
                  const plain = !isSelect && !isCheckbox;

                  let icon = null;
                  if (plain && isUserIcon)
                    icon = <i className="bi bi-person" style={S.filterIcon} />;
                  else if (plain && isNumber) icon = hashIcon;
                  else if (plain)
                    icon = (
                      <Icon
                        name="edit"
                        alt="Edit"
                        style={{
                          position: "absolute",
                          left: 14,
                          width: 15,
                          height: 15,
                        }}
                      />
                    );

                  const options = isSelect
                    ? (field.options || []).map((opt) => [
                        opt.value ?? opt,
                        opt.label ?? opt,
                      ])
                    : [
                        ["true", "Yes"],
                        ["false", "No"],
                      ];

                  return (
                    <FilterField
                      key={field.name}
                      label={field.label}
                      icon={icon}
                      span={field.fullWidth ? 2 : 1}
                    >
                      {isSelect || isCheckbox ? (
                        <select
                          value={tempFilters[field.name] || ""}
                          onChange={setTemp(field.name)}
                          style={S.filterSelect}
                        >
                          <option value="">All</option>
                          {options.map(([val, label]) => (
                            <option key={val} value={val}>
                              {label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={isNumber ? "number" : "text"}
                          placeholder={
                            isNumber ? "0" : `Filter by ${field.label}...`
                          }
                          value={tempFilters[field.name] || ""}
                          onChange={setTemp(field.name)}
                          style={S.filterInput}
                        />
                      )}
                    </FilterField>
                  );
                })}
            </div>

            <div
              style={{
                padding: "16px 24px 24px 24px",
                display: "flex",
                justifyContent: "flex-end",
                gap: 12,
                background: "white",
                borderBottomLeftRadius: 12,
                borderBottomRightRadius: 12,
                ...S.fontInter,
              }}
            >
              {[
                {
                  label: "Reset",
                  onClick: handleClearFilters,
                  border: "#2D3E50",
                  color: "#2D3E50",
                  hover: "#F1F5F9",
                },
                {
                  label: "Cancel",
                  onClick: () => setShowFilterModal(false),
                  border: "#CBD5E1",
                  color: "#475569",
                  hover: "#F8FAFC",
                },
              ].map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={b.onClick}
                  style={{
                    background: "white",
                    border: `1.5px solid ${b.border}`,
                    color: b.color,
                    fontWeight: 600,
                    fontSize: 14,
                    padding: "10px 20px",
                    borderRadius: 8,
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = b.hover)
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "white")
                  }
                >
                  {b.label}
                </button>
              ))}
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
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background = "#1E293B")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "#2D3E50")
                }
              >
                Apply Filter
              </button>
            </div>
          </div>
        </div>
      )}
      {loading && <LoadingOverlay message="Loading records…" />}
    </div>
  );
}

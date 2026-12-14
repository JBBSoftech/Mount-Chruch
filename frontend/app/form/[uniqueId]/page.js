"use client";
import { useState, useEffect } from "react";
import { useParams, useSearchParams } from "next/navigation";
import api from "../../../lib/api";
import DatePicker from "../../../components/DatePicker";
import { useActionModal } from "../../../context/ActionModalContext";
import "../../../styles/ViaLink.css";
import styles from "../../../styles/form-uniqueId.module.css";

// ─── Image validation constants ───
const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/jpg"];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMAGE_SIZE_LABEL = "5MB";

const toTitleCase = (value) =>
  value
    .replace(/[^A-Za-z ]/g, "")
    .toLowerCase()
    .replace(/\b[a-z]/g, (char) => char.toUpperCase());

const EMPTY = {
  familyId: "",
  memberType: "REGULAR",
  title: "",
  firstName: "",
  lastName: "",
  fatherName: "",
  relationship: "",
  gender: "MALE",
  status: "MARRIED",
  dob: "",
  age: "",
  dateOfWedding: "",
  marriedYears: "",
  dateOfBaptism: "",
  baptizedYears: "",
  contactNo: "",
  whatsappNo: "",
  doorNoBuilding: "",
  street: "",
  area: "",
  areaCode: "",
  taluk: "",
  pincode: "",
  educationType: "",
  currentLevel: "",
  educationYearLevel: "",
  courseDuration: "",
  occupation: "",
  businessProfession: "",
  jobTitle: "",
  companyName: "",
  officeAddress: "",
  workStatus: "",
  memberPhoto: "",
  aadharNo: "",
  panNo: "",
};

/* ─── SVG Icons ─────────────────────────────────────── */
const IconUser = () => (
  <svg
    className="vl-section-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);
const IconCalendar = () => (
  <svg
    className="vl-section-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);
const IconPhone = () => (
  <svg
    className="vl-section-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.57 3.3a2 2 0 0 1 1.99-2.18h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 8.93a16 16 0 0 0 6.16 6.16l.87-.87a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);
const IconCamera = () => (
  <svg
    className="vl-section-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
    <circle cx="12" cy="13" r="4" />
  </svg>
);
const IconUploadCloud = () => (
  <svg
    className="vl-dropzone-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="16 16 12 12 8 16" />
    <line x1="12" y1="12" x2="12" y2="21" />
    <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
  </svg>
);
const IconImage = () => (
  <svg
    className={styles.iconImage}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" />
    <polyline points="21 15 16 10 5 21" />
  </svg>
);
const IconArrow = () => (
  <svg
    className={styles.iconArrow}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

/* ─── Country options (shared) ───────────────────── */
const COUNTRIES = [
  { code: "IN", label: "India +91", digits: 10 },
  { code: "US", label: "USA +1", digits: 10 },
  { code: "GB", label: "UK +44", digits: 10 },
  { code: "AU", label: "Australia +61", digits: 9 },
  { code: "JP", label: "Japan +81", digits: 10 },
  { code: "DE", label: "Germany +49", digits: 10 },
  { code: "FR", label: "France +33", digits: 9 },
  { code: "CN", label: "China +86", digits: 11 },
  { code: "AE", label: "UAE +971", digits: 9 },
  { code: "SA", label: "Saudi +966", digits: 9 },
  { code: "SG", label: "Singapore +65", digits: 8 },
  { code: "MY", label: "Malaysia +60", digits: 10 },
  { code: "LK", label: "Sri Lanka +94", digits: 9 },
  { code: "PK", label: "Pakistan +92", digits: 10 },
  { code: "BD", label: "Bangladesh +880", digits: 10 },
];

/* ─── Helpers ─────────────────────────────────────── */
const parseDate = (dateStr) => {
  if (!dateStr) return null;
  // Handle DD-MM-YYYY format
  if (typeof dateStr === "string" && dateStr.includes("-")) {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      const part1 = parseInt(parts[0], 10);
      const part2 = parseInt(parts[1], 10);
      const part3 = parseInt(parts[2], 10);

      // If first part is > 31, it's likely YYYY-MM-DD format
      // If third part is > 31 and first part is <= 31, it's DD-MM-YYYY format
      if (part1 > 31) {
        // YYYY-MM-DD format
        return new Date(part1, part2 - 1, part3);
      } else if (part3 > 31) {
        // DD-MM-YYYY format
        return new Date(part3, part2 - 1, part1);
      } else {
        // Ambiguous, assume DD-MM-YYYY (common in India)
        return new Date(part3, part2 - 1, part1);
      }
    }
  }
  const date = new Date(dateStr);
  return isNaN(date.getTime()) ? null : date;
};

const calcAge = (dob) => {
  if (!dob) return "---";
  const today = new Date();
  const birthDate = parseDate(dob);
  if (!birthDate || isNaN(birthDate.getTime())) return "---";
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }
  return age + " yrs";
};
const calcYears = (date) => {
  if (!date) return "---";
  const today = new Date();
  const eventDate = parseDate(date);
  if (!eventDate || isNaN(eventDate.getTime())) return "---";
  let years = today.getFullYear() - eventDate.getFullYear();
  const monthDiff = today.getMonth() - eventDate.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < eventDate.getDate())
  ) {
    years--;
  }
  return years + " yr" + (years !== 1 ? "s" : "");
};

/* ═══════════════════════════════════════════════════
   Main Component
══════════════════════════════════════════════════════ */
export default function SharedMemberForm({ params }) {
  const searchParams = useSearchParams();
  const familyId = searchParams?.get("familyId");
  const { showSuccess } = useActionModal();
  const [form, setForm] = useState(EMPTY);
  const [families, setFamilies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [contactCountry, setContactCountry] = useState("IN");
  const [whatsappCountry, setWhatsappCountry] = useState("IN");
  const [sameAsPhone, setSameAsPhone] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [memberPhotoError, setMemberPhotoError] = useState("");

  useEffect(() => {
    const churchId = params.uniqueId;
    console.debug("Form initialization:", { churchId, familyId });
    api
      .get("/families/public", { params: { churchId, familyId } })
      .then((f) => {
        console.debug("Families loaded:", f.data.length);
        setFamilies(f.data);
        if (f.data.length > 0)
          setForm((p) => ({ ...p, familyId: f.data[0].id }));
      })
      .catch(() => {
        setMsg({ type: "danger", text: "Failed to load families" });
      })
      .finally(() => setLoading(false));
  }, [params.uniqueId, familyId]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  /* "Same as Phone" toggle */
  const handleSameAsPhone = (checked) => {
    setSameAsPhone(checked);
    if (checked) {
      setWhatsappCountry(contactCountry);
      set("whatsappNo", form.contactNo);
    }
  };

  /* Photo upload handler */
  const handlePhotoChange = (e) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;

    const reject = (text) => {
      setMemberPhotoError(text);
      set("memberPhoto", "");
      setPhotoPreview(null);
      input.value = ""; // lets the user pick the same file again
    };

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return reject("Only PNG and JPG images are allowed.");
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      const mb = (file.size / 1024 / 1024).toFixed(1);
      return reject(
        `This photo is ${mb} MB. Photo must be under ${MAX_IMAGE_SIZE_LABEL}.`,
      );
    }

    setMemberPhotoError("");
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPhotoPreview(ev.target.result);
      set("memberPhoto", ev.target.result);
    };
    reader.readAsDataURL(file);
  };
  /* Phone handler that also syncs WhatsApp if "same" checked */
  const handleContactChange = (val) => {
    set("contactNo", val);
    if (sameAsPhone) set("whatsappNo", val);
  };

  /* ── Save / Submit ─────────────────────────────── */
  const save = async () => {
    if (!form.firstName)
      return setMsg({ type: "danger", text: "First name required" });
    if (!form.familyId)
      return setMsg({ type: "danger", text: "Please select a family" });

    setSaving(true);
    try {
      const memberData = { ...form };
      const today = new Date();

      // Convert dates to proper Date objects before processing
      if (memberData.dob) {
        const bd = parseDate(memberData.dob);
        if (bd && !isNaN(bd.getTime())) {
          let a = today.getFullYear() - bd.getFullYear();
          const m = today.getMonth() - bd.getMonth();
          if (m < 0 || (m === 0 && today.getDate() < bd.getDate())) a--;
          memberData.age = a;
          memberData.dob = bd.toISOString();
        } else {
          delete memberData.dob;
        }
      }
      if (memberData.dateOfWedding) {
        const wd = parseDate(memberData.dateOfWedding);
        if (wd && !isNaN(wd.getTime())) {
          let y = today.getFullYear() - wd.getFullYear();
          const m = today.getMonth() - wd.getMonth();
          if (m < 0 || (m === 0 && today.getDate() < wd.getDate())) y--;
          memberData.marriedYears = y;
          memberData.dateOfWedding = wd.toISOString();
        } else {
          delete memberData.dateOfWedding;
        }
      }
      if (memberData.dateOfBaptism) {
        const bd = parseDate(memberData.dateOfBaptism);
        if (bd && !isNaN(bd.getTime())) {
          let y = today.getFullYear() - bd.getFullYear();
          const m = today.getMonth() - bd.getMonth();
          if (m < 0 || (m === 0 && today.getDate() < bd.getDate())) y--;
          memberData.baptizedYears = y;
          memberData.dateOfBaptism = bd.toISOString();
        } else {
          delete memberData.dateOfBaptism;
        }
      }

      const optionalFields = [
        "title",
        "dob",
        "age",
        "dateOfWedding",
        "marriedYears",
        "dateOfBaptism",
        "baptizedYears",
        "doorNoBuilding",
        "street",
        "area",
        "areaCode",
        "taluk",
        "pincode",
        "educationType",
        "currentLevel",
        "educationYearLevel",
        "courseDuration",
        "occupation",
        "businessProfession",
        "jobTitle",
        "companyName",
        "officeAddress",
        "workStatus",
        "memberPhoto",
      ];
      optionalFields.forEach((f) => {
        if (memberData[f] === "" || memberData[f] === undefined)
          memberData[f] = null;
      });

      if (
        memberData.courseDuration !== null &&
        memberData.courseDuration !== undefined
      ) {
        const n = Number(memberData.courseDuration);
        memberData.courseDuration = Number.isFinite(n) ? n : null;
      }
      if (
        memberData.educationYearLevel !== null &&
        memberData.educationYearLevel !== undefined
      ) {
        const n = Number(memberData.educationYearLevel);
        memberData.educationYearLevel = Number.isFinite(n) ? n : null;
      }
      if (memberData.status !== "MARRIED" || !memberData.dateOfWedding)
        memberData.dateOfWedding = null;

      await api.post("/members/public", memberData);
      setSubmitted(true);
      showSuccess({
        title: "Submission Successful",
        message: "Your changes have been submitted successfully.",
      });
      setMsg({
        type: "success",
        text: "Member registration submitted successfully!",
      });
      setTimeout(() => setMsg(null), 5000);
    } catch (err) {
      const status = err.response?.status;
      let text;
      if (status === 413) {
        text = `Your photo is too large to submit. Please choose an image under ${MAX_IMAGE_SIZE_LABEL}.`;
      } else if (!err.response) {
        text = "Network problem. Please check your connection and try again.";
      } else {
        text = err.response.data?.message || "Failed to submit registration";
      }
      setMsg({ type: "danger", text });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    setSaving(false);
  };

  /* ── Submitted Screen ──────────────────────────── */
  if (submitted) {
    return (
      <div className="vl-success-screen">
        <div className="vl-success-card">
          <div className="vl-success-icon">✅</div>
          <h2 className="vl-success-title">Registration Submitted!</h2>
          <p className="vl-success-text">
            Thank you for registering as a member. Your information has been
            submitted successfully.
          </p>
        </div>
      </div>
    );
  }

  /* ── Render ────────────────────────────────────── */
  return (
    <div className="vl-page">
      <div className="vl-form-container">
        {/* Page Header */}
        <div className="vl-page-header">
          <h1 className="vl-page-title">Member Registration Form</h1>
          <p className="vl-page-subtitle">
            Please fill out the form below to register as a church member
          </p>
        </div>

        {msg && (
          <div className={`vl-alert vl-alert--${msg.type}`}>{msg.text}</div>
        )}

        {/* ══ 1. Personal Information ══════════════════ */}
        <div className="vl-card">
          <div className="vl-section-heading">
            <IconUser />
            Personal Information
          </div>
          <div className="vl-card-body">
            <div className="vl-grid vl-grid--2">
              {/* Family */}
              <div className="vl-form-group">
                <label className="vl-label vl-label--required">Family ID</label>
                {familyId ? (
                  <>
                    <input
                      type="text"
                      className="vl-input"
                      value={
                        families.length > 0
                          ? `${families[0].familyIdNo} - ${families[0].headName}`
                          : ""
                      }
                      disabled
                      style={{
                        backgroundColor: "#F1F5F9",
                        cursor: "not-allowed",
                        color: "#1E293B",
                      }}
                    />
                    <span className="vl-hint">
                      Family pre-selected from via link
                    </span>
                  </>
                ) : (
                  <>
                    <select
                      className="vl-select"
                      value={form.familyId || ""}
                      onChange={(e) => set("familyId", e.target.value)}
                    >
                      <option value="">--- Select Family ---</option>
                      {families.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.familyIdNo} - {f.headName}
                        </option>
                      ))}
                    </select>
                    <span className="vl-hint">
                      Select an existing family to join
                    </span>
                  </>
                )}
              </div>

              {/* Member Type */}
              <div className="vl-form-group">
                <label className="vl-label">Member Type</label>
                <div className="vl-radio-group">
                  {[
                    { val: "REGULAR", label: "Regular" },
                    { val: "SPECIAL", label: "Special Guest" },
                    { val: "GUEST", label: "Guest" },
                  ].map((opt) => (
                    <label className="vl-radio-label" key={opt.val}>
                      <input
                        type="radio"
                        name="memberType"
                        value={opt.val}
                        checked={form.memberType === opt.val}
                        onChange={() => set("memberType", opt.val)}
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div className="vl-form-group">
                <label className="vl-label">Title</label>
                <div className="vl-radio-group">
                  {["Mr", "Mrs", "Ms", "Baby"].map((t) => (
                    <label className="vl-radio-label" key={t}>
                      <input
                        type="radio"
                        name="title"
                        value={t + "."}
                        checked={form.title === t + "."}
                        onChange={() => set("title", t + ".")}
                      />
                      {t}
                    </label>
                  ))}
                </div>
              </div>

              {/* Gender */}
              <div className="vl-form-group">
                <label className="vl-label">Gender</label>
                <div className="vl-radio-group">
                  {[
                    { val: "MALE", label: "Male" },
                    { val: "FEMALE", label: "Female" },
                  ].map((opt) => (
                    <label className="vl-radio-label" key={opt.val}>
                      <input
                        type="radio"
                        name="gender"
                        value={opt.val}
                        checked={form.gender === opt.val}
                        onChange={() => set("gender", opt.val)}
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </div>

              {/* First Name */}
              <div className="vl-form-group">
                <label className="vl-label vl-label--required">
                  First Name
                </label>
                <input
                  className="vl-input"
                  value={form.firstName}
                  placeholder="Enter first name"
                  onChange={(e) =>
                    set("firstName", toTitleCase(e.target.value))
                  }
                />
              </div>

              {/* Last Name */}
              <div className="vl-form-group">
                <label className="vl-label">Last Name</label>
                <input
                  className="vl-input"
                  value={form.lastName}
                  placeholder="Enter last name"
                  onChange={(e) => set("lastName", toTitleCase(e.target.value))}
                />
              </div>
              {/* Father Name */}
              <div className="vl-form-group">
                <label className="vl-label">Father Name</label>
                <input
                  className="vl-input"
                  value={form.fatherName}
                  placeholder="Enter father name"
                  onChange={(e) =>
                    set("fatherName", toTitleCase(e.target.value))
                  }
                />
              </div>
              {/* Relationship */}
              <div className="vl-form-group">
                <label className="vl-label">
                  Relationship With Family Head
                </label>
                <select
                  className="vl-select"
                  value={form.relationship}
                  onChange={(e) => set("relationship", e.target.value)}
                >
                  <option value="">Enter Relationship</option>
                  {[
                    "Head",
                    "Spouse",
                    "Son",
                    "Daughter",
                    "Father",
                    "Mother",
                    "Brother",
                    "Sister",
                    "Grandfather",
                    "Grandmother",
                    "Other",
                  ].map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div className="vl-form-group vl-col-span-2">
                <label className="vl-label">Status</label>
                <div className="vl-radio-group">
                  {[
                    { val: "MARRIED", label: "Married" },
                    { val: "CHILDREN", label: "Children" },
                    { val: "YOUTH", label: "Youth" },
                    { val: "BABY", label: "Baby" },
                    { val: "WIDOW", label: "Widow" },
                    { val: "DIVORCED", label: "Divorced" },
                  ].map((opt) => (
                    <label className="vl-radio-label" key={opt.val}>
                      <input
                        type="radio"
                        name="status"
                        value={opt.val}
                        checked={form.status === opt.val}
                        onChange={() => {
                          set("status", opt.val);
                          if (opt.val !== "MARRIED") set("dateOfWedding", "");
                        }}
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ══ 2. Important Dates ═══════════════════════ */}
        <div className="vl-card">
          <div className="vl-section-heading">
            <IconCalendar />
            Important Dates
          </div>
          <div className="vl-card-body">
            <div className="vl-dates-grid">
              {/* Date of Birth */}
              <div className="vl-form-group">
                <label className="vl-label">Date of Birth</label>
                <DatePicker value={form.dob} onChange={(v) => set("dob", v)} />
                {form.dob && (
                  <span className="vl-date-calc">Age: {calcAge(form.dob)}</span>
                )}
              </div>

              {/* Marriage Date */}
              <div className="vl-form-group">
                <label className="vl-label">Marriage Date</label>
                <DatePicker
                  value={form.dateOfWedding}
                  onChange={(v) => set("dateOfWedding", v)}
                  disabled={form.status !== "MARRIED"}
                />
                {form.dateOfWedding && (
                  <span className="vl-date-calc">
                    Married: {calcYears(form.dateOfWedding)}
                  </span>
                )}
              </div>

              {/* Baptism Date */}
              <div className="vl-form-group">
                <label className="vl-label">Baptism Date</label>
                <DatePicker
                  value={form.dateOfBaptism}
                  onChange={(v) => set("dateOfBaptism", v)}
                />
                {form.dateOfBaptism && (
                  <span className="vl-date-calc">
                    Baptised: {calcYears(form.dateOfBaptism)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ══ 3. Contact Information ═══════════════════ */}
        <div className="vl-card">
          <div className="vl-section-heading">
            <IconPhone />
            Contact Information
          </div>
          <div className="vl-card-body">
            <div className="vl-grid vl-grid--2">
              {/* Phone */}
              <div className="vl-form-group">
                <label className="vl-label">Phone Number</label>
                <div className="vl-phone-row">
                  <select
                    className="vl-select"
                    value={contactCountry}
                    onChange={(e) => {
                      setContactCountry(e.target.value);
                      set("contactNo", "");
                      if (sameAsPhone) set("whatsappNo", "");
                    }}
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    className="vl-input"
                    value={form.contactNo}
                    placeholder="(000) 000-0000"
                    onChange={(e) => {
                      const maxD =
                        COUNTRIES.find((c) => c.code === contactCountry)
                          ?.digits || 10;
                      const val = e.target.value
                        .replace(/\D/g, "")
                        .slice(0, maxD);
                      handleContactChange(val);
                    }}
                  />
                </div>
              </div>

              {/* WhatsApp */}
              <div className="vl-form-group">
                <label className="vl-label">WhatsApp Number</label>
                <div className="vl-phone-row">
                  <select
                    className="vl-select"
                    value={whatsappCountry}
                    disabled={sameAsPhone}
                    onChange={(e) => {
                      setWhatsappCountry(e.target.value);
                      set("whatsappNo", "");
                    }}
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    className="vl-input"
                    value={form.whatsappNo}
                    placeholder="(000) 000-0000"
                    disabled={sameAsPhone}
                    onChange={(e) => {
                      const maxD =
                        COUNTRIES.find((c) => c.code === whatsappCountry)
                          ?.digits || 10;
                      const val = e.target.value
                        .replace(/\D/g, "")
                        .slice(0, maxD);
                      set("whatsappNo", val);
                    }}
                  />
                </div>
                <label className="vl-checkbox-label">
                  <input
                    type="checkbox"
                    checked={sameAsPhone}
                    onChange={(e) => handleSameAsPhone(e.target.checked)}
                  />
                  Same as Phone Number
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* ══ 4. Address ═══════════════════════════════ */}
        <div className="vl-card">
          <div className="vl-section-heading">
            <svg
              className="vl-section-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            Address Details
          </div>
          <div className="vl-card-body">
            <div className="vl-grid vl-grid--2">
              <div className="vl-form-group">
                <label className="vl-label">Door No / Building Name</label>
                <input
                  className="vl-input"
                  value={form.doorNoBuilding || ""}
                  onChange={(e) => set("doorNoBuilding", e.target.value)}
                  placeholder="e.g., 123/A, ABC Apartment"
                />
              </div>
              <div className="vl-form-group">
                <label className="vl-label">Street</label>
                <input
                  className="vl-input"
                  value={form.street}
                  onChange={(e) => set("street", e.target.value)}
                />
              </div>
              <div className="vl-form-group">
                <label className="vl-label">Area</label>
                <input
                  className="vl-input"
                  value={form.area}
                  onChange={(e) => set("area", e.target.value)}
                />
              </div>
              <div className="vl-form-group">
                <label className="vl-label">Area Code No.</label>
                <input
                  className="vl-input"
                  value={form.areaCode}
                  onChange={(e) => set("areaCode", e.target.value)}
                />
              </div>
              <div className="vl-form-group">
                <label className="vl-label">Taluk</label>
                <input
                  className="vl-input"
                  value={form.taluk}
                  onChange={(e) => set("taluk", e.target.value)}
                />
              </div>
              <div className="vl-form-group">
                <label className="vl-label">Pincode</label>
                <input
                  className="vl-input"
                  value={form.pincode}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  onChange={(e) =>
                    set(
                      "pincode",
                      e.target.value.replace(/\D/g, "").slice(0, 6),
                    )
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* ══ 5. Education ═════════════════════════════ */}
        <div className="vl-card">
          <div className="vl-section-heading">
            <svg
              className="vl-section-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
            Education Details
          </div>
          <div className="vl-card-body">
            <div className="vl-grid vl-grid--2">
              <div className="vl-form-group">
                <label className="vl-label">Education Type</label>
                <select
                  className="vl-select"
                  value={form.educationType || ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    set("educationType", v);
                    set("currentLevel", "");
                    if (v === "School") {
                      set("courseDuration", "");
                      set("educationYearLevel", "");
                    }
                  }}
                >
                  <option value="">— Select —</option>
                  <option value="School">School</option>
                  <option value="Diploma">Diploma</option>
                  <option value="College">College</option>
                </select>
              </div>
              <div className="vl-form-group">
                <label className="vl-label">
                  {form.educationType === "School"
                    ? "Current Level (1–12 Standard)"
                    : form.educationType === "Diploma"
                      ? "Course Name"
                      : form.educationType === "College"
                        ? "Degree Name"
                        : "Current Level"}
                </label>
                <input
                  className="vl-input"
                  value={form.currentLevel || ""}
                  onChange={(e) => set("currentLevel", e.target.value)}
                  placeholder={
                    form.educationType === "School"
                      ? "e.g. 1st Standard"
                      : form.educationType === "Diploma"
                        ? "e.g. Diploma in Engineering"
                        : form.educationType === "College"
                          ? "e.g. B.Sc Computer Science"
                          : ""
                  }
                />
              </div>
              {(form.educationType === "Diploma" ||
                form.educationType === "College") && (
                <div className="vl-form-group">
                  <label className="vl-label">Current Year / Level</label>
                  <input
                    type="number"
                    className="vl-input"
                    value={form.educationYearLevel || ""}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === "" || value === "-") {
                        set("educationYearLevel", value);
                      } else {
                        const numValue = Number(value);
                        if (numValue >= 0) {
                          set("educationYearLevel", value);
                        }
                      }
                    }}
                    placeholder="e.g. 2"
                    min={1}
                  />
                </div>
              )}
              {(form.educationType === "Diploma" ||
                form.educationType === "College") && (
                <div className="vl-form-group">
                  <label className="vl-label">Course Duration (Years)</label>
                  <input
                    type="number"
                    className="vl-input"
                    value={form.courseDuration || ""}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === "" || value === "-") {
                        set("courseDuration", value);
                      } else {
                        const numValue = Number(value);
                        if (numValue >= 0) {
                          set("courseDuration", value);
                        }
                      }
                    }}
                    placeholder="e.g. 4"
                    min={1}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ══ 6. Occupation ════════════════════════════ */}
        <div className="vl-card">
          <div className="vl-section-heading">
            <svg
              className="vl-section-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
            </svg>
            Occupation Details
          </div>
          <div className="vl-card-body">
            <div className="vl-grid vl-grid--2">
              <div className="vl-form-group">
                <label className="vl-label">Occupation</label>
                <select
                  className="vl-select"
                  value={form.occupation}
                  onChange={(e) => set("occupation", e.target.value)}
                >
                  <option value="">--- Select ---</option>
                  <option value="BUSINESS">Business</option>
                  <option value="WORK">Work (Job)</option>
                  <option value="STUDENT">Student</option>
                  <option value="DROPOUT">Drop Out</option>
                  <option value="HOMEMAKER">Homemaker</option>
                  <option value="UNEMPLOYED">Unemployed</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              {form.occupation !== "STUDENT" &&
                form.occupation !== "DROPOUT" &&
                form.occupation !== "UNEMPLOYED" && (
                  <div className="vl-form-group">
                    <label className="vl-label">Work Status</label>
                    <select
                      className="vl-select"
                      value={form.workStatus}
                      onChange={(e) => set("workStatus", e.target.value)}
                    >
                      <option value="">--- Select ---</option>
                      <option value="FULL_TIME">Full Time</option>
                      <option value="PART_TIME">Part Time</option>
                      <option value="SELF_EMPLOYED">Self Employed</option>
                      <option value="RETIRED">Retired</option>
                    </select>
                  </div>
                )}
              {form.occupation === "BUSINESS" && (
                <div className="vl-form-group vl-col-span-2">
                  <label className="vl-label">Business Profession / Type</label>
                  <input
                    className="vl-input"
                    value={form.businessProfession}
                    onChange={(e) => set("businessProfession", e.target.value)}
                  />
                </div>
              )}
              {form.occupation === "WORK" && (
                <div className="vl-form-group vl-col-span-2">
                  <label className="vl-label">Job Title</label>
                  <input
                    className="vl-input"
                    value={form.jobTitle}
                    onChange={(e) => set("jobTitle", e.target.value)}
                  />
                </div>
              )}
              {(form.occupation === "BUSINESS" ||
                form.occupation === "WORK") && (
                <>
                  <div className="vl-form-group">
                    <label className="vl-label">Company / Business Name</label>
                    <input
                      className="vl-input"
                      value={form.companyName}
                      onChange={(e) => set("companyName", e.target.value)}
                    />
                  </div>
                  <div className="vl-form-group vl-col-span-2">
                    <label className="vl-label">Office Address</label>
                    <textarea
                      className="vl-textarea"
                      value={form.officeAddress}
                      onChange={(e) => set("officeAddress", e.target.value)}
                      rows={2}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ══ 7. Member Photo ═════════════════════════ */}
        <div className="vl-card">
          <div className="vl-section-heading">
            <IconCamera />
            Member Photo
          </div>
          <div className="vl-card-body">
            <div className="vl-photo-grid">
              {/* Dropzone */}
              <label className="vl-dropzone" htmlFor="vl-photo-input">
                <IconUploadCloud />
                <span className="vl-dropzone-title">Upload Member Photo</span>
                <span className="vl-dropzone-sub">
                  Drag and drop your file here or click to browse
                </span>
                <span className="vl-dropzone-sub">
                  JPG or PNG (must be under {MAX_IMAGE_SIZE_LABEL})
                </span>
                <input
                  id="vl-photo-input"
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handlePhotoChange}
                />
              </label>

              {/* Preview */}
              <div className="vl-photo-preview">
                {photoPreview ? (
                  <img src={photoPreview} alt="Member preview" />
                ) : (
                  <div className="vl-photo-preview-placeholder">
                    <span className="vl-photo-preview-label"></span>
                    <IconImage />
                    <span className="vl-photo-preview-sublabel">PREVIEW</span>
                  </div>
                )}
              </div>
            </div>

            {memberPhotoError && (
              <div style={{ color: "#ef4444", fontSize: 13, marginTop: 8 }}>
                {memberPhotoError}
              </div>
            )}
          </div>
        </div>

        {/* ══ 8. Aadhar Number ═════════════════════════ */}
        <div className="vl-card">
          <div className="vl-section-heading">
            <IconUser />
            Aadhar Number
          </div>
          <div className="vl-card-body">
            <input
              type="text"
              className="vl-input"
              value={form.aadharNo || ""}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "").slice(0, 12);
                setForm({ ...form, aadharNo: val });
              }}
              placeholder="Enter 12-digit Aadhar number"
              maxLength={12}
            />
          </div>
        </div>

        {/* ══ 9. PAN Number ═══════════════════════════ */}
        <div className="vl-card">
          <div className="vl-section-heading">
            <IconUser />
            PAN Number
          </div>
          <div className="vl-card-body">
            <input
              type="text"
              className="vl-input"
              value={form.panNo || ""}
              onChange={(e) => {
                const val = e.target.value
                  .replace(/[^A-Za-z0-9]/g, "")
                  .toUpperCase()
                  .slice(0, 10);
                setForm({ ...form, panNo: val });
              }}
              placeholder="Enter 10-character PAN number"
              maxLength={10}
            />
          </div>
        </div>

        {/* ══ Submit Button ════════════════════════════ */}
        <div className="vl-submit-row">
          <button className="vl-btn-submit" onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Submit Registration"}
            {!saving && (
              <img
                src="/images/BtnArow.png"
                alt="BtnArrow.png"
                className="vl-btn-icon-img"
              />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

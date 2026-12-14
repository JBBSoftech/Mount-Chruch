"use client";
import { useState, useEffect } from "react";
import api from "../../../../../lib/api";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { useAuth } from "../../../../../context/AuthContext";
import { useToast } from "../../../../../context/ToastContext";
import { useSearchParams, useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import DatePicker from "../../../../../components/DatePicker";
import {
  usePageSearch,
  normalizeSearchQuery,
} from "../../../../../hooks/usePageSearch";
import { useActionModal } from "../../../../../context/ActionModalContext";

// ─── Image validation constants ───
const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/jpg"];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_IMAGE_SIZE_LABEL = "5MB";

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
  memberId: "",
  aadharNo: "",
  panNo: "",
};

const EMPTY_FAMILY = { familyIdNo: "", headName: "", gender: "MALE" };

const toDisplayDate = (isoDate) => {
  if (!isoDate) return "";
  const parts = isoDate.split("T")[0].split("-");
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  return `${day}-${month}-${year}`;
};

export default function MembersPage() {
  const { currentChurchId, user } = useAuth();
  const { confirmDelete, showSuccess } = useActionModal();
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [members, setMembers] = useState([]);
  const [families, setFamilies] = useState([]);
  const [churchInfo, setChurchInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const search = usePageSearch();
  const [showForm, setShowForm] = useState(false);
  const [showFamilyForm, setShowFamilyForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [familyForm, setFamilyForm] = useState(EMPTY_FAMILY);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [activeTab, setActiveTab] = useState("personal");
  const [contactCountry, setContactCountry] = useState("IN");
  const [whatsappCountry, setWhatsappCountry] = useState("IN");
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [generatedLink, setGeneratedLink] = useState("");
  const [memberPhotoError, setMemberPhotoError] = useState("");

  useEffect(() => {
    if (!currentChurchId) return;
    setLoading(true);
    Promise.all([
      api.get("/members", { params: { churchId: currentChurchId } }),
      api.get("/families", { params: { churchId: currentChurchId } }),
      api.get(`/churches/${currentChurchId}`),
    ])
      .then(([m, f, c]) => {
        setMembers(m.data);
        setFamilies(f.data);
        setChurchInfo(c?.data || null);
      })
      .catch((err) => {
        console.error("Failed to load members/families:", err);
        setMembers([]);
        setFamilies([]);
        setMsg({
          type: "danger",
          text:
            err.response?.data?.message ||
            err.response?.data?.error ||
            "Failed to load members/families",
        });
      })
      .finally(() => setLoading(false));
  }, [currentChurchId]);

  const fetchAsDataUrl = async (url) => {
    // If already a data URL, return it directly
    if (String(url).startsWith("data:")) {
      return url;
    }

    // For S3 URLs, use backend proxy to bypass CORS
    if (String(url).includes("s3") || String(url).includes("amazonaws")) {
      try {
        const proxyResp = await api.get(
          `/churches/${currentChurchId}/logo-dataurl`,
        );
        return proxyResp.data.dataUrl;
      } catch (err) {
        console.error("Backend logo proxy error:", err);
        throw err;
      }
    }

    // For other URLs, fetch directly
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
      console.error("fetchAsDataUrl error:", err);
      throw err;
    }
  };

  const downloadMemberPdf = async (member) => {
    try {
      // Fetch member with updatedBy info
      const memberResp = await api.get(`/members/${member.id}`);
      const fullMember = memberResp.data;

      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 40;

      let offeringBreakdown = [];
      try {
        const resp = await api.get(`/members/${member.id}/offerings/by-type`, {
          params: { churchId: currentChurchId },
        });
        offeringBreakdown = Array.isArray(resp.data) ? resp.data : [];
      } catch (e) {
        offeringBreakdown = [];
      }

      const toPlainNumberText = (v) => {
        if (typeof v === "number") return String(v);
        const n = Number(String(v || "").replace(/,/g, ""));
        return Number.isFinite(n) ? String(n) : "0";
      };

      const churchName = churchInfo?.name || "Church";
      const logoUrl = churchInfo?.logo;

      console.log("=== PDF Generation Debug ===");
      console.log("churchInfo:", churchInfo);
      console.log("logoUrl:", logoUrl);
      console.log("logoUrl type:", typeof logoUrl);
      console.log("logoUrl truthy:", !!logoUrl);

      const headerLogoSize = 45;
      const headerLogoX = 40;
      const headerLogoY = 30;
      let headerTextX = 110;

      if (logoUrl) {
        try {
          console.log("Loading logo for PDF:", logoUrl);
          const dataUrl = await fetchAsDataUrl(logoUrl);
          const isPng = String(dataUrl).startsWith("data:image/png");
          const imgType = isPng ? "PNG" : "JPEG";
          doc.addImage(
            dataUrl,
            imgType,
            headerLogoX,
            headerLogoY,
            headerLogoSize,
            headerLogoSize,
          );
          headerTextX = headerLogoX + headerLogoSize + 12;
          console.log("Logo added to PDF successfully");
        } catch (e) {
          console.warn("Failed to load logo for PDF:", e);
          console.warn("Error message:", e.message);
          console.warn("Error stack:", e.stack);
          // Ignore logo rendering errors; keep PDF generation working.
        }
      } else {
        console.log("No logo URL found in church info");
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text(churchName, headerTextX, 55);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text("Member Report", headerTextX, 75);

      doc.setDrawColor(200);
      doc.line(40, 105, pageWidth - 40, 105);
      y = 130;

      const family = families.find(
        (f) => String(f.id) === String(member.familyId),
      );
      const rows = [
        ["Family ID", family?.familyIdNo || member.family?.familyIdNo || "—"],
        ["Family Head", family?.headName || member.family?.headName || "—"],
        ["Member ID", member.memberId || "—"],
        [
          "Name",
          `${member.firstName || ""} ${member.lastName || ""}`.trim() || "—",
        ],
        ["Relationship", member.relationship || "—"],
        ["Gender", member.gender || "—"],
        ["Status", member.status || "—"],
        ["Member Type", member.memberType || "—"],
        ["Offerings Total", toPlainNumberText(member.offeringsTotal ?? 0)],
        [
          "Date of Birth",
          member.dob ? new Date(member.dob).toLocaleDateString("en-IN") : "—",
        ],
        [
          "Date of Baptism",
          member.dateOfBaptism
            ? new Date(member.dateOfBaptism).toLocaleDateString("en-IN")
            : "—",
        ],
        ["Contact No", member.contactNo || "—"],
        ["WhatsApp No", member.whatsappNo || "—"],
        [
          "Address",
          [
            member.doorNoBuilding,
            member.street,
            member.area,
            member.areaCode,
            member.taluk,
            member.pincode,
          ]
            .filter(Boolean)
            .join(", ") || "—",
        ],
        ["Occupation", member.occupation || "—"],
        ["Work Status", member.workStatus || "—"],
        ["Company/Business", member.companyName || "—"],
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

      // Add admin photo if available
      if (fullMember.updatedBy?.photo) {
        if (y > 700) {
          doc.addPage();
          y = 60;
        }
        y += 10;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("Updated By:", 40, y);
        y += 20;
        try {
          const adminDataUrl = await fetchAsDataUrl(fullMember.updatedBy.photo);
          const isPng = String(adminDataUrl).startsWith("data:image/png");
          const imgType = isPng ? "PNG" : "JPEG";
          doc.addImage(adminDataUrl, imgType, 40, y, 60, 60);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(11);
          doc.text(`${fullMember.updatedBy.name}`, 110, y + 20);
          doc.text(`${fullMember.updatedBy.email}`, 110, y + 35);
          y += 70;
        } catch (e) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(11);
          doc.text(
            `${fullMember.updatedBy.name} (${fullMember.updatedBy.email})`,
            40,
            y,
          );
          y += 20;
        }
      }

      // Offering breakdown section
      if (y > 700) {
        doc.addPage();
        y = 60;
      }

      y += 8;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.text("Offerings", 40, y);
      y += 14;
      doc.setDrawColor(220);
      doc.line(40, y, pageWidth - 40, y);
      y += 18;

      const breakdown = (offeringBreakdown || []).filter(
        (x) => x && x.offeringType,
      );
      if (!breakdown.length) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        doc.text("No offering breakdown found.", 40, y);
        y += 16;
      } else {
        doc.setFontSize(11);
        const typeX = 40;
        const amtX = pageWidth - 40;
        doc.setFont("helvetica", "bold");
        doc.text("Offering Type", typeX, y);
        doc.text("Amount", amtX, y, { align: "right" });
        y += 14;
        doc.setFont("helvetica", "normal");

        const toNumber = (v) => {
          if (typeof v === "number") return v;
          const n = Number(String(v || "").replace(/,/g, ""));
          return Number.isFinite(n) ? n : 0;
        };

        let grandTotal = 0;

        for (const item of breakdown) {
          const type = String(item.offeringType);
          const amountNum = toNumber(item.totalAmount);
          grandTotal += amountNum;
          const amount = toPlainNumberText(amountNum);

          const wrappedType = doc.splitTextToSize(type, pageWidth - 160);
          doc.text(wrappedType, typeX, y);
          doc.text(amount, amtX, y, { align: "right" });
          y += Math.max(16, wrappedType.length * 14);

          if (y > 760) {
            doc.addPage();
            y = 60;
          }
        }

        if (y > 740) {
          doc.addPage();
          y = 60;
        }

        doc.setDrawColor(220);
        doc.line(40, y, pageWidth - 40, y);
        y += 16;
        doc.setFont("helvetica", "bold");
        doc.text("Total", typeX, y);
        doc.text(toPlainNumberText(grandTotal), amtX, y, { align: "right" });
        doc.setFont("helvetica", "normal");
        y += 16;
      }

      const safeName =
        `${member.firstName || ""}_${member.lastName || ""}`
          .trim()
          .replace(/\s+/g, "_") || "member";
      doc.save(`Member_Report_${safeName}.pdf`);
      showToast(`Download Successful ${safeName}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      setMsg({ type: "danger", text: "Failed to generate PDF report" });
      setTimeout(() => setMsg(null), 3000);
    }
  };

  useEffect(() => {
    const memberId = searchParams.get("memberId");
    const tab = searchParams.get("tab");
    if (!memberId || (tab !== "occupation" && tab !== "education")) return;
    if (loading) return;

    const m = members.find((x) => String(x.id) === String(memberId));
    if (!m) return;

    openEdit(m);
    setActiveTab(tab);

    // Clear URL parameters to prevent reopening the edit popup
    router.replace("/dashboard/members/form");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, loading, members]);

  // Auto-generate member ID when family is selected
  useEffect(() => {
    if (
      user?.role === "SUPER_ADMIN" &&
      form.familyId &&
      (!form.memberId || form.memberId.trim() === "")
    ) {
      const selectedFamily = families.find((f) => f.id === form.familyId);
      if (selectedFamily && selectedFamily.familyIdNo) {
        // Extract numeric part from familyIdNo and construct family ID prefix
        const familyNumber = selectedFamily.familyIdNo
          .replace(/\D/g, "")
          .slice(-3);
        const familyIdPrefix = `FK${familyNumber}`;

        // Get existing members in this family to determine next sequence number
        const familyMembers = members.filter(
          (m) => m.familyId === form.familyId && m.memberId,
        );
        const sequenceNumbers = familyMembers
          .map((m) => {
            // Extract last 3 digits from member ID
            const match = m.memberId.match(/(\d{3})$/);
            return match ? parseInt(match[1]) : 0;
          })
          .filter((n) => n > 0);

        // Determine next sequence number (start at 001 if no existing members)
        const nextSequence =
          sequenceNumbers.length > 0 ? Math.max(...sequenceNumbers) + 1 : 1;
        const paddedSequence = String(nextSequence).padStart(3, "0");
        set("memberId", `${familyIdPrefix}${paddedSequence}`);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.familyId, families, members, user?.role]);

  const searchQ = normalizeSearchQuery(search);
  const filtered = searchQ
    ? members.filter((m) => {
        const family = families.find((f) => f.id === m.familyId);
        const haystack = [
          m.firstName,
          m.lastName,
          m.contactNo,
          m.memberId,
          m.whatsappNo,
          family?.headName,
          family?.familyIdNo,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(searchQ);
      })
    : members;

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  const setFamily = (k, v) => setFamilyForm((p) => ({ ...p, [k]: v }));

  const restrictSpecialChars = (value) => {
    return value.replace(/[^a-zA-Z0-9\s.,\-']/g, "");
  };

  const handleFamilyInputChange = (field, value) => {
    const filteredValue = restrictSpecialChars(value);
    setFamilyForm((p) => ({ ...p, [field]: filteredValue })); // ← use setFamilyForm directly
  };
  const openNew = () => {
    setForm({ ...EMPTY, familyId: families[0]?.id || "" });
    setEditing(null);
    setShowForm(true);
    setActiveTab("personal");
  };

  const openNewFamily = () => {
    setFamilyForm(EMPTY_FAMILY);
    setShowFamilyForm(true);
  };

  const saveFamily = async () => {
    if (!familyForm.headName)
      return setMsg({ type: "danger", text: "Family head name required" });
    setSaving(true);
    try {
      const { data } = await api.post("/families", {
        ...familyForm,
        churchId: currentChurchId,
      });
      setFamilies((p) => [...p, data]);
      setShowFamilyForm(false);
      setMsg({
        type: "success",
        text: "Family created. Now you can add members to it.",
      });
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      setMsg({
        type: "danger",
        text: err.response?.data?.message || "Failed to create family",
      });
    }
    setSaving(false);
  };

  const openEdit = (m) => {
    const clean = { ...m };
    ["dob", "dateOfWedding", "dateOfBaptism"].forEach((k) => {
      if (clean[k]) {
        clean[k] = toDisplayDate(clean[k]);
      }
    });
    setForm(clean);
    setEditing(m.id);
    setShowForm(true);
    setActiveTab("personal");
  };

  const save = async () => {
    if (!form.firstName)
      return setMsg({ type: "danger", text: "First name required" });
    setSaving(true);
    try {
      const memberData = { ...form, churchId: currentChurchId };

      // Calculate age and years
      const today = new Date();

      // Calculate age
      if (memberData.dob) {
        const birthDate = new Date(memberData.dob);
        let calculatedAge = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (
          monthDiff < 0 ||
          (monthDiff === 0 && today.getDate() < birthDate.getDate())
        ) {
          calculatedAge--;
        }
        memberData.age = calculatedAge;
      }

      // Calculate married years
      if (memberData.dateOfWedding) {
        const weddingDate = new Date(memberData.dateOfWedding);
        let marriedYears = today.getFullYear() - weddingDate.getFullYear();
        const monthDiff = today.getMonth() - weddingDate.getMonth();
        if (
          monthDiff < 0 ||
          (monthDiff === 0 && today.getDate() < weddingDate.getDate())
        ) {
          marriedYears--;
        }
        memberData.marriedYears = marriedYears;
      }

      // Calculate baptized years
      if (memberData.dateOfBaptism) {
        const baptismDate = new Date(memberData.dateOfBaptism);
        let baptizedYears = today.getFullYear() - baptismDate.getFullYear();
        const monthDiff = today.getMonth() - baptismDate.getMonth();
        if (
          monthDiff < 0 ||
          (monthDiff === 0 && today.getDate() < baptismDate.getDate())
        ) {
          baptizedYears--;
        }
        memberData.baptizedYears = baptizedYears;
      }

      // Auto-generate member ID for SUPER_ADMIN if empty
      if (
        user?.role === "SUPER_ADMIN" &&
        (!memberData.memberId || memberData.memberId.trim() === "")
      ) {
        const selectedFamily = families.find(
          (f) => f.id === memberData.familyId,
        );
        if (selectedFamily && selectedFamily.familyIdNo) {
          // Construct family ID format: FK + familyIdNo
          const familyIdNo = selectedFamily.familyIdNo
            .replace(/\D/g, "")
            .slice(-3);
          const familyIdPrefix = `FK${familyIdNo}`;

          // Get existing members in this family to determine next sequence number
          const familyMembers = members.filter(
            (m) => m.familyId === memberData.familyId && m.memberId,
          );
          const sequenceNumbers = familyMembers
            .map((m) => {
              const match = m.memberId.match(/(\d{3})$/);
              return match ? parseInt(match[1]) : 0;
            })
            .filter((n) => n > 0);

          const nextSequence =
            sequenceNumbers.length > 0 ? Math.max(...sequenceNumbers) + 1 : 1;
          const paddedSequence = String(nextSequence).padStart(3, "0");
          memberData.memberId = `${familyIdPrefix}${paddedSequence}`;
        }
      }

      // Handle optional fields - convert empty strings to null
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

      optionalFields.forEach((field) => {
        if (memberData[field] === "" || memberData[field] === undefined) {
          memberData[field] = null;
        }
      });

      // Handle courseDuration specifically
      if (memberData.courseDuration === "") memberData.courseDuration = null;
      if (
        memberData.courseDuration !== null &&
        memberData.courseDuration !== undefined
      ) {
        const n = Number(memberData.courseDuration);
        memberData.courseDuration = Number.isFinite(n) ? n : null;
      }

      // Handle educationYearLevel specifically (Diploma/College)
      if (memberData.educationYearLevel === "")
        memberData.educationYearLevel = null;
      if (
        memberData.educationYearLevel !== null &&
        memberData.educationYearLevel !== undefined
      ) {
        const n = Number(memberData.educationYearLevel);
        memberData.educationYearLevel = Number.isFinite(n) ? n : null;
      }

      // Clear dateOfWedding if status is not MARRIED or if empty
      if (memberData.status !== "MARRIED" || !memberData.dateOfWedding) {
        memberData.dateOfWedding = null;
      }

      if (editing) {
        await api.put(`/members/${editing}`, memberData);
      } else {
        await api.post("/members", memberData);
      }
      const { data } = await api.get("/members", {
        params: { churchId: currentChurchId },
      });
      setMembers(data);
      setShowForm(false);
      showSuccess({
        message: editing
          ? "Member updated successfully."
          : "Member created successfully.",
      });
      setMsg({ type: "success", text: "Member saved." });
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      setMsg({
        type: "danger",
        text: err.response?.data?.message || "Failed to save",
      });
    }
    setSaving(false);
  };

  const nextTab = () => {
    const currentIndex = TABS.indexOf(activeTab);
    if (currentIndex < TABS.length - 1) {
      setActiveTab(TABS[currentIndex + 1]);
    }
  };

  const del = async (id) => {
    const ok = await confirmDelete({
      message: "Are you Sure you want to Delete this member?",
    });
    if (!ok) return;
    await api.delete(`/members/${id}`);
    setMembers((p) => p.filter((m) => m.id !== id));
  };

  const handleViewMember = async (member) => {
    try {
      const resp = await api.get(`/members/${member.id}`);
      setSelectedMember(resp.data);
      setShowViewModal(true);
    } catch (err) {
      console.error("Failed to fetch member details:", err);
      showToast({ type: "error", message: "Failed to load member details" });
    }
  };

  const generateShareLink = () => {
    // Create the share link with the church ID
    const baseUrl = window.location.origin;
    const link = `${baseUrl}/form/${currentChurchId}`;

    setGeneratedLink(link);
    setShowShareModal(true);
  };

  const copyToClipboard = () => {
    navigator.clipboard
      .writeText(generatedLink)
      .then(() => {
        setMsg({ type: "success", text: "Link copied to clipboard!" });
        setTimeout(() => setMsg(null), 3000);
      })
      .catch(() => {
        setMsg({ type: "danger", text: "Failed to copy link" });
        setTimeout(() => setMsg(null), 3000);
      });
  };

  const calcAge = (dob) => {
    if (!dob) return "—";

    // Handle DD-MM-YYYY format
    let dateStr = dob;
    if (/^\d{2}-\d{2}-\d{4}$/.test(dob)) {
      const [day, month, year] = dob.split("-");
      dateStr = `${year}-${month}-${day}`;
    }

    const birth = new Date(dateStr);
    if (isNaN(birth.getTime())) return "—";

    const diff = Date.now() - birth.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25)) + " yrs";
  };
  const calcYears = (date) => {
    if (!date) return "—";

    let dateStr = date;
    if (/^\d{2}-\d{2}-\d{4}$/.test(date)) {
      const [day, month, year] = date.split("-");
      dateStr = `${year}-${month}-${day}`;
    }

    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "—";

    const diff = Date.now() - d.getTime();
    const yrs = Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
    return yrs + " yr" + (yrs !== 1 ? "s" : "");
  };

  const exportToExcel = () => {
    const exportData = members.map((member) => {
      const family = families.find((f) => f.id === member.familyId);

      return {
        // Personal Details
        "Family ID": family?.familyIdNo || "No Family",
        "Family Head Name": family?.headName || "Unknown",
        "Member Type": member.memberType || "",
        Title: member.title || "",
        "First Name": member.firstName || "",
        "Last Name": member.lastName || "",
        "Full Name":
          `${member.title || ""} ${member.firstName || ""} ${member.lastName || ""}`.trim(),
        Relationship: member.relationship || "",
        Gender: member.gender || "",
        Status: member.status || "",
        "Contact No": member.contactNo || "",
        "WhatsApp No": member.whatsappNo || "",
        "Member Photo": member.memberPhoto ? "Yes" : "No",

        // Address Details
        "Door No/Building Name": member.doorNoBuilding || "",
        Street: member.street || "",
        Area: member.area || "",
        "Area Code": member.areaCode || "",
        Taluk: member.taluk || "",
        Pincode: member.pincode || "",
        "Full Address": [
          member.doorNoBuilding,
          member.street,
          member.area,
          member.areaCode,
          member.taluk,
          member.pincode,
        ]
          .filter(Boolean)
          .join(", "),

        // Important Dates
        "Date of Birth": member.dob || "",
        Age: member.age || "",
        "Date of Wedding": member.dateOfWedding || "",
        "Married Years": member.marriedYears || "",
        "Date of Baptism": member.dateOfBaptism || "",
        "Baptised Years": member.baptizedYears || "",

        // Education Details
        "Education Type": member.educationType || "",
        "Current Level": member.currentLevel || "",
        "Education Year/Level": member.educationYearLevel || "",
        "Course Duration": member.courseDuration || "",

        // Occupation Details
        Occupation: member.occupation || "",
        "Work Status": member.workStatus || "",
        "Business Profession": member.businessProfession || "",
        "Job Title": member.jobTitle || "",
        "Company/Business Name": member.companyName || "",
        "Office Address": member.officeAddress || "",
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Members Details");

    // Auto-size columns for better readability
    const colWidths = [
      { wch: 15 }, // Family ID
      { wch: 20 }, // Family Head Name
      { wch: 12 }, // Member Type
      { wch: 10 }, // Title
      { wch: 15 }, // First Name
      { wch: 15 }, // Last Name
      { wch: 25 }, // Full Name
      { wch: 15 }, // Relationship
      { wch: 10 }, // Gender
      { wch: 12 }, // Status
      { wch: 15 }, // Contact No
      { wch: 15 }, // WhatsApp No
      { wch: 15 }, // Member Photo
      { wch: 15 }, // Family Photo
      { wch: 25 }, // Door No/Building Name
      { wch: 25 }, // Street
      { wch: 20 }, // Area
      { wch: 12 }, // Area Code
      { wch: 15 }, // Taluk
      { wch: 10 }, // Pincode
      { wch: 50 }, // Full Address
      { wch: 15 }, // Date of Birth
      { wch: 8 }, // Age
      { wch: 15 }, // Date of Wedding
      { wch: 12 }, // Married Years
      { wch: 15 }, // Date of Baptism
      { wch: 12 }, // Baptised Years
      { wch: 15 }, // Education Type
      { wch: 20 }, // Current Level
      { wch: 15 }, // Education Year/Level
      { wch: 15 }, // Course Duration
      { wch: 15 }, // Occupation
      { wch: 15 }, // Work Status
      { wch: 25 }, // Business Profession
      { wch: 20 }, // Job Title
      { wch: 25 }, // Company/Business Name
      { wch: 40 }, // Office Address
    ];
    ws["!cols"] = colWidths;

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const filename = `members_details_${timestamp}.xlsx`;

    XLSX.writeFile(wb, filename);
    showToast(`Download Successful ${filename}`);
  };

  const statusColor = {
    MARRIED: "badge-blue",
    CHILDREN: "badge-green",
    YOUTH: "badge-amber",
    BABY: "badge-gray",
  };
  const typeColor = {
    REGULAR: "badge-green",
    SPECIAL: "badge-amber",
    GUEST: "badge-gray",
  };

  const TABS = ["personal", "address", "dates", "education", "occupation"];
  const tabLabel = {
    personal: "Personal",
    address: "Address",
    dates: "Important Dates",
    education: "Education",
    occupation: "Occupation",
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <div>
          <h1 style={{ marginBottom: 4 }}>Members</h1>
          <p style={{ color: "var(--text-muted)", fontSize: 14 }}>
            {members.length} total members
          </p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-primary" onClick={openNew}>
            + Add Member
          </button>
          <button className="btn btn-secondary" onClick={generateShareLink}>
            Share Link
          </button>
          <button
            onClick={exportToExcel}
            disabled={loading || members.length === 0}
            style={{
              backgroundColor: "var(--primary)",
              color: "white",
              border: "none",
              padding: "10px 20px",
              borderRadius: "6px",
              cursor:
                loading || members.length === 0 ? "not-allowed" : "pointer",
              fontSize: "14px",
              fontWeight: "500",
              opacity: loading || members.length === 0 ? 0.6 : 1,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            📊 Export Excel
          </button>
        </div>
      </div>

      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      {showForm && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 820 }}>
            <div className="modal-header">
              <h3>{editing ? "Edit Member" : "Add New Member"}</h3>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setShowForm(false)}
              >
                ✕
              </button>
            </div>
            <div
              style={{
                padding: "0 24px",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <div className="tab-bar" style={{ marginBottom: 0 }}>
                {TABS.map((t) => (
                  <button
                    key={t}
                    className={`tab-btn ${activeTab === t ? "active" : ""}`}
                    onClick={() => setActiveTab(t)}
                  >
                    {tabLabel[t]}
                  </button>
                ))}
              </div>
            </div>
            <div
              className={`modal-body modal-body--form ${!editing ? "add-new-modal" : ""}`}
            >
              {activeTab === "personal" && (
                <div className="form-grid form-grid-2">
                  <div className="form-section-title">Family & Identity</div>
                  <div className="form-group">
                    <label>Family *</label>
                    <div style={{ display: "flex", gap: 8 }}>
                      <select
                        value={form.familyId}
                        onChange={(e) => set("familyId", e.target.value)}
                        style={{ flex: 1 }}
                      >
                        <option value="">— Select Family —</option>
                        {families.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.familyIdNo} – {f.headName}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setShowFamilyForm(true);
                          setShowForm(false);
                        }}
                      >
                        + New Family
                      </button>
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Member Type</label>
                    <select
                      value={form.memberType}
                      onChange={(e) => set("memberType", e.target.value)}
                    >
                      <option value="REGULAR">Regular</option>
                      <option value="SPECIAL">Special</option>
                      <option value="GUEST">Guest</option>
                    </select>
                  </div>
                  {user?.role === "SUPER_ADMIN" && (
                    <div className="form-group">
                      <label>Member ID</label>
                      <input
                        value={form.memberId}
                        onChange={(e) => set("memberId", e.target.value)}
                        placeholder="e.g., Fkw001 (auto-generated if empty)"
                      />
                      <small
                        style={{
                          color: "#666",
                          display: "block",
                          marginTop: "5px",
                        }}
                      >
                        Leave empty to auto-generate (FamilyID + sequence
                        number)
                      </small>
                    </div>
                  )}
                  <div className="form-group">
                    <label>Title</label>
                    <select
                      value={form.title}
                      onChange={(e) => set("title", e.target.value)}
                    >
                      <option value="">— Select —</option>
                      <option value="Mr.">Mr.</option>
                      <option value="Ms.">Ms.</option>
                      <option value="Mrs.">Mrs.</option>
                      <option value="Baby">Baby</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>First Name *</label>
                    <input
                      value={form.firstName}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^A-Za-z ]/g, "");
                        set("firstName", val.toUpperCase());
                      }}
                    />
                  </div>
                  <div className="form-group">
                    <label>Last Name *</label>
                    <input
                      value={form.lastName}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^A-Za-z ]/g, "");
                        set("lastName", val.toUpperCase());
                      }}
                    />
                  </div>
                  <div className="form-group">
                    <label>Father Name</label>
                    <input
                      value={form.fatherName || ""}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^A-Za-z ]/g, "");
                        set("fatherName", val.toUpperCase());
                      }}
                    />
                  </div>

                  <div className="form-group">
                    <label>Member Photo (Max 5MB)</label>

                    <div
                      style={{
                        flex: "1 1 auto",
                        minWidth: 0,
                        width: "100%",
                        alignItems: "center",
                        gap: 12,
                        flexWrap: "wrap",
                        marginTop: 8,
                      }}
                    >
                      {form.memberPhoto && (
                        <img
                          src={form.memberPhoto}
                          alt="Member Photo"
                          style={{
                            width: 72,
                            height: 72,
                            objectFit: "cover",
                            borderRadius: 6,
                            border: "1px solid var(--border-color, #ddd)",
                          }}
                        />
                      )}

                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/jpg"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;

                          if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
                            setMemberPhotoError(
                              "Only PNG and JPG files are allowed.",
                            );
                            e.target.value = "";
                            return;
                          }

                          if (file.size > MAX_IMAGE_SIZE_BYTES) {
                            setMemberPhotoError(
                              "Please upload an image within 5MB.",
                            );
                            e.target.value = "";
                            return;
                          }

                          setMemberPhotoError("");

                          const reader = new FileReader();
                          reader.onloadend = () => {
                            set("memberPhoto", reader.result);
                          };
                          reader.readAsDataURL(file);
                        }}
                        style={{
                          flex: "0 1 260px",
                          maxWidth: 260,
                          minWidth: 180,
                        }}
                      />

                      {form.memberPhoto && (
                        <>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() =>
                              window.open(
                                form.memberPhoto,
                                "_blank",
                                "noopener,noreferrer",
                              )
                            }
                          >
                            View
                          </button>

                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => set("memberPhoto", "")}
                          >
                            Remove
                          </button>
                        </>
                      )}
                    </div>

                    {memberPhotoError && (
                      <div
                        style={{ color: "#ef4444", fontSize: 12, marginTop: 6 }}
                      >
                        {memberPhotoError}
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Aadhar Number</label>
                    <input
                      type="text"
                      value={form.aadharNo || ""}
                      onChange={(e) => {
                        const val = e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 12);
                        set("aadharNo", val);
                      }}
                      placeholder="Enter 12-digit Aadhar number"
                      maxLength={12}
                    />
                  </div>
                  <div className="form-group">
                    <label>PAN Number</label>
                    <input
                      type="text"
                      value={form.panNo || ""}
                      onChange={(e) => {
                        const val = e.target.value
                          .replace(/[^A-Za-z0-9]/g, "")
                          .toUpperCase()
                          .slice(0, 10);
                        set("panNo", val);
                      }}
                      placeholder="Enter 10-character PAN number"
                      maxLength={10}
                    />
                  </div>
                  <div className="form-group">
                    <label>Relationship with Family Head</label>
                    <select
                      value={form.relationship}
                      onChange={(e) => set("relationship", e.target.value)}
                    >
                      <option value="">— Select —</option>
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
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Gender</label>
                    <select
                      value={form.gender}
                      onChange={(e) => set("gender", e.target.value)}
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Status</label>
                    <select
                      value={form.status}
                      onChange={(e) => {
                        const newStatus = e.target.value;
                        set("status", newStatus);
                        // Clear wedding date if not married
                        if (newStatus !== "MARRIED") {
                          set("dateOfWedding", "");
                        }
                      }}
                    >
                      <option value="MARRIED">Married</option>
                      <option value="CHILDREN">Children</option>
                      <option value="YOUTH">Youth</option>
                      <option value="BABY">Baby</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Contact No</label>
                    <div
                      style={{ display: "flex", gap: 8, alignItems: "center" }}
                    >
                      <select
                        value={contactCountry}
                        onChange={(e) => {
                          setContactCountry(e.target.value);
                          set("contactNo", ""); // Clear number when country changes
                        }}
                        style={{
                          padding: "8px",
                          border: "1px solid #ddd",
                          borderRadius: "4px",
                          width: "120px",
                          fontSize: "12px",
                        }}
                      >
                        <option value="IN">🇮🇳 India +91</option>
                        <option value="US">🇺🇸 USA +1</option>
                        <option value="GB">🇬🇧 UK +44</option>
                        <option value="AU">🇦🇺 Australia +61</option>
                        <option value="JP">🇯🇵 Japan +81</option>
                        <option value="DE">🇩🇪 Germany +49</option>
                        <option value="FR">🇫🇷 France +33</option>
                        <option value="CN">🇨🇳 China +86</option>
                        <option value="AE">🇦🇪 UAE +971</option>
                        <option value="SA">🇸🇦 Saudi +966</option>
                        <option value="SG">🇸🇬 Singapore +65</option>
                        <option value="MY">🇲🇾 Malaysia +60</option>
                        <option value="LK">🇱🇰 Sri Lanka +94</option>
                        <option value="PK">🇵🇰 Pakistan +92</option>
                        <option value="BD">🇧🇩 Bangladesh +880</option>
                      </select>
                      <input
                        value={form.contactNo}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "");

                          // Country-specific digit limits
                          const countryLimits = {
                            IN: 10, // India
                            US: 10, // USA
                            GB: 10, // UK
                            AU: 9, // Australia
                            JP: 10, // Japan
                            DE: 10, // Germany
                            FR: 9, // France
                            CN: 11, // China
                            AE: 9, // UAE
                            SA: 9, // Saudi Arabia
                            SG: 8, // Singapore
                            MY: 10, // Malaysia
                            LK: 9, // Sri Lanka
                            PK: 10, // Pakistan
                            BD: 10, // Bangladesh
                          };

                          const maxDigits = countryLimits[contactCountry] || 10;
                          const limitedVal = val.slice(0, maxDigits);

                          // Validate with libphonenumber-js
                          if (limitedVal) {
                            const phoneNumber = parsePhoneNumberFromString(
                              limitedVal,
                              contactCountry,
                            );
                            if (phoneNumber && phoneNumber.isValid()) {
                              set("contactNo", limitedVal);
                            } else {
                              // Allow typing but show visual feedback for invalid
                              set("contactNo", limitedVal);
                            }
                          } else {
                            set("contactNo", limitedVal);
                          }
                        }}
                        placeholder="Phone number"
                        style={{
                          flex: 1,
                          padding: "8px",
                          border: "1px solid #ddd",
                          borderRadius: "4px",
                          borderColor:
                            form.contactNo &&
                            !parsePhoneNumberFromString(
                              form.contactNo,
                              contactCountry,
                            )?.isValid()
                              ? "red"
                              : "#ddd",
                          minWidth: "200px",
                        }}
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>WhatsApp No</label>
                    <div
                      style={{ display: "flex", gap: 8, alignItems: "center" }}
                    >
                      <select
                        value={whatsappCountry}
                        onChange={(e) => {
                          setWhatsappCountry(e.target.value);
                          set("whatsappNo", ""); // Clear number when country changes
                        }}
                        style={{
                          padding: "8px",
                          border: "1px solid #ddd",
                          borderRadius: "4px",
                          width: "120px",
                          fontSize: "12px",
                        }}
                      >
                        <option value="IN">🇮🇳 India +91</option>
                        <option value="US">🇺🇸 USA +1</option>
                        <option value="GB">🇬🇧 UK +44</option>
                        <option value="AU">🇦🇺 Australia +61</option>
                        <option value="JP">🇯🇵 Japan +81</option>
                        <option value="DE">🇩🇪 Germany +49</option>
                        <option value="FR">🇫🇷 France +33</option>
                        <option value="CN">🇨🇳 China +86</option>
                        <option value="AE">🇦🇪 UAE +971</option>
                        <option value="SA">🇸🇦 Saudi +966</option>
                        <option value="SG">🇸🇬 Singapore +65</option>
                        <option value="MY">🇲🇾 Malaysia +60</option>
                        <option value="LK">🇱🇰 Sri Lanka +94</option>
                        <option value="PK">🇵🇰 Pakistan +92</option>
                        <option value="BD">🇧🇩 Bangladesh +880</option>
                      </select>
                      <input
                        value={form.whatsappNo}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "");

                          // Country-specific digit limits
                          const countryLimits = {
                            IN: 10, // India
                            US: 10, // USA
                            GB: 10, // UK
                            AU: 9, // Australia
                            JP: 10, // Japan
                            DE: 10, // Germany
                            FR: 9, // France
                            CN: 11, // China
                            AE: 9, // UAE
                            SA: 9, // Saudi Arabia
                            SG: 8, // Singapore
                            MY: 10, // Malaysia
                            LK: 9, // Sri Lanka
                            PK: 10, // Pakistan
                            BD: 10, // Bangladesh
                          };

                          const maxDigits =
                            countryLimits[whatsappCountry] || 10;
                          const limitedVal = val.slice(0, maxDigits);

                          // Validate with libphonenumber-js
                          if (limitedVal) {
                            const phoneNumber = parsePhoneNumberFromString(
                              limitedVal,
                              whatsappCountry,
                            );
                            if (phoneNumber && phoneNumber.isValid()) {
                              set("whatsappNo", limitedVal);
                            } else {
                              // Allow typing but show visual feedback for invalid
                              set("whatsappNo", limitedVal);
                            }
                          } else {
                            set("whatsappNo", limitedVal);
                          }
                        }}
                        placeholder="WhatsApp number"
                        style={{
                          flex: 1,
                          padding: "8px",
                          border: "1px solid #ddd",
                          borderRadius: "4px",
                          borderColor:
                            form.whatsappNo &&
                            !parsePhoneNumberFromString(
                              form.whatsappNo,
                              whatsappCountry,
                            )?.isValid()
                              ? "red"
                              : "#ddd",
                          minWidth: "200px",
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "address" && (
                <div className="form-grid form-grid-2">
                  <div className="form-section-title">Address Details</div>
                  <div className="form-group">
                    <label>Door No/Building Name</label>
                    <input
                      value={form.doorNoBuilding || ""}
                      onChange={(e) => set("doorNoBuilding", e.target.value)}
                      placeholder="e.g., 123/A, ABC Apartment"
                    />
                  </div>
                  <div className="form-group">
                    <label>Street</label>
                    <input
                      value={form.street}
                      onChange={(e) => set("street", e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Area</label>
                    <input
                      value={form.area}
                      onChange={(e) => set("area", e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Area Code No.</label>
                    <input
                      value={form.areaCode}
                      onChange={(e) => set("areaCode", e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Taluk</label>
                    <input
                      value={form.taluk}
                      onChange={(e) => set("taluk", e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Pincode</label>
                    <input
                      value={form.pincode}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      onChange={(e) =>
                        set(
                          "pincode",
                          String(e.target.value || "")
                            .replace(/\D/g, "")
                            .slice(0, 6),
                        )
                      }
                    />
                  </div>
                </div>
              )}

              {activeTab === "dates" && (
                <div className="form-grid form-grid-2">
                  <div
                    className="form-section-title"
                    style={{ gridColumn: "1 / -1" }}
                  >
                    Important Dates
                  </div>
                  <div>
                    <DatePicker
                      label="Date of Birth"
                      value={form.dob}
                      onChange={(v) => set("dob", v)}
                    />
                    {form.dob && (
                      <span
                        style={{
                          fontSize: 12,
                          color: "var(--text-muted)",
                          display: "block",
                          marginTop: 6,
                        }}
                      >
                        Age: {calcAge(form.dob)}
                      </span>
                    )}
                  </div>
                  {form.status === "MARRIED" && (
                    <div>
                      <DatePicker
                        label="Date of Wedding"
                        value={form.dateOfWedding}
                        onChange={(v) => set("dateOfWedding", v)}
                      />
                      {form.dateOfWedding && (
                        <span
                          style={{
                            fontSize: 12,
                            color: "var(--text-muted)",
                            display: "block",
                            marginTop: 6,
                          }}
                        >
                          Married: {calcYears(form.dateOfWedding)}
                        </span>
                      )}
                    </div>
                  )}
                  <div>
                    <DatePicker
                      label="Date of Baptism (Optional)"
                      value={form.dateOfBaptism}
                      onChange={(v) => set("dateOfBaptism", v)}
                    />
                    {form.dateOfBaptism && (
                      <span
                        style={{
                          fontSize: 12,
                          color: "var(--text-muted)",
                          display: "block",
                          marginTop: 6,
                        }}
                      >
                        Baptised: {calcYears(form.dateOfBaptism)}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "education" && (
                <div className="form-grid form-grid-2">
                  <div className="form-section-title">Education Details</div>
                  <div className="form-group">
                    <label>Education Type</label>
                    <select
                      value={form.educationType || ""}
                      onChange={(e) => {
                        const v = e.target.value;
                        set("educationType", v);
                        set("currentLevel", "");
                        if (v === "School") {
                          set("courseDuration", "");
                        }
                      }}
                    >
                      <option value="">— Select —</option>
                      <option value="School">School only</option>
                      <option value="Diploma">Diploma</option>
                      <option value="College">College</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>
                      {form.educationType === "School"
                        ? "Current Level (1–12 Standard)"
                        : form.educationType === "Diploma"
                          ? "Course Name"
                          : form.educationType === "College"
                            ? "Degree Name"
                            : "Current Level"}
                    </label>
                    <input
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
                    <div className="form-group">
                      <label>Current Year / Level</label>
                      <input
                        type="number"
                        value={form.educationYearLevel || ""}
                        onChange={(e) =>
                          set("educationYearLevel", e.target.value)
                        }
                        placeholder="e.g. 2"
                        min={1}
                      />
                    </div>
                  )}
                  {(form.educationType === "Diploma" ||
                    form.educationType === "College") && (
                    <div className="form-group">
                      <label>Course Duration (Years)</label>
                      <input
                        type="number"
                        value={form.courseDuration || ""}
                        onChange={(e) => set("courseDuration", e.target.value)}
                        placeholder="e.g. 4"
                        min={1}
                      />
                    </div>
                  )}
                </div>
              )}

              {activeTab === "occupation" && (
                <div className="form-grid form-grid-2">
                  <div className="form-section-title">Occupation Details</div>
                  <div className="form-group">
                    <label>Occupation</label>
                    <select
                      value={form.occupation}
                      onChange={(e) => set("occupation", e.target.value)}
                    >
                      <option value="">— Select —</option>
                      <option value="BUSINESS">Business</option>
                      <option value="WORK">Work (Job)</option>
                      <option value="STUDENT">Student</option>
                      <option value="DROPOUT">Drop Out</option>
                      <option value="HOMEMAKER">Homemaker</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  {form.occupation !== "STUDENT" &&
                    form.occupation !== "DROPOUT" && (
                      <div className="form-group">
                        <label>Work Status</label>
                        <select
                          value={form.workStatus}
                          onChange={(e) => set("workStatus", e.target.value)}
                        >
                          <option value="">— Select —</option>
                          <option value="FULL_TIME">Full Time</option>
                          <option value="PART_TIME">Part Time</option>
                          <option value="SELF_EMPLOYED">Self Employed</option>
                          <option value="UNEMPLOYED">Unemployed</option>
                          <option value="RETIRED">Retired</option>
                        </select>
                      </div>
                    )}
                  {form.occupation === "BUSINESS" && (
                    <div className="form-group" style={{ gridColumn: "1/-1" }}>
                      <label>Business Profession / Type</label>
                      <input
                        value={form.businessProfession}
                        onChange={(e) =>
                          set("businessProfession", e.target.value)
                        }
                      />
                    </div>
                  )}
                  {form.occupation === "WORK" && (
                    <div className="form-group" style={{ gridColumn: "1/-1" }}>
                      <label>Job Title</label>
                      <input
                        value={form.jobTitle}
                        onChange={(e) => set("jobTitle", e.target.value)}
                      />
                    </div>
                  )}
                  {(form.occupation === "BUSINESS" ||
                    form.occupation === "WORK") && (
                    <>
                      <div className="form-group">
                        <label>Company / Business Name</label>
                        <input
                          value={form.companyName}
                          onChange={(e) => set("companyName", e.target.value)}
                        />
                      </div>
                      <div
                        className="form-group"
                        style={{ gridColumn: "1/-1" }}
                      >
                        <label>Office Address</label>
                        <textarea
                          value={form.officeAddress}
                          onChange={(e) => set("officeAddress", e.target.value)}
                          rows={2}
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="modal-footer modal-footer--plain">
              <button
                className="btn btn-outline"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              {activeTab !== "occupation" ? (
                <>
                  <button
                    className="btn btn-outline"
                    onClick={save}
                    disabled={saving}
                  >
                    {saving ? "Saving…" : editing ? "Update" : "Submit Details"}
                  </button>
                  <button className="btn btn-primary" onClick={nextTab}>
                    Next
                  </button>
                </>
              ) : (
                <button
                  className="btn btn-primary"
                  onClick={save}
                  disabled={saving}
                >
                  {saving
                    ? "Saving…"
                    : editing
                      ? "Update Member"
                      : "Add Member"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {showFamilyForm && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3>Add New Family</h3>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setShowFamilyForm(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body add-new-modal">
              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label>Family ID No. *</label>
                  <input
                    value={familyForm.familyIdNo || "Auto-generated"}
                    onChange={(e) => setFamily("familyIdNo", e.target.value)}
                    placeholder="e.g. F001"
                    readOnly
                    style={{
                      backgroundColor: "#f5f5f5",
                      cursor: "not-allowed",
                    }}
                  />
                </div>
                <div className="form-group">
                  <label>Family Head Name *</label>
                  <input
                    value={familyForm.headName}
                    onChange={(e) =>
                      handleFamilyInputChange("headName", e.target.value)
                    }
                  />
                </div>
                <div className="form-group">
                  <label>Gender *</label>
                  <select
                    value={familyForm.gender}
                    onChange={(e) => setFamily("gender", e.target.value)}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="modal-footer modal-footer--plain">
              <button
                className="btn btn-outline"
                onClick={() => setShowFamilyForm(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={saveFamily}
                disabled={saving}
              >
                {saving ? "Saving…" : "Create Family"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        {loading ? (
          <p
            style={{
              textAlign: "center",
              padding: "40px 0",
              color: "var(--text-muted)",
            }}
          >
            Loading…
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Family ID</th>
                  <th>Member ID</th>
                  <th>Name</th>
                  <th>Relationship</th>
                  <th>Gender</th>
                  <th>Status</th>
                  <th>Type</th>
                  <th>Offerings</th>
                  <th>Offering Type</th>
                  <th>Age</th>
                  <th>Contact</th>
                  <th>Baptised</th>
                  <th>View</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <span style={{ fontFamily: "monospace", fontSize: 12 }}>
                        {m.familyId
                          ? `FK${(m.family?.familyIdNo || "000").replace(/\D/g, "").slice(-3)}`
                          : m.family?.familyIdNo || "—"}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          fontFamily: "monospace",
                          fontSize: 12,
                          fontWeight: "bold",
                          color: "#2563eb",
                        }}
                      >
                        {m.memberId || "—"}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>
                        {m.firstName} {m.lastName}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        {m.family?.headName}
                      </div>
                    </td>
                    <td>{m.relationship || "—"}</td>
                    <td>
                      {m.gender === "MALE" ? "♂" : "♀"}{" "}
                      {m.gender === "MALE" ? "Male" : "Female"}
                    </td>
                    <td>
                      <span
                        className={`badge ${statusColor[m.status] || "badge-gray"}`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${typeColor[m.memberType] || "badge-gray"}`}
                      >
                        {m.memberType}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontFamily: "monospace", fontSize: 12 }}>
                        {m.offeringsTotal ?? 0}
                      </span>
                    </td>
                    <td>{m.lastOfferingType || "—"}</td>
                    <td>{calcAge(m.dob)}</td>
                    <td>{m.contactNo || "—"}</td>
                    <td>
                      {m.dateOfBaptism ? (
                        <span className="badge badge-green">Yes</span>
                      ) : (
                        <span className="badge badge-gray">No</span>
                      )}
                    </td>
                    <td>
                      <button
                        className="btn btn-info btn-sm"
                        onClick={() => handleViewMember(m)}
                        title="View Details"
                      >
                        👁️ View
                      </button>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <img src="\images\edit.png" />
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => downloadMemberPdf(m)}
                          title="Download PDF"
                        >
                          PDF
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => del(m.id)}
                          title="Delete"
                        >
                          🗑
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={14}
                      style={{
                        textAlign: "center",
                        color: "var(--text-muted)",
                        padding: "32px 0",
                      }}
                    >
                      No members found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View Member Modal */}
      {showViewModal && selectedMember && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 700 }}>
            <div className="modal-header">
              <h3>👁️ Member Details</h3>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setShowViewModal(false)}
              >
                ✕ Close
              </button>
            </div>
            <div className="modal-body">
              <div
                style={{
                  display: "grid",
                  gap: "1rem",
                  gridTemplateColumns: "1fr 1fr",
                }}
              >
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Family ID:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.family?.familyIdNo || "N/A"}
                  </p>
                </div>
                {user?.role === "SUPER_ADMIN" && (
                  <div>
                    <label
                      style={{
                        fontWeight: "bold",
                        color: "#374151",
                        fontSize: "13px",
                      }}
                    >
                      Member ID:
                    </label>
                    <p
                      style={{
                        margin: "4px 0 0 0",
                        color: "#4b5563",
                        fontFamily: "monospace",
                        fontWeight: "bold",
                      }}
                    >
                      {selectedMember.memberId || "N/A"}
                    </p>
                  </div>
                )}
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Offerings Total:
                  </label>
                  <p
                    style={{
                      margin: "4px 0 0 0",
                      color: "#4b5563",
                      fontFamily: "monospace",
                      fontWeight: "bold",
                    }}
                  >
                    {selectedMember.offeringsTotal ?? 0}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Offering Type:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.lastOfferingType || "—"}
                  </p>
                </div>
                {selectedMember.updatedBy && (
                  <div style={{ gridColumn: "1/-1", textAlign: "center" }}>
                    <label
                      style={{
                        fontWeight: "bold",
                        color: "#374151",
                        fontSize: "13px",
                      }}
                    >
                      Updated By:
                    </label>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                        marginTop: "4px",
                      }}
                    >
                      {selectedMember.updatedBy.photo && (
                        <img
                          src={selectedMember.updatedBy.photo}
                          alt="Admin"
                          style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "50%",
                            objectFit: "cover",
                          }}
                        />
                      )}
                      <div>
                        <p
                          style={{
                            margin: "0",
                            color: "#4b5563",
                            fontWeight: "bold",
                          }}
                        >
                          {selectedMember.updatedBy.name}
                        </p>
                        <p
                          style={{
                            margin: "0",
                            color: "#6b7280",
                            fontSize: "12px",
                          }}
                        >
                          {selectedMember.updatedBy.email}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Family Head:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.family?.headName || "N/A"}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Name:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.firstName} {selectedMember.lastName}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Relationship:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.relationship || "N/A"}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Gender:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.gender === "MALE" ? "Male" : "Female"}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Status:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.status}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Member Type:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.memberType}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Age:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {calcAge(selectedMember.dob)}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Date of Birth:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.dob
                      ? new Date(selectedMember.dob).toLocaleDateString("en-IN")
                      : "N/A"}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Date of Wedding:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.dateOfWedding
                      ? new Date(
                          selectedMember.dateOfWedding,
                        ).toLocaleDateString("en-IN")
                      : "N/A"}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Date of Baptism:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.dateOfBaptism
                      ? new Date(
                          selectedMember.dateOfBaptism,
                        ).toLocaleDateString("en-IN")
                      : "N/A"}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Contact No:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.contactNo || "N/A"}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    WhatsApp No:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.whatsappNo || "N/A"}
                  </p>
                </div>
                <div style={{ gridColumn: "1/-1" }}>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Address:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {[
                      selectedMember.doorNoBuilding,
                      selectedMember.street,
                      selectedMember.area,
                      selectedMember.areaCode,
                      selectedMember.taluk,
                      selectedMember.pincode,
                    ]
                      .filter(Boolean)
                      .join(", ") || "N/A"}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Occupation:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.occupation || "N/A"}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Work Status:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.workStatus || "N/A"}
                  </p>
                </div>
                <div>
                  <label
                    style={{
                      fontWeight: "bold",
                      color: "#374151",
                      fontSize: "13px",
                    }}
                  >
                    Company/Business:
                  </label>
                  <p style={{ margin: "4px 0 0 0", color: "#4b5563" }}>
                    {selectedMember.companyName || "N/A"}
                  </p>
                </div>
              </div>
            </div>
            <div className="modal-footer modal-footer--plain">
              <div style={{ display: "flex", gap: 8, width: "100%" }}>
                <button
                  className="btn btn-primary"
                  onClick={() => downloadMemberPdf(selectedMember)}
                  style={{ flex: 1 }}
                >
                  Generate Report PDF
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => setShowViewModal(false)}
                  style={{ flex: 1 }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Share Link Modal */}
      {showShareModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3>Share Member Form Link</h3>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setShowShareModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: 16 }}>
                <label
                  style={{
                    fontWeight: "bold",
                    color: "#374151",
                    fontSize: "13px",
                    display: "block",
                    marginBottom: 8,
                  }}
                >
                  Generated Link:
                </label>
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    padding: 12,
                    backgroundColor: "#f3f4f6",
                    border: "1px solid #d1d5db",
                    borderRadius: 6,
                    fontFamily: "monospace",
                    fontSize: 12,
                    wordBreak: "break-all",
                  }}
                >
                  <span style={{ flex: 1, color: "#4b5563" }}>
                    {generatedLink}
                  </span>
                </div>
              </div>
              <div style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.5 }}>
                <p style={{ marginBottom: 8 }}>
                  Share this link with people to allow them to fill out the
                  member registration form.
                </p>
                <p>Each link is unique and can be used multiple times.</p>
              </div>
            </div>
            <div className="modal-footer modal-footer--plain">
              <button
                className="btn btn-outline"
                onClick={() => setShowShareModal(false)}
              >
                Close
              </button>
              <button className="btn btn-primary" onClick={copyToClipboard}>
                Copy Link
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

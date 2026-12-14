"use client";
import React, { useState, useEffect, useRef } from "react";
import api from "../../../lib/api";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { useAuth } from "../../../context/AuthContext";
import { useActionModal } from "../../../context/ActionModalContext";
import { useToast } from "../../../context/ToastContext";
import { useSearchParams, useRouter } from "next/navigation";
import ExcelJS from "exceljs";
import jsPDF from "jspdf";
import DatePicker from "../../../components/DatePicker";
import familyStyles from "../../../styles/family.module.css";
import adminFamilyStyles from "../../../styles/adminFamily.module.css";
import LoadingOverlay from "../../../components/ui/LoadingOverlay";
import Cookies from "js-cookie";
import "bootstrap-icons/font/bootstrap-icons.css";
import FamilyMembersViewModal from "../../../components/admin/FamilyMembersViewModal";
import NameInputWithPrefix from "../../../components/ui/NameInputWithPrefix";
import "../../../styles/ViaLink.css";
const EMPTY = {
  familyId: "",
  memberType: "REGULAR",
  title: "",
  firstName: "",
  firstNamePrefix: "",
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
// ✅ MERGED: includes gender field from Doc 2
const EMPTY_FAMILY = {
  familyIdNo: "",
  headPrefix: "",
  headName: "",
  gender: "MALE",
  familyPhoto: "",
};

const toDisplayDate = (isoDate) => {
  if (!isoDate) return "";
  const parts = isoDate.split("T")[0].split("-");
  if (parts.length !== 3) return isoDate;
  const [year, month, day] = parts;
  return `${day}-${month}-${year}`;
};

export default function MembersPage() {
  const { currentChurchId } = useAuth();
  const { confirmDelete, showSuccess } = useActionModal();
  const router = useRouter();
  const { showToast } = useToast();
  const searchParams = useSearchParams();
  const [user, setUser] = useState(null);
  const [members, setMembers] = useState([]);
  const [families, setFamilies] = useState([]);
  const [churchInfo, setChurchInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [showFamilyForm, setShowFamilyForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [formErrors, setFormErrors] = useState({
    firstName: "",
    lastName: "",
    familyId: "",
    pincode: "",
  });
  const [familyForm, setFamilyForm] = useState(EMPTY_FAMILY);
  const [familyFormErrors, setFamilyFormErrors] = useState({
    headName: "",
    gender: "",
  });
  const [familyPhotoPreview, setFamilyPhotoPreview] = useState(null);
  const [familyPhotoError, setFamilyPhotoError] = useState("");
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);
  const [msg, setMsg] = useState(null);
  const [activeTab, setActiveTab] = useState("personal");
  const [contactCountry, setContactCountry] = useState("IN");
  const [whatsappCountry, setWhatsappCountry] = useState("IN");
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [generatedLink, setGeneratedLink] = useState("");
  const [copyMessage, setCopyMessage] = useState(null);
  const [memberPhotoError, setMemberPhotoError] = useState("");

  // Conditional styles based on user role
  const styles = user?.role === "ADMIN" ? adminFamilyStyles : familyStyles;

  // ── Helper: first letter uppercase, rest lowercase ──
  const toFirstUpperCase = (value) => {
    if (!value) return value;
    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  };
  const getFamilyHeadDisplayName = (family) => {
    const prefix = family?.headNamePrefix?.trim();
    const name = family?.headName?.trim();

    return [prefix, name].filter(Boolean).join(" ") || "—";
  };

  // ── Helper: update familyForm state by field ──
  const setFamily = (field, value) => {
    setFamilyForm((prev) => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    try {
      const raw = Cookies.get("user");
      setUser(raw ? JSON.parse(raw) : {});
    } catch {
      setUser({});
    }
  }, []);

  const [rowsPerPage, setRowsPerPage] = useState(5);
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [activeFilters, setActiveFilters] = useState(null);
  const [tempFilters, setTempFilters] = useState({});

  useEffect(() => {
    const handleSearch = (e) => {
      const next = e?.detail?.value;
      if (typeof next === "string") setSearch(next);
    };
    const handleFilterClick = () => {
      setShowFilterModal((prev) => !prev);
    };

    window.addEventListener("pageSearchQueryChange", handleSearch);
    window.addEventListener("triggerHeaderFilterClick", handleFilterClick);
    return () => {
      window.removeEventListener("pageSearchQueryChange", handleSearch);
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
    if (String(url).startsWith("data:")) {
      return url;
    }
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
        ["Family Head", getFamilyHeadDisplayName(family || member.family)],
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
        ["Aadhar Number", member.aadharNo || "—"],
        ["PAN Number", member.panNo || "—"],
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

      // Add family photo if available
      if (family?.familyPhoto) {
        if (y > 650) {
          doc.addPage();
          y = 60;
        }
        y += 10;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("Family Photo:", 40, y);
        y += 5;
        try {
          const photoDataUrl = await fetchAsDataUrl(family.familyPhoto);
          const isPng = String(photoDataUrl).startsWith("data:image/png");
          const imgType = isPng ? "PNG" : "JPEG";
          doc.addImage(photoDataUrl, imgType, 40, y, 80, 80);
          y += 90;
        } catch (e) {
          console.warn("Failed to add family photo to PDF:", e);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(10);
          doc.text("(Family photo could not be loaded)", 40, y + 10);
          y += 20;
        }
      }

      // Add member photo if available
      if (member.memberPhoto) {
        if (y > 650) {
          doc.addPage();
          y = 60;
        }
        y += 10;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(12);
        doc.text("Member Photo:", 40, y);
        y += 5;
        try {
          const photoDataUrl = await fetchAsDataUrl(member.memberPhoto);
          const isPng = String(photoDataUrl).startsWith("data:image/png");
          const imgType = isPng ? "PNG" : "JPEG";
          doc.addImage(photoDataUrl, imgType, 40, y, 80, 80);
          y += 90;
        } catch (e) {
          console.warn("Failed to add member photo to PDF:", e);
          doc.setFont("helvetica", "normal");
          doc.setFontSize(10);
          doc.text("(Member photo could not be loaded)", 40, y + 10);
          y += 20;
        }
      }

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
    const pendingMemberId = searchParams.get("pendingMemberId");

    if (pendingMemberId) {
      // Handle pending member preview
      const fetchPendingMemberDetails = async () => {
        try {
          const res = await api.get(
            `/members/pending-members/${pendingMemberId}`,
          );
          const pendingMemberData = res.data;

          // Populate form with pending member data
          const cleanData = {
            ...EMPTY,
            ...pendingMemberData,
          };

          Object.keys(cleanData).forEach((key) => {
            if (cleanData[key] === null) {
              cleanData[key] = "";
            }
          });
          ["dob", "dateOfWedding", "dateOfBaptism"].forEach((k) => {
            if (cleanData[k]) cleanData[k] = cleanData[k].split("T")[0];
          });

          setForm(cleanData);
          setEditing(null);
          setShowForm(true);
          setActiveTab("personal");

          // Clear the URL parameter
          router.replace("/dashboard/members");
        } catch (err) {
          console.error("Failed to fetch pending member details:", err);
          setMsg({
            type: "danger",
            text: "Failed to load pending member details",
          });
          setTimeout(() => setMsg(null), 3000);
        }
      };

      fetchPendingMemberDetails();
      return;
    }

    if (!memberId || (tab && tab !== "occupation" && tab !== "education"))
      return;
    if (loading) return;

    const m = members.find((x) => String(x.id) === String(memberId));
    if (!m) return;

    openEdit(m);
    setActiveTab(tab || "personal");

    // Clear URL parameters to prevent reopening the edit popup
    router.replace("/dashboard/members");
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
        const familyNumber = selectedFamily.familyIdNo
          .replace(/\D/g, "")
          .slice(-3);
        const familyIdPrefix = `FK${familyNumber}`;

        const familyMembers = members.filter(
          (m) => m.familyId === form.familyId && m.memberId,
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
        set("memberId", `${familyIdPrefix}${paddedSequence}`);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.familyId, families, members, user?.role]);

  const filtered = members.filter((m) => {
    const family = families.find((f) => f.id === m.familyId);
    const familyIdNo = family?.familyIdNo || "";
    const familyHeadName = getFamilyHeadDisplayName(family);

    const matchesSearch =
      `${m.firstName} ${m.lastName} ${m.contactNo || ""} ${familyIdNo} ${familyHeadName} ${m.relationship || ""} ${m.gender || ""}`
        .toLowerCase()
        .includes(search.toLowerCase());
    if (!matchesSearch) return false;

    if (activeFilters && Object.keys(activeFilters).length > 0) {
      for (const [key, filterVal] of Object.entries(activeFilters)) {
        if (filterVal === "" || filterVal === null || filterVal === undefined)
          continue;

        if (key === "startDate") {
          const recDate = m.dob || m.dateOfBaptism || m.dateOfWedding;
          if (!recDate) return false;
          if (recDate.split("T")[0] < filterVal) return false;
          continue;
        }

        if (key === "endDate") {
          const recDate = m.dob || m.dateOfBaptism || m.dateOfWedding;
          if (!recDate) return false;
          if (recDate.split("T")[0] > filterVal) return false;
          continue;
        }

        if (key === "minAge") {
          if (!m.dob) return false;
          const birthDate = new Date(m.dob);
          const today = new Date();
          let calculatedAge = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          if (
            monthDiff < 0 ||
            (monthDiff === 0 && today.getDate() < birthDate.getDate())
          ) {
            calculatedAge--;
          }
          if (calculatedAge < Number(filterVal)) return false;
          continue;
        }

        if (key === "maxAge") {
          if (!m.dob) return false;
          const birthDate = new Date(m.dob);
          const today = new Date();
          let calculatedAge = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          if (
            monthDiff < 0 ||
            (monthDiff === 0 && today.getDate() < birthDate.getDate())
          ) {
            calculatedAge--;
          }
          if (calculatedAge > Number(filterVal)) return false;
          continue;
        }

        if (key === "familyId") {
          const fam = families.find((f) => f.id === m.familyId);
          if (
            !String(fam?.familyIdNo || "")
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
          continue;
        }

        if (key === "memberName") {
          if (
            !`${m.firstName} ${m.lastName}`
              .toLowerCase()
              .includes(String(filterVal).toLowerCase())
          )
            return false;
          continue;
        }

        if (key === "relation") {
          if (
            !String(m.relationship || "")
              .toLowerCase()
              .includes(String(filterVal).toLowerCase())
          )
            return false;
          continue;
        }

        if (key === "gender") {
          if (
            String(m.gender || "").toLowerCase() !==
            String(filterVal).toLowerCase()
          )
            return false;
          continue;
        }

        const mVal = m[key];
        if (mVal === undefined || mVal === null) return false;

        if (typeof mVal === "number" || !isNaN(Number(mVal))) {
          if (Number(mVal) !== Number(filterVal)) return false;
          continue;
        }

        if (
          !String(mVal).toLowerCase().includes(String(filterVal).toLowerCase())
        )
          return false;
      }
    }

    return true;
  });

  /* ───────── Pagination ───────── */
  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const paginatedMembers = filtered.slice(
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

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));
  const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/jpg"];
  const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

  /* Photo upload handler for family photo */
  const handleFamilyPhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 1. Type check — only PNG and JPG/JPEG
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setFamilyPhotoError("Only PNG and JPG files are allowed.");
      setFamily("familyPhoto", "");
      setFamilyPhotoPreview(null);
      return;
    }

    // 2. Size check — max 5 MB
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setFamilyPhotoError("Please upload an image within 5MB");
      setFamily("familyPhoto", "");
      setFamilyPhotoPreview(null);
      return;
    }

    // All checks passed — clear error and process file
    setFamilyPhotoError("");
    const reader = new FileReader();
    reader.onload = (ev) => {
      setFamilyPhotoPreview(ev.target.result);
      setFamily("familyPhoto", ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  const openNew = () => {
    setForm({ ...EMPTY, familyId: families[0]?.id || "" });
    setEditing(null);
    setShowForm(true);
    setActiveTab("personal");
  };

  const openNewFamily = () => {
    setFamilyForm(EMPTY_FAMILY);
    setFamilyFormErrors({ headName: "", gender: "" });
    setFamilyPhotoPreview(null);
    setFamilyPhotoError("");
    setShowFamilyForm(true);
  };

  const restrictSpecialChars = (value) => {
    return value.replace(/[^a-zA-Z0-9\s.,'-]/g, "");
  };

  const restrictToLettersOnly = (value) => {
    return value.replace(/[^a-zA-Z\s]/g, "");
  };

  const restrictToNumbersOnly = (value) => {
    return value.replace(/[^0-9]/g, "");
  };

  const validateMemberForm = () => {
    const errors = {
      firstName: "",
      lastName: "",
      familyId: "",
      pincode: "",
      aadharNo: "",
      panNo: "",
    };
    let isValid = true;

    if (!form.firstName.trim()) {
      errors.firstName = "First name is required";
      isValid = false;
    }
    if (!form.familyId) {
      errors.familyId = "Family is required";
      isValid = false;
    }
    if (form.pincode && form.pincode.length < 6) {
      errors.pincode = "Pincode must be 6 digits";
      isValid = false;
    }
    if (form.aadharNo && form.aadharNo.length !== 12) {
      errors.aadharNo = "Aadhar number must be 12 digits";
      isValid = false;
    }
    if (form.panNo && form.panNo.length !== 10) {
      errors.panNo = "PAN number must be 10 characters";
      isValid = false;
    }

    setFormErrors(errors);
    return isValid;
  };

  const handleFamilyInputChange = (field, value) => {
    let filteredValue = value;
    if (field === "headName") {
      filteredValue = restrictToLettersOnly(value);
    } else {
      filteredValue = restrictSpecialChars(value);
    }
    setFamily(field, filteredValue);
    if (familyFormErrors[field])
      setFamilyFormErrors((p) => ({ ...p, [field]: "" }));
  };

  const saveFamily = async () => {
    const errors = {};
    let isValid = true;

    if (!familyForm.headName.trim()) {
      errors.headName = "Family head name is required";
      isValid = false;
    }
    if (!familyForm.gender) {
      errors.gender = "Gender is required";
      isValid = false;
    }

    setFamilyFormErrors(errors);
    if (!isValid) return;

    setSaving(true);
    try {
      const payload = { ...familyForm };

      payload.headName = payload.headName.trim();
      payload.headNamePrefix = payload.headPrefix?.trim() || null;

      delete payload.headPrefix;
      const { data } = await api.post("/families", {
        ...payload,
        churchId: currentChurchId,
      });
      setFamilies((p) => [...p, data]);
      setFamilyForm(EMPTY_FAMILY);
      setFamilyPhotoPreview(null);
      setFamilyPhotoError("");
      setShowFamilyForm(false);
      showSuccess({ message: "Family created successfully." });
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
    const clean = {
      ...EMPTY,
      ...m,
    };

    Object.keys(clean).forEach((key) => {
      if (clean[key] === null) {
        clean[key] = "";
      }
    });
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
    if (!validateMemberForm()) return;
    setSaving(true);
    try {
      const memberData = { ...form, churchId: currentChurchId };

      const today = new Date();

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

      if (
        user?.role === "SUPER_ADMIN" &&
        (!memberData.memberId || memberData.memberId.trim() === "")
      ) {
        const selectedFamily = families.find(
          (f) => f.id === memberData.familyId,
        );
        if (selectedFamily && selectedFamily.familyIdNo) {
          const familyIdNo = selectedFamily.familyIdNo
            .replace(/\D/g, "")
            .slice(-3);
          const familyIdPrefix = `FK${familyIdNo}`;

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

      if (memberData.courseDuration === "") memberData.courseDuration = null;
      if (
        memberData.courseDuration !== null &&
        memberData.courseDuration !== undefined
      ) {
        const n = Number(memberData.courseDuration);
        memberData.courseDuration = Number.isFinite(n) ? n : null;
      }

      if (memberData.educationYearLevel === "")
        memberData.educationYearLevel = null;
      if (
        memberData.educationYearLevel !== null &&
        memberData.educationYearLevel !== undefined
      ) {
        const n = Number(memberData.educationYearLevel);
        memberData.educationYearLevel = Number.isFinite(n) ? n : null;
      }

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

  const validateCurrentTab = () => {
    const errors = {};
    let isValid = true;

    if (activeTab === "personal") {
      if (!form.firstName.trim()) {
        errors.firstName = "First name is required";
        isValid = false;
      }
      if (!form.familyId) {
        errors.familyId = "Family is required";
        isValid = false;
      }
      if (form.aadharNo && form.aadharNo.length !== 12) {
        errors.aadharNo = "Aadhar number must be 12 digits";
        isValid = false;
      }
      if (form.panNo && form.panNo.length !== 10) {
        errors.panNo = "PAN number must be 10 characters";
        isValid = false;
      }
    }

    setFormErrors(errors);
    return isValid;
  };

  const handleTabChange = (tab) => {
    const currentIndex = TABS.indexOf(activeTab);
    const newIndex = TABS.indexOf(tab);

    // Allow going back to previous tabs without validation
    if (newIndex < currentIndex) {
      setActiveTab(tab);
      return;
    }

    // Validate current tab before moving forward
    if (!validateCurrentTab()) {
      return;
    }

    setActiveTab(tab);
  };

  const nextTab = () => {
    if (!validateCurrentTab()) return;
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
    const baseUrl = window.location.origin;
    const link = `${baseUrl}/form/${currentChurchId}`;
    setGeneratedLink(link);
    setShowShareModal(true);
  };

  const copyToClipboard = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(generatedLink);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = generatedLink;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        textarea.setSelectionRange(0, textarea.value.length);

        const copied = document.execCommand("copy");
        textarea.remove();

        if (!copied) {
          throw new Error("Clipboard copy failed");
        }
      }

      setCopyMessage({
        type: "success",
        text: "Link copied to clipboard!",
      });
      setTimeout(() => setCopyMessage(null), 3000);
    } catch (error) {
      console.error("Copy failed:", error);

      setCopyMessage({
        type: "error",
        text: "Unable to copy link. Please copy manually.",
      });
    }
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
  const exportToExcel = async () => {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Members Details");

      // Add headers
      const headers = [
        "Family ID",
        "Family Head Name",
        "Family Photo",
        "Member Photo",
        "Member Type",
        "Title",
        "First Name",
        "Last Name",
        "Full Name",
        "Relationship",
        "Gender",
        "Status",
        "Contact No",
        "WhatsApp No",
        "Door No/Building Name",
        "Street",
        "Area",
        "Area Code",
        "Taluk",
        "Pincode",
        "Full Address",
        "Date of Birth",
        "Age",
        "Date of Wedding",
        "Married Years",
        "Date of Baptism",
        "Baptised Years",
        "Education Type",
        "Current Level",
        "Education Year/Level",
        "Course Duration",
        "Occupation",
        "Work Status",
        "Business Profession",
        "Job Title",
        "Company/Business Name",
        "Office Address",
      ];
      worksheet.addRow(headers);

      // Style headers
      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true, size: 11 };
      headerRow.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFE0E0E0" },
      };

      // Add data rows
      let rowIndex = 2;
      for (const member of members) {
        const family = families.find((f) => f.id === member.familyId);
        const row = worksheet.addRow([
          family?.familyIdNo || "No Family",
          getFamilyHeadDisplayName(family),
          "", // Family Photo placeholder
          "", // Member Photo placeholder
          member.memberType || "",
          member.title || "",
          member.firstName || "",
          member.lastName || "",
          `${member.title || ""} ${member.firstName || ""} ${member.lastName || ""}`.trim(),
          member.relationship || "",
          member.gender || "",
          member.status || "",
          member.contactNo || "",
          member.whatsappNo || "",
          member.doorNoBuilding || "",
          member.street || "",
          member.area || "",
          member.areaCode || "",
          member.taluk || "",
          member.pincode || "",
          [
            member.doorNoBuilding,
            member.street,
            member.area,
            member.areaCode,
            member.taluk,
            member.pincode,
          ]
            .filter(Boolean)
            .join(", "),
          member.dob || "",
          member.age || "",
          member.dateOfWedding || "",
          member.marriedYears || "",
          member.dateOfBaptism || "",
          member.baptizedYears || "",
          member.educationType || "",
          member.currentLevel || "",
          member.educationYearLevel || "",
          member.courseDuration || "",
          member.occupation || "",
          member.workStatus || "",
          member.businessProfession || "",
          member.jobTitle || "",
          member.companyName || "",
          member.officeAddress || "",
        ]);

        // Set row height to accommodate photos
        row.height = 80;

        // Add family photo if available
        if (family?.familyPhoto) {
          try {
            const base64Data =
              family.familyPhoto.split(",")[1] || family.familyPhoto;
            const buffer = Buffer.from(base64Data, "base64");
            const imageId = workbook.addImage({
              buffer: buffer,
              extension: family.familyPhoto.startsWith("data:image/png")
                ? "png"
                : "jpeg",
            });
            worksheet.addImage(imageId, {
              tl: { col: 2, row: rowIndex - 1 },
              ext: { width: 80, height: 80 },
              editAs: "oneCell",
            });
          } catch (err) {
            console.error("Error adding family photo to Excel:", err);
          }
        }

        // Add member photo if available
        if (member.memberPhoto) {
          try {
            const base64Data =
              member.memberPhoto.split(",")[1] || member.memberPhoto;
            const buffer = Buffer.from(base64Data, "base64");
            const imageId = workbook.addImage({
              buffer: buffer,
              extension: member.memberPhoto.startsWith("data:image/png")
                ? "png"
                : "jpeg",
            });
            worksheet.addImage(imageId, {
              tl: { col: 3, row: rowIndex - 1 },
              ext: { width: 80, height: 80 },
              editAs: "oneCell",
            });
          } catch (err) {
            console.error("Error adding member photo to Excel:", err);
          }
        }

        rowIndex++;
      }

      // Set column widths
      worksheet.columns = [
        { width: 15 },
        { width: 20 },
        { width: 15 },
        { width: 15 },
        { width: 15 },
        { width: 12 },
        { width: 15 },
        { width: 15 },
        { width: 25 },
        { width: 15 },
        { width: 10 },
        { width: 12 },
        { width: 15 },
        { width: 15 },
        { width: 25 },
        { width: 25 },
        { width: 20 },
        { width: 12 },
        { width: 15 },
        { width: 10 },
        { width: 50 },
        { width: 15 },
        { width: 8 },
        { width: 15 },
        { width: 12 },
        { width: 15 },
        { width: 12 },
        { width: 15 },
        { width: 20 },
        { width: 15 },
        { width: 15 },
        { width: 25 },
        { width: 20 },
        { width: 25 },
        { width: 40 },
      ];

      // Generate and download
      const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const filename = `members_details_${timestamp}.xlsx`;
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
      showToast(`Download Successful ${filename}`);
    } catch (err) {
      console.error("Error exporting to Excel:", err);
      showToast({ type: "error", message: "Failed to export to Excel" });
    }
  };

  const statusColor = {
    MARRIED: "badge-blue",
    CHILDREN: "badge-green",
    YOUTH: "badge-amber",
    BABY: "badge-gray",
    WIDOW: "badge-purple",
    DIVORCED: "badge-red",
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

  const COUNTRY_OPTIONS = [
    { value: "IN", label: "🇮🇳 India +91" },
    { value: "US", label: "🇺🇸 USA +1" },
    { value: "GB", label: "🇬🇧 UK +44" },
    { value: "AU", label: "🇦🇺 Australia +61" },
    { value: "JP", label: "🇯🇵 Japan +81" },
    { value: "DE", label: "🇩🇪 Germany +49" },
    { value: "FR", label: "🇫🇷 France +33" },
    { value: "CN", label: "🇨🇳 China +86" },
    { value: "AE", label: "🇦🇪 UAE +971" },
    { value: "SA", label: "🇸🇦 Saudi +966" },
    { value: "SG", label: "🇸🇬 Singapore +65" },
    { value: "MY", label: "🇲🇾 Malaysia +60" },
    { value: "LK", label: "🇱🇰 Sri Lanka +94" },
    { value: "PK", label: "🇵🇰 Pakistan +92" },
    { value: "BD", label: "🇧🇩 Bangladesh +880" },
  ];

  const COUNTRY_LIMITS = {
    IN: 10,
    US: 10,
    GB: 10,
    AU: 9,
    JP: 10,
    DE: 10,
    FR: 9,
    CN: 11,
    AE: 9,
    SA: 9,
    SG: 8,
    MY: 10,
    LK: 9,
    PK: 10,
    BD: 10,
  };

  const handlePhoneChange = (val, country, fieldKey) => {
    const digits = val.replace(/\D/g, "");
    const maxDigits = COUNTRY_LIMITS[country] || 10;
    const limitedVal = digits.slice(0, maxDigits);
    set(fieldKey, limitedVal);
  };

  return (
    <div className={styles.wrapper}>
      {loading && <LoadingOverlay message="Loading members…" />}

      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Family Members</h1>
        </div>
        <div className={styles.buttonGroup}>
          <button className={styles.btnPrimary} onClick={openNew}>
            + Add Member
          </button>
          <button className={styles.btnSecondary} onClick={generateShareLink}>
            Share Link
          </button>
          <button
            className={styles.btnExcel}
            onClick={exportToExcel}
            disabled={loading || members.length === 0}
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

      {/* ── Add / Edit Member Modal ── */}
      {showForm && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 820 }}>
            <div className="modal-header">
              <h3>{editing ? "Edit Member" : "Add New Member"}</h3>
              <button
                className="btn btn-sm"
                onClick={() => setShowForm(false)}
                style={{
                  color: "#FFFFFF",
                  backgroundColor: "transparent",
                  border: "none",
                }}
                onMouseEnter={(e) =>
                  (e.target.style.backgroundColor = "transparent")
                }
                onMouseLeave={(e) =>
                  (e.target.style.backgroundColor = "transparent")
                }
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
                    onClick={() => handleTabChange(t)}
                  >
                    {tabLabel[t]}
                  </button>
                ))}
              </div>
            </div>

            <div className={`modal-body ${!editing ? "add-new-modal" : ""}`}>
              {/* Personal Tab */}
              {activeTab === "personal" && (
                <div className="form-grid form-grid-2">
                  <div className="form-section-title">Family & Identity</div>
                  <div className="form-group">
                    <label>Family *</label>
                    <div style={{ display: "flex", gap: 8 }}>
                      <select
                        value={form.familyId}
                        onChange={(e) => {
                          set("familyId", e.target.value);
                          if (formErrors.familyId)
                            setFormErrors({ ...formErrors, familyId: "" });
                        }}
                        style={{ flex: 1 }}
                      >
                        <option value="">— Select Family —</option>
                        {families.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.familyIdNo} – {getFamilyHeadDisplayName(f)}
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
                    {formErrors.familyId && (
                      <p
                        style={{
                          color: "#dc2626",
                          fontSize: "12px",
                          marginTop: "4px",
                          margin: "4px 0 0 0",
                        }}
                      >
                        {formErrors.familyId}
                      </p>
                    )}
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
                        disabled
                      />
                      <small
                        style={{
                          color: "#666",
                          display: "block",
                          marginTop: "5px",
                        }}
                      >
                        Auto-generated (FamilyID + sequence number)
                      </small>
                    </div>
                  )}
                  {/* ── CHANGED: First Name now uses toFirstUpperCase ── */}
                  <NameInputWithPrefix
                    label="First Name *"
                    nameValue={form.firstName}
                    prefixValue={form.firstNamePrefix || ""}
                    placeholderText="Enter first name"
                    error={formErrors.firstName}
                    onPrefixChange={(value) => set("firstNamePrefix", value)}
                    onNameChange={(value) => {
                      const val = value.replace(/[^A-Za-z ]/g, "");
                      set("firstName", toFirstUpperCase(val));
                      if (formErrors.firstName)
                        setFormErrors({ ...formErrors, firstName: "" });
                    }}
                    restrictFn={(value) => {
                      const val = value.replace(/[^A-Za-z ]/g, "");
                      return toFirstUpperCase(val);
                    }}
                  />
                  {/* ── CHANGED: Last Name now uses toFirstUpperCase ── */}
                  <div className="form-group">
                    <label>Last Name </label>
                    <input
                      value={form.lastName}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^A-Za-z ]/g, "");
                        set("lastName", toFirstUpperCase(val));
                        if (formErrors.lastName)
                          setFormErrors({ ...formErrors, lastName: "" });
                      }}
                      placeholder="Enter last name"
                    />
                    {formErrors.lastName && (
                      <p
                        style={{
                          color: "#dc2626",
                          fontSize: "12px",
                          marginTop: "4px",
                          margin: "4px 0 0 0",
                        }}
                      >
                        {formErrors.lastName}
                      </p>
                    )}
                  </div>
                  <div className="form-group">
                    <label>Father Name</label>
                    <input
                      value={form.fatherName || ""}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^A-Za-z ]/g, "");
                        set("fatherName", toFirstUpperCase(val));
                      }}
                      placeholder="Enter father name"
                    />
                  </div>

                  <div className="form-group">
                    <label>Member Photo</label>
                    <div
                      style={{
                        display: "flex",
                        gap: "20px",
                        alignItems: "flex-start",
                      }}
                    >
                      {form.memberPhoto && (
                        <div style={{ flexShrink: 0 }}>
                          <img
                            src={form.memberPhoto}
                            alt="Member"
                            style={{
                              width: "120px",
                              height: "120px",
                              objectFit: "cover",
                              borderRadius: "8px",
                              border: "2px solid #e5e7eb",
                              boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                            }}
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => set("memberPhoto", "")}
                            style={{ marginTop: 8, width: "100%" }}
                          >
                            Remove Photo
                          </button>
                        </div>
                      )}
                      <div style={{ flex: 1 }}>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          style={{ display: "none" }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;

                            if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
                              setMemberPhotoError(
                                "Photo: Only PNG and JPG images are allowed.",
                              );
                              e.target.value = "";
                              return;
                            }

                            if (file.size > MAX_IMAGE_SIZE_BYTES) {
                              setMemberPhotoError(
                                "Photo: image must be less than 5MB. Please choose a smaller image.",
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
                        />
                        {memberPhotoError && (
                          <small
                            style={{
                              display: "block",
                              color: "#b7791f",
                              marginTop: "8px",
                              fontSize: "13px",
                              lineHeight: "1.6",
                            }}
                          >
                            ⚠ {memberPhotoError}
                          </small>
                        )}
                        <button
                          type="button"
                          className="btn btn-outline"
                          onClick={() => fileInputRef.current?.click()}
                          style={{ marginBottom: "8px" }}
                        >
                          Choose File
                        </button>
                        <div style={{ fontSize: "12px", color: "#6b7280" }}>
                          {form.memberPhoto
                            ? "Click to change photo"
                            : "Select an image file"}
                        </div>
                      </div>
                    </div>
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
                        if (formErrors.aadharNo)
                          setFormErrors({ ...formErrors, aadharNo: "" });
                      }}
                      placeholder="Enter 12-digit Aadhar number"
                      maxLength={12}
                    />
                    {formErrors.aadharNo && (
                      <p
                        style={{
                          color: "#dc2626",
                          fontSize: "12px",
                          marginTop: "4px",
                          margin: "4px 0 0 0",
                        }}
                      >
                        {formErrors.aadharNo}
                      </p>
                    )}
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
                        if (formErrors.panNo)
                          setFormErrors({ ...formErrors, panNo: "" });
                      }}
                      placeholder="Enter 10-character PAN number"
                      maxLength={10}
                    />
                    {formErrors.panNo && (
                      <p
                        style={{
                          color: "#dc2626",
                          fontSize: "12px",
                          marginTop: "4px",
                          margin: "4px 0 0 0",
                        }}
                      >
                        {formErrors.panNo}
                      </p>
                    )}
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
                        if (newStatus !== "MARRIED") set("dateOfWedding", "");
                      }}
                    >
                      <option value="MARRIED">Married</option>
                      <option value="CHILDREN">Children</option>
                      <option value="YOUTH">Youth</option>
                      <option value="BABY">Baby</option>
                      <option value="WIDOW">Widow</option>
                      <option value="DIVORCED">Divorced</option>
                    </select>
                  </div>

                  {/* Contact No */}
                  <div className="form-group">
                    <label>Contact No</label>
                    <div
                      style={{ display: "flex", gap: 8, alignItems: "center" }}
                    >
                      <select
                        value={contactCountry}
                        onChange={(e) => {
                          setContactCountry(e.target.value);
                          set("contactNo", "");
                        }}
                        style={{
                          padding: "8px",
                          border: "1px solid #ddd",
                          borderRadius: "4px",
                          width: "120px",
                          fontSize: "12px",
                        }}
                      >
                        {COUNTRY_OPTIONS.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        value={form.contactNo}
                        onChange={(e) =>
                          handlePhoneChange(
                            e.target.value,
                            contactCountry,
                            "contactNo",
                          )
                        }
                        placeholder="Phone number"
                        style={{
                          flex: 1,
                          padding: "8px",
                          border: "1px solid #ddd",
                          borderRadius: "4px",
                          minWidth: "200px",
                          borderColor:
                            form.contactNo &&
                            !parsePhoneNumberFromString(
                              form.contactNo,
                              contactCountry,
                            )?.isValid()
                              ? "red"
                              : "#ddd",
                        }}
                      />
                    </div>
                  </div>

                  {/* WhatsApp No */}
                  <div className="form-group">
                    <label>WhatsApp No</label>
                    <div
                      style={{ display: "flex", gap: 8, alignItems: "center" }}
                    >
                      <select
                        value={whatsappCountry}
                        onChange={(e) => {
                          setWhatsappCountry(e.target.value);
                          set("whatsappNo", "");
                        }}
                        style={{
                          padding: "8px",
                          border: "1px solid #ddd",
                          borderRadius: "4px",
                          width: "120px",
                          fontSize: "12px",
                        }}
                      >
                        {COUNTRY_OPTIONS.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        value={form.whatsappNo}
                        onChange={(e) =>
                          handlePhoneChange(
                            e.target.value,
                            whatsappCountry,
                            "whatsappNo",
                          )
                        }
                        placeholder="WhatsApp number"
                        style={{
                          flex: 1,
                          padding: "8px",
                          border: "1px solid #ddd",
                          borderRadius: "4px",
                          minWidth: "200px",
                          borderColor:
                            form.whatsappNo &&
                            !parsePhoneNumberFromString(
                              form.whatsappNo,
                              whatsappCountry,
                            )?.isValid()
                              ? "red"
                              : "#ddd",
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Address Tab */}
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
                      placeholder="Enter street name"
                    />
                  </div>
                  <div className="form-group">
                    <label>Area</label>
                    <input
                      value={form.area}
                      onChange={(e) =>
                        set("area", restrictToLettersOnly(e.target.value))
                      }
                      placeholder="Enter area name"
                    />
                  </div>
                  <div className="form-group">
                    <label>Area Code No.</label>
                    <input
                      value={form.areaCode}
                      onChange={(e) => set("areaCode", e.target.value)}
                      placeholder="Enter area code"
                    />
                  </div>
                  <div className="form-group">
                    <label>Taluk</label>
                    <input
                      value={form.taluk}
                      onChange={(e) =>
                        set("taluk", restrictToLettersOnly(e.target.value))
                      }
                      placeholder="Enter taluk name"
                    />
                  </div>
                  <div className="form-group">
                    <label>Pincode</label>
                    <input
                      value={form.pincode}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      onChange={(e) => {
                        set(
                          "pincode",
                          String(e.target.value || "")
                            .replace(/\D/g, "")
                            .slice(0, 6),
                        );
                        if (formErrors.pincode)
                          setFormErrors({ ...formErrors, pincode: "" });
                      }}
                      placeholder="Enter 6-digit pincode"
                    />
                    {formErrors.pincode && (
                      <p
                        style={{
                          color: "#dc2626",
                          fontSize: "12px",
                          marginTop: "4px",
                          margin: "4px 0 0 0",
                        }}
                      >
                        {formErrors.pincode}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Dates Tab */}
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

              {/* Education Tab */}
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
                        if (v === "School") set("courseDuration", "");
                      }}
                    >
                      <option value="">— Select —</option>
                      <option value="School">School</option>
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
                    <div className="form-group">
                      <label>Course Duration (Years)</label>
                      <input
                        type="number"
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
              )}

              {/* Occupation Tab */}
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
                      <option value="UNEMPLOYED">Unemployed</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  {form.occupation !== "STUDENT" &&
                    form.occupation !== "DROPOUT" &&
                    form.occupation !== "UNEMPLOYED" && (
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
                        placeholder="e.g., Retail, Manufacturing, Services"
                      />
                    </div>
                  )}
                  {form.occupation === "WORK" && (
                    <div className="form-group" style={{ gridColumn: "1/-1" }}>
                      <label>Job Title</label>
                      <input
                        value={form.jobTitle}
                        onChange={(e) => set("jobTitle", e.target.value)}
                        placeholder="e.g., Software Engineer, Manager"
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
                          placeholder="Enter company name"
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
                          placeholder="Enter office address"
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

      {/* ── Add New Family Modal ── */}
      {showFamilyForm && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 480 }}>
            <div className="modal-header">
              <h3>Add New Family</h3>
              <button
                className="btn btn-sm"
                onClick={() => {
                  setShowFamilyForm(false);
                  setFamilyPhotoPreview(null);
                  setFamilyPhotoError("");
                  setFamilyFormErrors({ headName: "", gender: "" });
                }}
                style={{
                  color: "#FFFFFF",
                  backgroundColor: "transparent",
                  border: "none",
                }}
                onMouseEnter={(e) =>
                  (e.target.style.backgroundColor = "transparent")
                }
                onMouseLeave={(e) =>
                  (e.target.style.backgroundColor = "transparent")
                }
              >
                ✕
              </button>
            </div>
            <div className="modal-body add-new-modal">
              <div className="form-grid form-grid-2">
                <div className="form-group">
                  <label>Family ID No. *</label>
                  {/* Read-only: auto-generated by backend */}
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
                  <NameInputWithPrefix
                    label="Family Head Name *"
                    nameValue={familyForm.headName}
                    prefixValue={familyForm.headPrefix}
                    placeholderText="Enter family head name"
                    error={familyFormErrors.headName}
                    onPrefixChange={(value) =>
                      handleFamilyInputChange("headPrefix", value)
                    }
                    onNameChange={(value) =>
                      handleFamilyInputChange("headName", value)
                    }
                    restrictFn={(value) => value.replace(/[^A-Za-z ]/g, "")}
                  />
                </div>
                {/* ✅ MERGED: Gender field from Doc 2 */}
                <div className="form-group">
                  <label>Gender *</label>
                  <select
                    value={familyForm.gender}
                    onChange={(e) => {
                      setFamily("gender", e.target.value);
                      if (familyFormErrors.gender)
                        setFamilyFormErrors((p) => ({ ...p, gender: "" }));
                    }}
                  >
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                  </select>
                  {familyFormErrors.gender && (
                    <p
                      style={{
                        color: "#dc2626",
                        fontSize: "12px",
                        marginTop: "4px",
                        margin: "4px 0 0 0",
                      }}
                    >
                      {familyFormErrors.gender}
                    </p>
                  )}
                </div>
              </div>
              {/* Family Photo Upload Section */}
              <div
                style={{
                  marginTop: "20px",
                  paddingTop: "20px",
                  borderTop: "1px solid #e0e0e0",
                }}
              >
                <label
                  style={{
                    display: "block",
                    marginBottom: "10px",
                    fontWeight: "500",
                    color: "#333",
                  }}
                >
                  Family Photo
                </label>
                <div
                  style={{
                    display: "flex",
                    gap: "15px",
                    alignItems: "flex-start",
                  }}
                >
                  {/* File input */}
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={handleFamilyPhotoChange}
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      border: "1px solid #d0d0d0",
                      borderRadius: "4px",
                      cursor: "pointer",
                    }}
                  />
                  {/* Preview */}
                  {familyPhotoPreview && (
                    <img
                      src={familyPhotoPreview}
                      alt="Family preview"
                      style={{
                        width: "80px",
                        height: "80px",
                        objectFit: "cover",
                        borderRadius: "4px",
                        border: "1px solid #d0d0d0",
                      }}
                    />
                  )}
                </div>
                {familyPhotoError && (
                  <p
                    style={{
                      color: "#ef4444",
                      fontSize: "12px",
                      marginTop: "8px",
                    }}
                  >
                    {familyPhotoError}
                  </p>
                )}
                <p
                  style={{ color: "#666", fontSize: "12px", marginTop: "8px" }}
                >
                  JPG or PNG, max 5MB
                </p>
              </div>
            </div>
            <div className="modal-footer modal-footer--plain">
              <button
                className="btn btn-outline"
                onClick={() => {
                  setShowFamilyForm(false);
                  setFamilyFormErrors({ headName: "", gender: "" });
                  setShowForm(true);
                  setActiveTab("personal");
                }}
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

      {/* ── Table Card ── */}
      <div className={styles.card}>
        {/* Active Filters Banner */}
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
                const labelMap = {
                  startDate: "Start Date",
                  endDate: "End Date",
                  minAge: "Min Age",
                  maxAge: "Max Age",
                  familyId: "Family ID",
                  familyName: "Family Name",
                  memberName: "Member Name",
                  relation: "Relation",
                  gender: "Gender",
                };
                const label =
                  labelMap[k] ||
                  k
                    .replace(/([A-Z])/g, " $1")
                    .replace(/^./, (s) => s.toUpperCase());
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
                    <strong>{label}:</strong> {String(v)}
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
              onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
            >
              Clear All
            </button>
          </div>
        )}

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Family ID</th>
                <th>Family Head</th>
                <th>Name</th>
                <th>Relation</th>
                <th>Gender</th>
                <th>Status</th>
                <th>View</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className={styles.empty}>
                    Loading…
                  </td>
                </tr>
              ) : paginatedMembers.length === 0 ? (
                <tr>
                  <td colSpan={8} className={styles.empty}>
                    No members found.{" "}
                    <button onClick={openNew} className={styles.emptyLink}>
                      Add a member
                    </button>
                  </td>
                </tr>
              ) : (
                paginatedMembers.map((m) => (
                  <tr key={m.id}>
                    <td className={styles.familyId}>
                      {m.family?.familyIdNo || "—"}
                    </td>
                    <td className={styles.headName}>
                      {getFamilyHeadDisplayName(m.family)}
                    </td>
                    <td className={styles.headName}>
                      {m.firstName} {m.lastName}
                    </td>
                    <td>{m.relationship || "—"}</td>
                    <td>{m.gender === "MALE" ? "Male" : "Female"}</td>
                    <td>
                      <span
                        className={`badge ${statusColor[m.status] || "badge-gray"}`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className={styles.btnView}
                        title="View member"
                        onClick={() => handleViewMember(m)}
                      >
                        <img src="\images\view.png" alt="view" />
                      </button>
                    </td>
                    <td>
                      <div className={styles.actionButtons}>
                        <button
                          className="btn btn-sm"
                          onClick={() => openEdit(m)}
                          title="Edit"
                        >
                          <img src="\images\edit.png" alt="edit" />
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => downloadMemberPdf(m)}
                          title="Download PDF"
                        >
                          <img src="\images\pdf.png" alt="pdf" />
                        </button>
                        <button
                          className="btn btn-sm"
                          onClick={() => del(m.id)}
                          title="Delete"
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

      {/* Family Members View Modal */}
      <FamilyMembersViewModal
        open={showViewModal}
        onClose={() => setShowViewModal(false)}
        member={selectedMember}
        onEdit={() => {
          setShowViewModal(false);
          openEdit(selectedMember);
        }}
        onDelete={() => {
          setShowViewModal(false);
          del(selectedMember.id);
        }}
      />

      {/* Share Link Modal */}
      {showShareModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3>Share Member Form Link</h3>
              <button
                className="btn btn-sm"
                onClick={() => {
                  setShowShareModal(false);
                  setCopyMessage(null);
                }}
                style={{
                  color: "#FFFFFF",
                  backgroundColor: "transparent",
                  border: "none",
                }}
                onMouseEnter={(e) =>
                  (e.target.style.backgroundColor = "transparent")
                }
                onMouseLeave={(e) =>
                  (e.target.style.backgroundColor = "transparent")
                }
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
              {copyMessage && (
                <div
                  style={{
                    marginBottom: 16,
                    padding: 12,
                    backgroundColor:
                      copyMessage.type === "success" ? "#d1fae5" : "#fee2e2",
                    border: `1px solid ${copyMessage.type === "success" ? "#10b981" : "#ef4444"}`,
                    borderRadius: 6,
                    color:
                      copyMessage.type === "success" ? "#065f46" : "#991b1b",
                    fontSize: 13,
                  }}
                >
                  {copyMessage.text}
                </div>
              )}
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
                onClick={() => {
                  setShowShareModal(false);
                  setCopyMessage(null);
                }}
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
            background: "rgba(0,0,0,0.5)",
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
            {/* Filter Header */}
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
                Family Members Filter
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

            {/* Filter Body */}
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
              {[
                {
                  key: "startDate",
                  label: "Start Date (DOB/Baptism)",
                  icon: "bi-calendar3",
                  type: "date",
                },
                {
                  key: "endDate",
                  label: "End Date (DOB/Baptism)",
                  icon: "bi-calendar3",
                  type: "date",
                },
              ].map(({ key, label, icon, type }) => (
                <div
                  key={key}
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
                    {label}
                  </label>
                  <div
                    style={{
                      position: "relative",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <i
                      className={`bi ${icon}`}
                      style={{
                        position: "absolute",
                        left: 14,
                        color: "#64748B",
                        fontSize: 15,
                      }}
                    />
                    <input
                      type={type}
                      value={tempFilters[key] || ""}
                      onChange={(e) =>
                        setTempFilters((prev) => ({
                          ...prev,
                          [key]: e.target.value,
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
              ))}

              {/* Age Range */}
              {[
                { key: "minAge", label: "Min Age", placeholder: "e.g. 18" },
                { key: "maxAge", label: "Max Age", placeholder: "e.g. 65" },
              ].map(({ key, label, placeholder }) => (
                <div
                  key={key}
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
                    {label}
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
                      type="number"
                      placeholder={placeholder}
                      value={tempFilters[key] || ""}
                      onChange={(e) =>
                        setTempFilters((prev) => ({
                          ...prev,
                          [key]: e.target.value,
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
              ))}

              {/* Gender */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#475569",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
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
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>
              </div>

              {/* ✅ MERGED: Family ID filter from Doc 1 */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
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

              {/* ✅ MERGED: Family Name filter from Doc 1 */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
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

              {/* ✅ MERGED: Member Name filter from Doc 1 */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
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

              {/* ✅ MERGED: Relation filter from Doc 1 */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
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

              {/* Marital Status */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#475569",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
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
                  <option value="MARRIED">Married</option>
                  <option value="SINGLE">Single</option>
                  <option value="WIDOW">Widow</option>
                  <option value="WIDOWER">Widower</option>
                  <option value="DIVORCED">Divorced</option>
                </select>
              </div>

              {/* Member Type */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#475569",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                  }}
                >
                  Member Type
                </label>
                <select
                  value={tempFilters.memberType || ""}
                  onChange={(e) =>
                    setTempFilters((prev) => ({
                      ...prev,
                      memberType: e.target.value,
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
                  <option value="REGULAR">Regular</option>
                  <option value="SPECIAL">Special</option>
                  <option value="GUEST">Guest</option>
                </select>
              </div>

              {/* Relationship */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#475569",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                  }}
                >
                  Relationship
                </label>
                <select
                  value={tempFilters.relationship || ""}
                  onChange={(e) =>
                    setTempFilters((prev) => ({
                      ...prev,
                      relationship: e.target.value,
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
                  <option value="HEAD">Head of Family</option>
                  <option value="WIFE">Wife</option>
                  <option value="SON">Son</option>
                  <option value="DAUGHTER">Daughter</option>
                  <option value="FATHER">Father</option>
                  <option value="MOTHER">Mother</option>
                  <option value="BROTHER">Brother</option>
                  <option value="SISTER">Sister</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              {/* Occupation */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#475569",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                  }}
                >
                  Occupation
                </label>
                <div
                  style={{
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <i
                    className="bi bi-pencil-square"
                    style={{
                      position: "absolute",
                      left: 14,
                      color: "#64748B",
                      fontSize: 15,
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Filter by occupation..."
                    value={tempFilters.occupation || ""}
                    onChange={(e) =>
                      setTempFilters((prev) => ({
                        ...prev,
                        occupation: e.target.value,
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

              {/* Contact No */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#475569",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                  }}
                >
                  Contact No.
                </label>
                <div
                  style={{
                    position: "relative",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <i
                    className="bi bi-telephone"
                    style={{
                      position: "absolute",
                      left: 14,
                      color: "#64748B",
                      fontSize: 15,
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Filter by phone..."
                    value={tempFilters.contactNo || ""}
                    onChange={(e) =>
                      setTempFilters((prev) => ({
                        ...prev,
                        contactNo: e.target.value,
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

            {/* Filter Footer */}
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
  );
}

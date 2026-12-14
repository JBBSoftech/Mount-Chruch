"use client";

import { useEffect, useState } from "react";
import api from "../../../../lib/api";
import { useActionModal } from "../../../../context/ActionModalContext";
import { useToast } from "../../../../context/ToastContext";
import jsPDF from "jspdf";
import dtStyles from "../../../../styles/dataTable.module.css";
import MissionaryDirectorySection from "../../../../components/management/MissionaryDirectorySection";
import MissionaryViewDetails from "../../../../components/management/MissionaryViewDetails";
import MissionaryRecordFormFields from "../../../../components/management/MissionaryRecordFormFields";
import ManagementFormModal from "../../../../components/management/ManagementFormModal";
import adminStyles from "../../../../styles/admin.module.css";
import { usePageSearch } from "../../../../hooks/usePageSearch";
import "bootstrap-icons/font/bootstrap-icons.css";
import { checkImageFile } from "../../../../lib/fileHelpers";

// ─── File validation constants ───

const ALLOWED_REPORT_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const MAX_FILE_SIZE_LABEL = "5MB";

// Helper function to extract prefix from name
const extractPrefixAndName = (fullName) => {
  if (!fullName) return { prefix: "", name: "" };
  const prefixMatch = /^((Mr|Mrs|Ms))\s+(.+)$/.exec(fullName);
  if (prefixMatch) {
    return { prefix: prefixMatch[1], name: prefixMatch[3] };
  }
  return { prefix: "", name: fullName };
};

const emptyMissionaryForm = () => ({
  existingMissionaryId: "",
  state: "",
  field: "",
  name: "",
  namePrefix: "",
  fatherName: "",
  fatherNamePrefix: "",
  gender: "",
  dob: "",
  bloodGroup: "",
  maritalStatus: "",
  yearsOfMinistry: "",
  address: "",
  city: "",
  pincode: "",
  phone: "",
  whatsapp: "",
  email: "",
  panNo: "",
  aadharNo: "",
  familyPhoto: "",
  upload: "",
  spouseName: "",
  spouseNamePrefix: "",
  spouseDob: "",
  children: [{ childName: "", childNamePrefix: "", dob: "", study: "" }],
  reportMonth: "",
  sponsorName: "",
  sponsorIsMember: true,
  amount: "",
  missionaryAcNo: "",
  acName: "",
  ifscCode: "",
  reportReceived: false,
  receivedDate: "",
});

export default function MissionaryMonthlyReportPage() {
  const { confirmDelete, showSuccess } = useActionModal();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [missionaries, setMissionaries] = useState([]);
  const [loadingMissionaries, setLoadingMissionaries] = useState(true);
  const [editingMissionaryId, setEditingMissionaryId] = useState(null);
  const directorySearch = usePageSearch();
  const [viewMissionary, setViewMissionary] = useState(null);
  const [showRecordModal, setShowRecordModal] = useState(false);

  const toMonthInputValue = (d) => {
    if (!d) return "";
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "";
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  };

  const toDateInputValue = (d) => {
    if (!d) return "";
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return "";
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const day = String(dt.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };

  const [form, setForm] = useState(emptyMissionaryForm);
  const [formErrors, setFormErrors] = useState({});
  const [familyPhotoError, setFamilyPhotoError] = useState("");
  const [reportUploadError, setReportUploadError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoadingMissionaries(true);
      try {
        const { data } = await api.get("/missionaries");
        setMissionaries(Array.isArray(data) ? data : []);
      } catch (err) {
        setMsg({
          type: "danger",
          text: err.response?.data?.message || "Failed to load missionaries",
        });
      } finally {
        setLoadingMissionaries(false);
      }
    };
    load();
  }, []);

  const reloadMissionaries = async () => {
    const { data } = await api.get("/missionaries");
    setMissionaries(Array.isArray(data) ? data : []);
  };

  const setField = (name, value) => {
    setForm((p) => ({ ...p, [name]: value }));
    if (formErrors[name]) setFormErrors((p) => ({ ...p, [name]: "" }));
  };

  const setChildField = (index, name, value) => {
    setForm((p) => {
      const next = { ...p };
      const children = [...(next.children || [])];
      children[index] = { ...(children[index] || {}), [name]: value };
      next.children = children;
      return next;
    });
  };

  const addChildRow = () => {
    setForm((p) => ({
      ...p,
      children: [
        ...(p.children || []),
        { childName: "", childNamePrefix: "", dob: "", study: "" },
      ],
    }));
  };

  const removeChildRow = (index) => {
    setForm((p) => {
      const children = [...(p.children || [])];
      children.splice(index, 1);
      return {
        ...p,
        children: children.length
          ? children
          : [{ childName: "", childNamePrefix: "", dob: "", study: "" }],
      };
    });
  };

  const uploadFile = async (file) => {
    const fd = new FormData();
    fd.append("file", file);
    const { data } = await api.post("/upload/single", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data?.url || "";
  };

  const onFamilyPhotoPick = async (file) => {
    if (!file) return;

    const warning = checkImageFile(file, "Family photo");
    if (warning) {
      setFamilyPhotoError(warning);
      return;
    }

    setFamilyPhotoError("");

    try {
      setMsg(null);
      const url = await uploadFile(file);
      setField("familyPhoto", url);
    } catch (err) {
      setFamilyPhotoError(
        err.response?.status === 413
          ? "File is too large for the server."
          : err.response?.data?.message || "Family photo upload failed.",
      );
    }
  };

  const onReportUploadPick = async (file) => {
    if (!file) return;

    // 1. Type check — images, PDF, DOC, DOCX
    if (!ALLOWED_REPORT_TYPES.includes(file.type)) {
      setReportUploadError(
        "Only images (PNG, JPG), PDF, and DOCX files are allowed.",
      );
      return;
    }

    // 2. Size check — max 5 MB
    if (file.size > 5 * 1024 * 1024) {
      setReportUploadError("Please upload a file within 5MB");
      return;
    }

    // All checks passed — clear error and upload
    setReportUploadError("");
    try {
      setMsg(null);
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await api.post("/upload/missionary-report", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const url = data?.url || "";
      setField("upload", url);
    } catch (err) {
      setMsg({
        type: "danger",
        text: err.response?.data?.message || "Report upload failed",
      });
    }
  };

  const validate = () => {
    const errors = {};
    let isValid = true;

    if (!String(form.name || "").trim()) {
      errors.name = "Name is required";
      isValid = false;
    }
    if (!String(form.phone || "").trim()) {
      errors.phone = "Phone is required";
      isValid = false;
    } else if (form.phone.length < 10) {
      errors.phone = "Phone must be 10 digits";
      isValid = false;
    }
    if (form.aadharNo && form.aadharNo.length !== 12) {
      errors.aadharNo = "Aadhar must be exactly 12 digits";
      isValid = false;
    }
    if (form.panNo && form.panNo.length !== 10) {
      errors.panNo = "PAN must be exactly 10 characters";
      isValid = false;
    }
    if (form.ifscCode && form.ifscCode.length !== 11) {
      errors.ifscCode = "IFSC code must be exactly 11 characters";
      isValid = false;
    }

    setFormErrors(errors);
    return isValid;
  };

  const buildMonthlyReport = () => ({
    reportMonth: form.reportMonth ? `${form.reportMonth}-01` : undefined,
    sponsorName: form.sponsorName || undefined,
    sponsorIsMember: !!form.sponsorIsMember,
    amount: form.amount || undefined,
    missionaryAcNo: form.missionaryAcNo || undefined,
    acName: form.acName || undefined,
    ifscCode: form.ifscCode || undefined,
    upload: form.upload || undefined,
    reportReceived: !!form.reportReceived,
    receivedDate: form.receivedDate || undefined,
    familyPhoto: form.familyPhoto || undefined,
  });

  const loadMissionaryIntoForm = (m) => {
    if (!m) return;
    setEditingMissionaryId(m.id);

    const nameParts = extractPrefixAndName(m.name);
    const fatherNameParts = extractPrefixAndName(m.fatherName);
    const spouseNameParts = extractPrefixAndName(m.spouseName);

    setForm({
      ...emptyMissionaryForm(),
      existingMissionaryId: m.id,
      state: m.state || "",
      field: m.field || "",
      name: nameParts.name,
      namePrefix: nameParts.prefix,
      fatherName: fatherNameParts.name,
      fatherNamePrefix: fatherNameParts.prefix,
      gender: m.gender || "",
      dob: toDateInputValue(m.dob),
      bloodGroup: m.bloodGroup || "",
      maritalStatus: m.maritalStatus || "",
      yearsOfMinistry: m.yearsOfMinistry ?? "",
      address: m.address || "",
      city: m.city || "",
      pincode: m.pincode || "",
      phone: m.phone || "",
      whatsapp: m.whatsapp || "",
      email: m.email || "",
      panNo: m.panNo || "",
      aadharNo: m.aadharNo || "",
      familyPhoto: m.familyPhoto || m.reportFamilyPhoto || "",
      upload: m.upload || m.reportFile || "",
      spouseName: spouseNameParts.name,
      spouseNamePrefix: spouseNameParts.prefix,
      spouseDob: toDateInputValue(m.spouseDob),
      children:
        Array.isArray(m.children) && m.children.length
          ? m.children.map((c) => {
              const childNameParts = extractPrefixAndName(c?.childName);
              return {
                childName: childNameParts.name,
                childNamePrefix: childNameParts.prefix,
                dob: toDateInputValue(c?.dob),
                study: c?.study || "",
              };
            })
          : [{ childName: "", childNamePrefix: "", dob: "", study: "" }],
      reportMonth: toMonthInputValue(m.reportMonth),
      sponsorName: m.sponsorName || "",
      sponsorIsMember:
        m.sponsorIsMember !== undefined ? !!m.sponsorIsMember : true,
      amount: m.amount ?? m.Amount ?? "",
      missionaryAcNo: m.missionaryAcNo || "",
      acName: m.acName || m.AcName || "",
      ifscCode: m.ifscCode || "",
      reportReceived: !!m.reportReceived,
      receivedDate: toDateInputValue(m.receivedDate),
    });
  };

  const resetMissionaryForm = () => {
    setEditingMissionaryId(null);
    setForm(emptyMissionaryForm());
    setFamilyPhotoError("");
    setReportUploadError("");
  };

  const openAddMissionary = () => {
    resetMissionaryForm();
    setShowRecordModal(true);
  };

  const openEditMissionary = (m) => {
    setViewMissionary(null);
    loadMissionaryIntoForm(m);
    setShowRecordModal(true);
  };

  const closeRecordModal = () => {
    setShowRecordModal(false);
    resetMissionaryForm();
    setMsg(null);
  };

  const deleteMissionary = async (id) => {
    if (!id) return;
    const ok = await confirmDelete({
      message: "Are you Sure you want to Delete this missionary?",
    });
    if (!ok) return;
    setSaving(true);
    try {
      await api.delete(`/missionaries/${id}`);
      await reloadMissionaries();
      if (editingMissionaryId === id) resetMissionaryForm();
      if (viewMissionary?.id === id) setViewMissionary(null);
      showSuccess({ message: "Missionary deleted successfully." });
      setMsg({ type: "success", text: "Missionary deleted successfully" });
    } catch (err) {
      setMsg({
        type: "danger",
        text: err.response?.data?.message || "Failed to delete missionary",
      });
    } finally {
      setSaving(false);
    }
  };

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

  // PDF Export (using jsPDF)
  const exportMissionariesPdf = async () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 40;

    // Add church logo if available
    try {
      const { data: churchInfo } = await api.get("/churches/my-church");
      if (churchInfo?.logo) {
        try {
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
        } catch (err) {
          console.error("Logo load failed for PDF:", err.message);
        }
      }
    } catch (err) {
      console.error("Church info fetch failed for PDF:", err.message);
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Missionary Directory", 40, y);
    y += 24;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    missionaries.forEach((m, i) => {
      if (y > 760) {
        doc.addPage();
        y = 40;
      }
      const line = `${i + 1}. ${m.name || ""} | ${m.gender || ""} | ${m.phone || ""} | ${m.address || ""}`;
      doc.text(line.slice(0, 100), 40, y);
      y += 14;
    });
    doc.save(
      `missionary_directory_${new Date().toISOString().slice(0, 10)}.pdf`,
    );
    showToast("Download Successful missionary_directory.pdf");
  };

  // Excel Export (using xlsx)
  const exportMissionariesExcel = () => {
    const XLSX = require("xlsx");
    const data = missionaries.map((m, i) => ({
      No: i + 1,
      State: m.state || "",
      Field: m.field || "",
      Name: m.name || "",
      "Father Name": m.fatherName || "",
      Gender: m.gender || "",
      "Date of Birth": m.dob || "",
      "Blood Group": m.bloodGroup || "",
      "Marital Status": m.maritalStatus || "",
      "Years of Ministry": m.yearsOfMinistry || "",
      Address: m.address || "",
      City: m.city || "",
      Pincode: m.pincode || "",
      Phone: m.phone || "",
      WhatsApp: m.whatsapp || "",
      Email: m.email || "",
      "PAN No": m.panNo || "",
      "Aadhar No": m.aadharNo || "",
      "Family Photo": m.familyPhoto || "",
      "Report Upload": m.upload || m.reportFile || "",
      "Spouse Name": m.spouseName || "",
      "Spouse DOB": m.spouseDob || "",
      Children:
        Array.isArray(m.children) && m.children.length
          ? m.children
              .map(
                (c) =>
                  `${c.childName || ""} (${c.dob || ""}, ${c.study || ""})`,
              )
              .join("; ")
          : "",
      "Report Month": m.reportMonth || "",
      "Sponsor Name": m.sponsorName || "",
      "Sponsor Is Member":
        m.sponsorIsMember !== undefined
          ? m.sponsorIsMember
            ? "Yes"
            : "No"
          : "",
      Amount: m.amount || m.Amount || "",
      "Missionary AC No": m.missionaryAcNo || "",
      "AC Name": m.acName || m.AcName || "",
      "IFSC Code": m.ifscCode || "",
      "Report Received": m.reportReceived ? "Yes" : "No",
      "Received Date": m.receivedDate || "",
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Missionaries");
    XLSX.writeFile(
      wb,
      `missionary_directory_${new Date().toISOString().slice(0, 10)}.xlsx`,
    );
    showToast("Download Successful missionary_directory.xlsx");
  };

  const buildMissionaryPayload = () => ({
    state: form.state || undefined,
    field: form.field || undefined,
    name: [form.namePrefix, form.name].filter(Boolean).join(" "),
    fatherName:
      [form.fatherNamePrefix, form.fatherName].filter(Boolean).join(" ") ||
      undefined,
    gender: form.gender || undefined,
    dob: form.dob || undefined,
    bloodGroup: form.bloodGroup || undefined,
    maritalStatus: form.maritalStatus || undefined,
    yearsOfMinistry: form.yearsOfMinistry || undefined,
    address: form.address || undefined,
    city: form.city || undefined,
    pincode: form.pincode || undefined,
    phone: form.phone,
    whatsapp: form.whatsapp || undefined,
    email: form.email || undefined,
    panNo: form.panNo || undefined,
    aadharNo: form.aadharNo || undefined,
    familyPhoto: form.familyPhoto || undefined,
    spouse:
      form.spouseName || form.spouseDob
        ? {
            spouseName:
              [form.spouseNamePrefix, form.spouseName]
                .filter(Boolean)
                .join(" ") || undefined,
            dob: form.spouseDob || undefined,
          }
        : undefined,
    children: (form.children || [])
      .filter(
        (c) =>
          c &&
          (String(c.childName || "").trim() ||
            String(c.dob || "").trim() ||
            String(c.study || "").trim()),
      )
      .map((c, idx) => {
        const dobValue = c.dob;
        const isValidDate = dobValue && !isNaN(new Date(dobValue).getTime());
        return {
          childName:
            [c.childNamePrefix, c.childName].filter(Boolean).join(" ") ||
            undefined,
          dob: isValidDate ? dobValue : undefined,
          study: c.study || undefined,
          sortOrder: idx + 1,
        };
      }),
    monthlyReports: String(form.reportMonth || "").trim()
      ? [buildMonthlyReport()]
      : [],
  });

  const handleSubmit = async () => {
    if (!validate()) return;

    const missionaryId = editingMissionaryId || form.existingMissionaryId;
    setSaving(true);
    setMsg(null);

    try {
      const payload = buildMissionaryPayload();
      if (missionaryId) {
        await api.put(`/missionaries/${missionaryId}`, payload);
      } else {
        await api.post("/missionaries", payload);
      }

      showSuccess({
        message: missionaryId
          ? "Missionary updated successfully."
          : "Missionary saved successfully.",
      });
      await reloadMissionaries();
      setShowRecordModal(false);
      resetMissionaryForm();
      setMsg(null);
    } catch (err) {
      setMsg({
        type: "danger",
        text: err.response?.data?.message || "Save failed",
      });
    } finally {
      setSaving(false);
    }
  };

  const recordFormProps = {
    form,
    setField,
    setChildField,
    addChildRow,
    removeChildRow,
    formErrors,
    inputDisabled: false,
    onFamilyPhotoPick,
    onReportUploadPick,
    familyPhotoError,
    reportUploadError,
  };

  return (
    <div className={dtStyles.wrapper}>
      <MissionaryDirectorySection
        missionaries={missionaries}
        loading={loadingMissionaries}
        search={directorySearch}
        onExport={exportMissionariesExcel}
        onAdd={openAddMissionary}
        onView={setViewMissionary}
        onEdit={openEditMissionary}
        onDelete={deleteMissionary}
      />
      <MissionaryViewDetails
        missionary={viewMissionary}
        open={!!viewMissionary}
        onClose={() => setViewMissionary(null)}
        onEdit={openEditMissionary}
      />

      <ManagementFormModal
        open={showRecordModal}
        onClose={closeRecordModal}
        title={editingMissionaryId ? "Edit Missionary" : "Add New Missionary"}
        wide
        isAddNew={!editingMissionaryId}
        footer={
          <>
            <button
              type="button"
              className={adminStyles.btnCancel}
              onClick={closeRecordModal}
            >
              Cancel
            </button>
            <button
              type="button"
              className={adminStyles.btnSubmit}
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving
                ? "Saving…"
                : editingMissionaryId
                  ? "Update Record"
                  : "Save Record"}
            </button>
          </>
        }
      >
        {msg && showRecordModal && (
          <div
            className={`alert alert-${msg.type}`}
            style={{ marginBottom: 12 }}
          >
            {msg.text}
          </div>
        )}
        <MissionaryRecordFormFields {...recordFormProps} />
      </ManagementFormModal>
    </div>
  );
}

"use client";
import { useToast } from "../../context/ToastContext";
import jsPDF from "jspdf";
import { useProfilePhotoUrl } from "../../hooks/useProfilePhotoUrl";
import { capitalizeWords } from "../../lib/textFormat";
import api from "../../lib/api";

const getFamilyHeadDisplayName = (family) => {
  const prefix = family?.headNamePrefix?.trim();
  const name = family?.headName?.trim();

  return [prefix, name].filter(Boolean).join(" ") || "—";
};

function DetailRow({ label, value }) {
  const formattedValue =
    value == null
      ? "—"
      : typeof value === "string"
        ? capitalizeWords(value)
        : value;

  return (
    <>
      <span
        style={{
          fontWeight: 700,
          color: "#111827",
          fontSize: 15,
          textAlign: "left",
        }}
      >
        {label} :
      </span>
      <span
        style={{
          color: "#374151",
          fontWeight: 500,
          fontSize: 15,
          textAlign: "left",
          wordBreak: "break-word",
        }}
      >
        {formattedValue}
      </span>
    </>
  );
}

/**
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {object | null} props.member
 * @param {() => void} [props.onEdit]
 * @param {() => void} [props.onDelete]
 */
export default function FamilyMembersViewModal({
  open,
  onClose,
  member,
  onEdit,
  onDelete,
}) {
  const { showToast } = useToast();

  const { displayUrl: resolvedMemberPhoto } = useProfilePhotoUrl(
    member?.memberPhoto || member?.photo,
  );

  const { displayUrl: resolvedFamilyPhoto } = useProfilePhotoUrl(
    member?.family?.familyPhoto,
  );

  if (!open || !member) return null;

  if (typeof member !== "object" || member.type || member.error || !member.id) {
    console.error("Invalid member data received:", member);
    return null;
  }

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
        console.error("Backend logo proxy error:", err);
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
      console.error("fetchAsDataUrl error:", err);
      throw err;
    }
  };

  const downloadPdf = async () => {
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 40;

      // Fetch church info for logo and name
      let churchName = "Church";
      let churchLogo = null;
      try {
        const { data: churchInfo } = await api.get("/churches/my-church");
        churchName = churchInfo?.name || "Church";
        churchLogo = churchInfo?.logo || null;
      } catch (err) {
        console.error("Failed to load church info for PDF:", err);
      }

      // Add church logo if available
      if (churchLogo) {
        try {
          const dataUrl = await fetchAsDataUrl(churchLogo);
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
          console.error("Failed to load logo for PDF:", err);
        }
      }

      // Add church name
      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.text(churchName, 40, y);
      y += 28;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.text("Family Member Report", 40, y);
      y += 28;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(`Generated ${new Date().toLocaleString()}`, 40, y);
      y += 24;

      doc.setDrawColor(200);
      doc.line(40, y, pageWidth - 40, y);
      y += 20;

      // Add family photo if available
      if (resolvedFamilyPhoto) {
        try {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.src = resolvedFamilyPhoto;

          await new Promise((resolve, reject) => {
            img.onload = () => {
              try {
                const imgWidth = 120;
                const imgHeight = 120;
                const imgX = 40;
                const imgY = y;

                doc.addImage(img, "JPEG", imgX, imgY, imgWidth, imgHeight);
                doc.setFontSize(9);
                doc.setFont("helvetica", "bold");
                doc.text("Family Photo", imgX, imgY + imgHeight + 10);
                resolve();
              } catch (err) {
                console.error("Error adding family image to PDF:", err);
                resolve();
              }
            };
            img.onerror = () => {
              console.error("Failed to load family image for PDF");
              resolve();
            };
          });
        } catch (err) {
          console.error("Error processing family photo for PDF:", err);
        }
      }

      // Add member photo if available
      if (resolvedMemberPhoto) {
        try {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.src = resolvedMemberPhoto;

          await new Promise((resolve, reject) => {
            img.onload = () => {
              try {
                const imgWidth = 120;
                const imgHeight = 120;
                const imgX = resolvedFamilyPhoto ? 180 : 40;
                const imgY = y;

                doc.addImage(img, "JPEG", imgX, imgY, imgWidth, imgHeight);
                doc.setFontSize(9);
                doc.setFont("helvetica", "bold");
                doc.text("Member Photo", imgX, imgY + imgHeight + 10);
                resolve();
              } catch (err) {
                console.error("Error adding member image to PDF:", err);
                resolve();
              }
            };
            img.onerror = () => {
              console.error("Failed to load member image for PDF");
              resolve();
            };
          });
        } catch (err) {
          console.error("Error processing member photo for PDF:", err);
        }
      }

      // Add space after photos
      if (resolvedFamilyPhoto || resolvedMemberPhoto) {
        y += 140;
      }

      const rows = [
        ["Family ID No", memberData.familyIdNo],
        ["Member ID", memberData.memberId],
        ["Member Name", memberData.memberName],
        ["Member Type", memberData.memberType],
        ["Family Header Name", memberData.familyHeaderName],
        ["Relationship", memberData.relationship],
        ["Gender", memberData.gender],
        ["Status", memberData.status],
        ["Contact No", memberData.contactNo],
        ["WhatsApp No", memberData.whatsappNo],
        ["Aadhar Number", memberData.aadharNo],
        ["PAN Number", memberData.panNo],
        ["Date of Birth", memberData.dob],
        ["Date of Wedding", memberData.dateOfWedding],
        ["Date of Baptism", memberData.dateOfBaptism],
        ["Address", memberData.address],
        ["Education Type", memberData.educationType],
        ["Current Level", memberData.currentLevel],
        ["Education Year Level", memberData.educationYearLevel],
        ["Course Duration", memberData.courseDuration],
        ["Education Detail", memberData.educationDetail],
        ["Std/Degree", memberData.stdDegree],
        ["Pass Year", memberData.passYear],
        ["Occupation", memberData.occupation],
        ["Business/Profession", memberData.businessProfession],
        ["Job Title", memberData.jobTitle],
        ["Company Name", memberData.companyName],
        ["Office Address", memberData.officeAddress],
        ["Work Status", memberData.workStatus],
        ["Offerings Total", memberData.offeringsTotal],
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

      const safeName =
        String(memberData.memberName || "member")
          .trim()
          .replace(/\s+/g, "_") || "member";
      doc.save(`Family_Member_Report_${safeName}.pdf`);
      showToast(`Download Successful ${safeName}.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      alert("Failed to generate PDF report");
    }
  };

  // Map API data to display format
  const memberData = {
    familyIdNo: member.family?.familyIdNo || member.memberId || "—",
    memberName:
      `${member.firstName || ""} ${member.lastName || ""}`.trim() || "—",
    memberId: member.memberId || "—",
    memberType: member.memberType || "—",
    familyHeaderName: getFamilyHeadDisplayName(member.family),
    relationship: member.relationship || "—",
    gender:
      member.gender === "MALE"
        ? "Male"
        : member.gender === "FEMALE"
          ? "Female"
          : member.gender || "—",
    status: member.status || "—",
    contactNo: member.contactNo || "—",
    whatsappNo: member.whatsappNo || "—",
    aadharNo: member.aadharNo || "—",
    panNo: member.panNo || "—",
    dob: member.dob ? new Date(member.dob).toLocaleDateString() : "—",
    dateOfWedding: member.dateOfWedding
      ? new Date(member.dateOfWedding).toLocaleDateString()
      : "—",
    dateOfBaptism: member.dateOfBaptism
      ? new Date(member.dateOfBaptism).toLocaleDateString()
      : "—",
    address:
      [
        member.doorNoBuilding,
        member.street,
        member.area,
        member.taluk,
        member.pincode,
      ]
        .filter(Boolean)
        .join(", ") || "—",
    educationType: member.educationType || "—",
    currentLevel: member.currentLevel || "—",
    educationYearLevel: member.educationYearLevel || "—",
    courseDuration: member.courseDuration || "—",
    educationDetail: member.educationDetail || "—",
    stdDegree: member.stdDegree || "—",
    passYear: member.passYear || "—",
    occupation: member.occupation || "—",
    businessProfession: member.businessProfession || "—",
    jobTitle: member.jobTitle || "—",
    companyName: member.companyName || "—",
    officeAddress: member.officeAddress || "—",
    workStatus: member.workStatus || "—",
    offeringsTotal: member.offeringsTotal || "—",
    image: member.memberPhoto || member.photo || null,
  };

  return (
    <div className="modal-overlay" role="presentation">
      <div
        className="modal"
        style={{
          maxWidth: 650,
          padding: 0,
          overflow: "hidden",
          borderRadius: 12,
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="family-members-modal-title"
      >
        <div
          style={{
            background: "#2c3e50",
            color: "#fff",
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <h3
              id="family-members-modal-title"
              style={{
                margin: 0,
                fontSize: 18,
                fontWeight: 600,
                fontFamily: "'Inter', sans-serif",
              }}
            >
              Family Members
            </h3>
          </div>
          <div>
            <button
              type="button"
              onClick={downloadPdf}
              title="generate pdf report"
              aria-label="generate pdf report"
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                fontSize: "22px",
                color: "#fff",
                padding: "4px 6px",
                lineHeight: 1,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <i className="bi bi-filetype-pdf" aria-hidden />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              style={{
                background: "none",
                border: "none",
                color: "#fff",
                fontSize: 22,
                lineHeight: 1,
                cursor: "pointer",
                padding: "2px 6px",
              }}
            >
              ×
            </button>
          </div>
        </div>
        <h4
          style={{
            textAlign: "center",
            fontWeight: 700,
            marginBottom: 22,
            fontSize: 18,
            color: "#111827",
            fontFamily: "'Inter', sans-serif",
          }}
        >
          Details
        </h4>
        <div className="modal-body modal-body--view">
          <div
            style={{
              display: "flex",
              gap: 24,
              alignItems: "flex-start",
              fontFamily: "'Inter', sans-serif",
            }}
          >
            <div
              style={{
                display: "flex",
                gap: 12,
                flexShrink: 0,
              }}
            >
              {/* Family Photo */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: 120,
                    height: 120,
                    overflow: "hidden",
                    backgroundColor: "#f3f4f6",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1px solid #e5e7eb",
                    borderRadius: 8,
                  }}
                >
                  {resolvedFamilyPhoto ? (
                    <img
                      src={resolvedFamilyPhoto}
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
                  ) : (
                    <div
                      style={{
                        color: "#9ca3af",
                        fontSize: 12,
                        textAlign: "center",
                        padding: 8,
                      }}
                    >
                      No Family
                      <br />
                      Photo
                    </div>
                  )}
                </div>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#374151",
                    marginTop: 6,
                  }}
                >
                  Family Photo
                </span>
              </div>

              {/* Member Photo */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: 120,
                    height: 120,
                    overflow: "hidden",
                    backgroundColor: "#f3f4f6",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1px solid #e5e7eb",
                    borderRadius: 8,
                  }}
                >
                  {resolvedMemberPhoto ? (
                    <img
                      src={resolvedMemberPhoto}
                      alt="Member"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                      }}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        color: "#9ca3af",
                        fontSize: 12,
                        textAlign: "center",
                        padding: 8,
                      }}
                    >
                      No Member
                      <br />
                      Photo
                    </div>
                  )}
                </div>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#374151",
                    marginTop: 6,
                  }}
                >
                  Member Photo
                </span>
              </div>
            </div>

            <div
              style={{
                flex: 1,
                display: "grid",
                gridTemplateColumns: "180px 1fr",
                gap: "14px 24px",
              }}
            >
              <DetailRow label="Family ID No" value={memberData.familyIdNo} />
              <DetailRow label="Member ID" value={memberData.memberId} />
              <DetailRow label="Member Name" value={memberData.memberName} />
              <DetailRow label="Member Type" value={memberData.memberType} />
              <DetailRow
                label="Family Header Name"
                value={memberData.familyHeaderName}
              />
              <DetailRow label="Relationship" value={memberData.relationship} />
              <DetailRow label="Gender" value={memberData.gender} />
              <DetailRow label="Status" value={memberData.status} />
              <DetailRow label="Contact No" value={memberData.contactNo} />
              <DetailRow label="WhatsApp No" value={memberData.whatsappNo} />
              <DetailRow label="Aadhar Number" value={memberData.aadharNo} />
              <DetailRow label="PAN Number" value={memberData.panNo} />
              <DetailRow label="Date of Birth" value={memberData.dob} />
              <DetailRow
                label="Date of Wedding"
                value={memberData.dateOfWedding}
              />
              <DetailRow
                label="Date of Baptism"
                value={memberData.dateOfBaptism}
              />
              <DetailRow label="Address" value={memberData.address} />
              <DetailRow
                label="Education Type"
                value={memberData.educationType}
              />
              <DetailRow
                label="Current Level"
                value={memberData.currentLevel}
              />
              <DetailRow
                label="Education Year Level"
                value={memberData.educationYearLevel}
              />
              <DetailRow
                label="Course Duration"
                value={memberData.courseDuration}
              />
              <DetailRow
                label="Education Detail"
                value={memberData.educationDetail}
              />
              <DetailRow label="Std/Degree" value={memberData.stdDegree} />
              <DetailRow label="Pass Year" value={memberData.passYear} />
              <DetailRow label="Occupation" value={memberData.occupation} />
              <DetailRow
                label="Business/Profession"
                value={memberData.businessProfession}
              />
              <DetailRow label="Job Title" value={memberData.jobTitle} />
              <DetailRow label="Company Name" value={memberData.companyName} />
              <DetailRow
                label="Office Address"
                value={memberData.officeAddress}
              />
              <DetailRow label="Work Status" value={memberData.workStatus} />
              <DetailRow
                label="Offerings Total"
                value={memberData.offeringsTotal}
              />
            </div>
          </div>
        </div>

        <div
          className="modal-footer modal-footer--plain"
          style={{
            display: "flex",
            gap: 20,
            justifyContent: "center",
            padding: "8px 24px 24px",
            borderTop: "none",
          }}
        >
          <button
            type="button"
            className="btn"
            onClick={() => {
              onClose?.();
              onEdit?.();
            }}
            style={{
              background: "#ffffff",
              border: "1.5px solid #2c3e50",
              color: "#2c3e50",
              padding: "10px 28px",
              fontWeight: 600,
              borderRadius: 8,
              cursor: "pointer",
              minWidth: 100,
            }}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              onClose?.();
              onDelete?.();
            }}
            style={{
              background: "#2c3e50",
              border: "1.5px solid #2c3e50",
              color: "#ffffff",
              padding: "10px 28px",
              fontWeight: 600,
              borderRadius: 8,
              cursor: "pointer",
              minWidth: 100,
            }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import DatePicker from "../DatePicker";
import NameInputWithPrefix from "../ui/NameInputWithPrefix";
import { resolveFileUrl } from "../../lib/fileHelpers";
import api from "../../lib/api";

const restrictToLettersOnly = (value) => {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[^a-zA-Z\s]/g, "");
};

const restrictToNumbersOnly = (value) => {
  if (value === null || value === undefined) return "";
  return String(value).replace(/[^0-9]/g, "");
};

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

export default function MissionaryRecordFormFields({
  form,
  setField,
  setChildField,
  addChildRow,
  removeChildRow,
  inputDisabled,
  onFamilyPhotoPick,
  onReportUploadPick,
  formErrors,
  familyPhotoError,
  reportUploadError,
}) {
  return (
    <div className="form-grid form-grid-2">
      <div className="form-section-title" style={{ gridColumn: "1/-1" }}>
        Missionary Details
      </div>

      <div className="form-group">
        <label>State</label>
        <select
          disabled={inputDisabled}
          value={form.state}
          onChange={(e) => setField("state", e.target.value)}
        >
          <option value="">— Select —</option>
          {INDIAN_STATES.map((state) => (
            <option key={state} value={state}>
              {state}
            </option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>Field</label>
        <input
          disabled={inputDisabled}
          value={form.field}
          onChange={(e) =>
            setField("field", restrictToLettersOnly(e.target.value))
          }
        />
      </div>
      <NameInputWithPrefix
        label="Name"
        required
        nameValue={form.name || ""}
        prefixValue={form.namePrefix || ""}
        onNameChange={(val) => setField("name", val)}
        onPrefixChange={(val) => setField("namePrefix", val)}
        error={formErrors?.name}
        disabled={inputDisabled}
        restrictFn={restrictToLettersOnly}
      />
      <NameInputWithPrefix
        label="Father Name"
        nameValue={form.fatherName || ""}
        prefixValue={form.fatherNamePrefix || ""}
        onNameChange={(val) => setField("fatherName", val)}
        onPrefixChange={(val) => setField("fatherNamePrefix", val)}
        error={formErrors?.fatherName}
        disabled={inputDisabled}
        restrictFn={restrictToLettersOnly}
      />
      <div className="form-group">
        <label>Gender</label>
        <select
          disabled={inputDisabled}
          value={form.gender}
          onChange={(e) => setField("gender", e.target.value)}
        >
          <option value="">— Select —</option>
          <option value="MALE">Male</option>
          <option value="FEMALE">Female</option>
        </select>
      </div>
      <DatePicker
        label="DOB"
        disabled={inputDisabled}
        value={form.dob}
        onChange={(v) => setField("dob", v)}
      />
      <div className="form-group">
        <label>Blood Group</label>
        <input
          disabled={inputDisabled}
          value={form.bloodGroup}
          onChange={(e) => setField("bloodGroup", e.target.value)}
        />
      </div>
      <div className="form-group">
        <label>Marital Status</label>
        <select
          disabled={inputDisabled}
          value={form.maritalStatus}
          onChange={(e) => setField("maritalStatus", e.target.value)}
        >
          <option value="">— Select —</option>
          <option value="SINGLE">Single</option>
          <option value="MARRIED">Married</option>
          <option value="WIDOWED">Widowed</option>
          <option value="DIVORCED">Divorced</option>
        </select>
      </div>
      <div className="form-group">
        <label>Years of Ministry</label>
        <input
          disabled={inputDisabled}
          type="number"
          value={form.yearsOfMinistry}
          onChange={(e) => {
            const value = e.target.value;
            if (value === "" || value === "-") {
              setField("yearsOfMinistry", value);
            } else {
              const numValue = Number(value);
              if (numValue >= 0) {
                setField("yearsOfMinistry", value);
              }
            }
          }}
          min="0"
        />
      </div>
      <div className="form-group" style={{ gridColumn: "1/-1" }}>
        <label>Address</label>
        <input
          disabled={inputDisabled}
          value={form.address}
          onChange={(e) => setField("address", e.target.value)}
        />
      </div>
      <div className="form-group">
        <label>City</label>
        <input
          disabled={inputDisabled}
          value={form.city}
          onChange={(e) =>
            setField("city", restrictToLettersOnly(e.target.value))
          }
        />
      </div>
      <div className="form-group">
        <label>Pincode</label>
        <input
          disabled={inputDisabled}
          value={form.pincode}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={6}
          onChange={(e) =>
            setField(
              "pincode",
              restrictToNumbersOnly(e.target.value).slice(0, 6),
            )
          }
        />
      </div>
      <div className="form-group">
        <label>Phone *</label>
        <input
          disabled={inputDisabled}
          value={form.phone}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={10}
          onChange={(e) =>
            setField(
              "phone",
              restrictToNumbersOnly(e.target.value).slice(0, 10),
            )
          }
        />
        {formErrors?.phone && (
          <p
            style={{
              color: "#dc2626",
              fontSize: "12px",
              marginTop: "4px",
              margin: "4px 0 0 0",
            }}
          >
            {formErrors.phone}
          </p>
        )}
      </div>
      <div className="form-group">
        <label>Whatsapp</label>
        <input
          disabled={inputDisabled}
          value={form.whatsapp}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={10}
          onChange={(e) =>
            setField(
              "whatsapp",
              restrictToNumbersOnly(e.target.value).slice(0, 10),
            )
          }
        />
      </div>
      <div className="form-group">
        <label>Email</label>
        <input
          disabled={inputDisabled}
          value={form.email}
          onChange={(e) => setField("email", e.target.value)}
        />
      </div>
      <div className="form-group">
        <label>PAN No</label>
        <input
          disabled={inputDisabled}
          value={form.panNo}
          maxLength={10}
          onChange={(e) =>
            setField("panNo", e.target.value.toUpperCase().slice(0, 10))
          }
        />
        {formErrors?.panNo && (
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
        <label>Aadhar No</label>
        <input
          disabled={inputDisabled}
          value={form.aadharNo}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={12}
          onChange={(e) =>
            setField(
              "aadharNo",
              restrictToNumbersOnly(e.target.value).slice(0, 12),
            )
          }
        />
        {formErrors?.aadharNo && (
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

      <div className="form-group" style={{ gridColumn: "1/-1" }}>
        <label>Family Photo (Max 5MB)</label>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          {form.familyPhoto && (
            <img
              src={resolveFileUrl(form.familyPhoto, api.defaults.baseURL)}
              alt="Family Photo"
              style={{
                width: 60,
                height: 60,
                objectFit: "cover",
                borderRadius: 5,
                border: "1px solid #ddd",
              }}
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          )}

          <input
            type="file"
            accept="image/png,image/jpeg,image/jpg"
            onChange={(e) => onFamilyPhotoPick(e.target.files?.[0])}
          />

          {form.familyPhoto && (
            <button
              type="button"
              onClick={() =>
                window.open(
                  resolveFileUrl(form.familyPhoto, api.defaults.baseURL),
                  "_blank",
                  "noopener,noreferrer",
                )
              }
              style={{
                padding: "10px 18px",
                border: "1px solid #ccc",
                borderRadius: 8,
                background: "#fff",
                cursor: "pointer",
              }}
            >
              <i className="bi bi-eye-fill"></i> View
            </button>
          )}
        </div>

        {familyPhotoError && (
          <p style={{ color: "#dc2626", fontSize: 12, marginTop: 4 }}>
            {familyPhotoError}
          </p>
        )}
      </div>

      <div className="form-section-title" style={{ gridColumn: "1/-1" }}>
        Spouse Details
      </div>

      <NameInputWithPrefix
        label="Spouse Name"
        nameValue={form.spouseName || ""}
        prefixValue={form.spouseNamePrefix || ""}
        onNameChange={(val) => setField("spouseName", val)}
        onPrefixChange={(val) => setField("spouseNamePrefix", val)}
        error={formErrors?.spouseName}
        disabled={inputDisabled}
        restrictFn={restrictToLettersOnly}
      />
      <DatePicker
        label="Spouse DOB"
        disabled={inputDisabled}
        value={form.spouseDob}
        onChange={(v) => setField("spouseDob", v)}
      />

      <div className="form-section-title" style={{ gridColumn: "1/-1" }}>
        Children
      </div>

      <div style={{ gridColumn: "1/-1" }}>
        {(form.children || []).map((c, idx) => (
          <div
            key={idx}
            className="card"
            style={{ padding: 12, marginBottom: 12 }}
          >
            <div className="form-grid form-grid-2">
              <div style={{ gridColumn: "1/-1" }}>
                <NameInputWithPrefix
                  label="Child Name"
                  nameValue={c.childName || ""}
                  prefixValue={c.childNamePrefix || ""}
                  onNameChange={(val) => setChildField(idx, "childName", val)}
                  onPrefixChange={(val) =>
                    setChildField(idx, "childNamePrefix", val)
                  }
                  disabled={inputDisabled}
                  restrictFn={restrictToLettersOnly}
                />
              </div>
              <DatePicker
                label="Child DOB"
                disabled={inputDisabled}
                value={c.dob || ""}
                onChange={(v) => setChildField(idx, "dob", v)}
              />
              <div className="form-group" style={{ gridColumn: "1/-1" }}>
                <label>Study</label>
                <input
                  disabled={inputDisabled}
                  value={c.study || ""}
                  onChange={(e) => setChildField(idx, "study", e.target.value)}
                />
              </div>
              <div
                style={{
                  gridColumn: "1/-1",
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 8,
                }}
              >
                <button
                  className="btn btn-outline btn-sm"
                  type="button"
                  onClick={() => removeChildRow(idx)}
                  disabled={inputDisabled}
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}

        <button
          className="btn btn-outline"
          type="button"
          onClick={addChildRow}
          disabled={inputDisabled}
        >
          + Add Child
        </button>
      </div>

      <div className="form-section-title" style={{ gridColumn: "1/-1" }}>
        Monthly Report
      </div>

      <div className="form-group">
        <label>Report Month *</label>
        <input
          type="month"
          value={form.reportMonth}
          onChange={(e) => setField("reportMonth", e.target.value)}
        />
      </div>
      <div className="form-group">
        <label>Sponsor Name</label>
        <input
          value={form.sponsorName}
          onChange={(e) =>
            setField("sponsorName", restrictToLettersOnly(e.target.value))
          }
        />
      </div>

      <div className="form-group" style={{ gridColumn: "1/-1" }}>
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
            checked={!!form.sponsorIsMember}
            onChange={(e) => setField("sponsorIsMember", e.target.checked)}
            style={{ width: 16, height: 16 }}
          />
          Sponsor Member / Not
        </label>
      </div>

      <div className="form-group">
        <label>Given Amount</label>
        <input
          type="number"
          value={form.amount}
          onChange={(e) => {
            const value = e.target.value;
            if (value === "" || value === "-") {
              setField("amount", value);
            } else {
              const numValue = Number(value);
              if (numValue >= 0) {
                setField("amount", value);
              }
            }
          }}
          min="0"
        />
      </div>
      <div className="form-group">
        <label>Missionary A/C No</label>
        <input
          value={form.missionaryAcNo}
          onChange={(e) =>
            setField("missionaryAcNo", restrictToNumbersOnly(e.target.value))
          }
        />
      </div>
      <div className="form-group">
        <label>A/C Name</label>
        <input
          value={form.acName}
          onChange={(e) =>
            setField("acName", restrictToLettersOnly(e.target.value))
          }
        />
      </div>
      <div className="form-group">
        <label>IFSC Code</label>
        <input
          disabled={inputDisabled}
          value={form.ifscCode}
          maxLength={11}
          onChange={(e) =>
            setField("ifscCode", e.target.value.toUpperCase().slice(0, 11))
          }
        />
        {formErrors?.ifscCode && (
          <p
            style={{
              color: "#dc2626",
              fontSize: "12px",
              marginTop: "4px",
              margin: "4px 0 0 0",
            }}
          >
            {formErrors.ifscCode}
          </p>
        )}
      </div>

      <div className="form-group" style={{ gridColumn: "1/-1" }}>
        <label>Missionary Report (Upload - Max 5MB)</label>
        <input
          type="file"
          accept="image/*,.pdf,.doc,.docx"
          onChange={(e) => onReportUploadPick(e.target.files?.[0])}
        />
        {form.upload ? (
          <div
            style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}
          >
            Uploaded
          </div>
        ) : null}
        {reportUploadError && (
          <p
            style={{
              color: "#dc2626",
              fontSize: "12px",
              marginTop: "4px",
              margin: "4px 0 0 0",
            }}
          >
            {reportUploadError}
          </p>
        )}
      </div>

      <div className="form-group" style={{ gridColumn: "1/-1" }}>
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
            checked={!!form.reportReceived}
            onChange={(e) => setField("reportReceived", e.target.checked)}
            style={{ width: 16, height: 16 }}
          />
          Report Received
        </label>
      </div>

      <DatePicker
        label="Received Date"
        value={form.receivedDate}
        onChange={(v) => setField("receivedDate", v)}
      />
    </div>
  );
}

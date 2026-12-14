"use client";

const TITLE_OPTIONS = [
  { value: "", label: "Select" },
  { value: "Mr", label: "Mr" },
  { value: "Mrs", label: "Mrs" },
  { value: "Ms", label: "Ms" },
];

export default function NameInputWithPrefix({
  label,
  nameValue = "",
  prefixValue = "",
  onNameChange,
  onPrefixChange,
  error,
  disabled = false,
  required = false,
  restrictFn,
  placeholderText = "Enter name",
  titleOptions = TITLE_OPTIONS, // NEW: allow callers to override the prefix list
}) {
  return (
    <div className="form-group">
      <label>
        {label}
        {required && <span style={{ color: "#dc2626" }}> *</span>}
      </label>
      <div style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
        {/* Prefix Dropdown */}
        <select
          disabled={disabled}
          value={prefixValue}
          onChange={(e) => onPrefixChange?.(e.target.value)}
          style={{
            flex: "0 0 100px",
            padding: "8px",
            border: "1px solid #ccc",
            borderRadius: "4px",
            fontFamily: "inherit",
          }}
        >
          {titleOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {/* Name Input */}
        <div style={{ flex: 1 }}>
          <input
            disabled={disabled}
            type="text"
            placeholder={placeholderText}
            value={nameValue}
            onChange={(e) => {
              let val = e.target.value;
              if (restrictFn) {
                val = restrictFn(val);
              }
              onNameChange?.(val);
            }}
            style={{ width: "100%" }}
          />
          {error && (
            <p
              style={{
                color: "#dc2626",
                fontSize: "12px",
                margin: "4px 0 0 0",
              }}
            >
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

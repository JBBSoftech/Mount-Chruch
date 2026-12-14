"use client";
import React from "react";
import ReactDatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "../styles/react-datepicker-theme.css";

function parseDmy(s) {
  if (!s || typeof s !== "string") return undefined;

  let d, m, y;

  // Handle YYYY-MM-DD format
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    [y, m, d] = s.split("-").map(Number);
  }
  // Handle DD-MM-YYYY format
  else if (/^\d{2}-\d{2}-\d{4}$/.test(s)) {
    [d, m, y] = s.split("-").map(Number);
  } else {
    return undefined;
  }

  const dt = new Date(y, m - 1, d);

  // Validate the actual calendar date
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return undefined;
  }

  return dt;
}

export default function DatePicker({
  value,
  onChange,
  label,
  required,
  disabled,
  max,
  min,
  maxDate: maxDateProp,
  minDate: minDateProp,
  name,
  ...props
}) {
  const maxDate =
    max !== undefined && max !== null ? parseDmy(max) : maxDateProp;
  const minDate =
    min !== undefined && min !== null ? parseDmy(min) : minDateProp;

  return (
    <div className="form-group">
      {label && (
        <label>
          {label}
          {required && <span style={{ color: "#dc2626" }}> *</span>}{" "}
        </label>
      )}
      <div style={{ position: "relative" }}>
        <ReactDatePicker
          name={name}
          selected={value ? parseDmy(value) || null : null}
          onChange={(date) => {
            if (date) {
              const year = date.getFullYear();
              const month = String(date.getMonth() + 1).padStart(2, "0");
              const day = String(date.getDate()).padStart(2, "0");
              onChange(`${day}-${month}-${year}`);
            } else {
              onChange("");
            }
          }}
          onChangeRaw={(e) => {
            if (e.target.value) {
              const numericValue = e.target.value.replace(/[^0-9-]/g, "");
              if (e.target.value !== numericValue) {
                e.target.value = numericValue;
              }
            }
          }}
          dateFormat="dd-MM-yyyy"
          className="form-control"
          disabled={disabled}
          placeholderText="Select date"
          showMonthDropdown
          showYearDropdown
          dropdownMode="select"
          yearDropdownItemNumber={100}
          popperClassName="cm-datepicker-popper"
          wrapperClassName="cm-datepicker-wrapper"
          calendarStartDay={0}
          maxDate={maxDate}
          minDate={minDate}
          popperProps={{
            strategy: "fixed",
            modifiers: [
              {
                name: "preventOverflow",
                options: {
                  boundary: "viewport",
                },
              },
            ],
          }}
          {...props}
        />
        <i
          className="bi bi-calendar"
          style={{
            position: "absolute",
            right: "12px",
            top: "50%",
            transform: "translateY(-50%)",
            pointerEvents: "none",
            color: "#94A3B8",
            fontSize: "14px",
          }}
        ></i>
      </div>
    </div>
  );
}

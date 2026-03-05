import React, { memo, useCallback, useRef, useState } from "react";
import type {
  Question,
  AnswerValue,
  QuestionComponents,
  QuestionComponentProps,
  FileAnswer,
} from "../types";

// ─── Default Question Components ────────────────────────────────

const descId = (q: Question) => (q.description ? `${q.id}-desc` : undefined);
const describedBy = (q: Question, error?: string) => {
  const ids: string[] = [];
  if (q.description) ids.push(`${q.id}-desc`);
  if (error) ids.push(`${q.id}-error`);
  return ids.length > 0 ? ids.join(" ") : undefined;
};

const DefaultTextInput = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<string>) => (
  <input
    type={
      question.type === "email"
        ? "email"
        : question.type === "number"
          ? "number"
          : "text"
    }
    id={question.id}
    value={value ?? ""}
    onChange={(e) => onChange(e.target.value)}
    placeholder={question.placeholder}
    disabled={disabled}
    required={question.required || undefined}
    aria-required={question.required || undefined}
    aria-invalid={error ? true : undefined}
    aria-describedby={describedBy(question, error)}
    style={getInputStyle(error)}
  />
);

const DefaultTextarea = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<string>) => (
  <textarea
    id={question.id}
    value={value ?? ""}
    onChange={(e) => onChange(e.target.value)}
    placeholder={question.placeholder}
    disabled={disabled}
    rows={4}
    required={question.required || undefined}
    aria-required={question.required || undefined}
    aria-invalid={error ? true : undefined}
    aria-describedby={describedBy(question, error)}
    style={{ ...getInputStyle(error), resize: "vertical" as const }}
  />
);

const DefaultRadioGroup = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<string>) => (
  <div
    role="radiogroup"
    aria-labelledby={`${question.id}-label`}
    aria-required={question.required || undefined}
    aria-invalid={error ? true : undefined}
    aria-describedby={describedBy(question, error)}
    style={{
      display: "flex",
      flexDirection: "column",
      gap: "8px",
      ...(error
        ? {
            border: "2px solid #ef4444",
            borderRadius: "6px",
            padding: "8px",
          }
        : {}),
    }}
  >
    {question.options?.map((opt) => (
      <label
        key={opt.value}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          cursor: disabled ? "default" : "pointer",
        }}
      >
        <input
          type="radio"
          name={question.id}
          value={opt.value}
          checked={value === opt.value}
          onChange={() => onChange(opt.value)}
          disabled={disabled}
          aria-describedby={`${question.id}-label`}
        />
        <span>{opt.label}</span>
      </label>
    ))}
  </div>
);

const DefaultCheckboxGroup = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<string[]>) => {
  const selected = Array.isArray(value) ? value : [];
  const toggle = (optValue: string) => {
    const next = selected.includes(optValue)
      ? selected.filter((v) => v !== optValue)
      : [...selected, optValue];
    onChange(next);
  };

  return (
    <div
      role="group"
      aria-labelledby={`${question.id}-label`}
      aria-required={question.required || undefined}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy(question, error)}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        ...(error
          ? {
              border: "2px solid #ef4444",
              borderRadius: "6px",
              padding: "8px",
            }
          : {}),
      }}
    >
      {question.options?.map((opt) => (
        <label
          key={opt.value}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            cursor: disabled ? "default" : "pointer",
          }}
        >
          <input
            type="checkbox"
            value={opt.value}
            checked={selected.includes(opt.value)}
            onChange={() => toggle(opt.value)}
            disabled={disabled}
            aria-describedby={`${question.id}-label`}
          />
          <span>{opt.label}</span>
        </label>
      ))}
    </div>
  );
};

const DefaultSelect = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<string>) => (
  <select
    id={question.id}
    value={value ?? ""}
    onChange={(e) => onChange(e.target.value)}
    disabled={disabled}
    required={question.required || undefined}
    aria-required={question.required || undefined}
    aria-invalid={error ? true : undefined}
    aria-describedby={describedBy(question, error)}
    style={getInputStyle(error)}
  >
    <option value="">{question.placeholder ?? "Select..."}</option>
    {question.options?.map((opt) => (
      <option key={opt.value} value={opt.value}>
        {opt.label}
      </option>
    ))}
  </select>
);

const DefaultDateInput = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<string>) => (
  <input
    type="date"
    id={question.id}
    value={value ?? ""}
    onChange={(e) => onChange(e.target.value)}
    disabled={disabled}
    required={question.required || undefined}
    aria-required={question.required || undefined}
    aria-invalid={error ? true : undefined}
    aria-describedby={describedBy(question, error)}
    aria-label={question.label}
    style={getInputStyle(error)}
  />
);

const DefaultRating = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<number>) => {
  const max = question.rateCount ?? (question.meta?.max as number) ?? 5;
  const mode = question.displayMode ?? "stars";
  return (
    <div
      role="radiogroup"
      aria-labelledby={`${question.id}-label`}
      aria-required={question.required || undefined}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy(question, error)}
      style={{ display: "flex", gap: "8px", alignItems: "center" }}
    >
      {question.minLabel && (
        <span
          id={`${question.id}-min`}
          style={{ fontSize: "12px", color: "#6b7280" }}
          aria-hidden="true"
        >
          {question.minLabel}
        </span>
      )}
      <div
        style={{
          display: "flex",
          gap: mode === "buttons" ? "6px" : "4px",
          flexWrap: "wrap",
        }}
      >
        {Array.from({ length: max }, (_, i) => i + 1).map((n) =>
          mode === "buttons" ? (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={value === n}
              onClick={() => onChange(n)}
              disabled={disabled}
              aria-label={`${n} of ${max}${question.minLabel && n === 1 ? `, ${question.minLabel}` : ""}${question.maxLabel && n === max ? `, ${question.maxLabel}` : ""}`}
              style={{
                background: value === n ? "#3b82f6" : "#f3f4f6",
                color: value === n ? "#fff" : "#374151",
                border: value === n ? "2px solid #3b82f6" : "2px solid #d1d5db",
                borderRadius: "8px",
                padding: "6px 14px",
                cursor: disabled ? "default" : "pointer",
                fontSize: "14px",
                fontWeight: 600,
                minWidth: "38px",
                textAlign: "center" as const,
              }}
            >
              {n}
            </button>
          ) : (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={(value ?? 0) >= n}
              onClick={() => onChange(n)}
              disabled={disabled}
              aria-label={`${n} of ${max} stars${question.minLabel && n === 1 ? `, ${question.minLabel}` : ""}${question.maxLabel && n === max ? `, ${question.maxLabel}` : ""}`}
              style={{
                background: (value ?? 0) >= n ? "#fbbf24" : "#e5e7eb",
                border: "none",
                borderRadius: "4px",
                padding: "6px 12px",
                cursor: disabled ? "default" : "pointer",
                fontSize: "16px",
              }}
            >
              ★
            </button>
          ),
        )}
      </div>
      {question.maxLabel && (
        <span
          id={`${question.id}-max`}
          style={{ fontSize: "12px", color: "#6b7280" }}
          aria-hidden="true"
        >
          {question.maxLabel}
        </span>
      )}
    </div>
  );
};

const DefaultBooleanRadio = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<boolean>) => (
  <div
    role="radiogroup"
    aria-labelledby={`${question.id}-label`}
    aria-required={question.required || undefined}
    aria-invalid={error ? true : undefined}
    aria-describedby={describedBy(question, error)}
    style={{ display: "flex", gap: "12px" }}
  >
    {[
      { label: question.options?.[0]?.label ?? "Yes", boolValue: true },
      { label: question.options?.[1]?.label ?? "No", boolValue: false },
    ].map((opt) => (
      <label
        key={String(opt.boolValue)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          cursor: disabled ? "default" : "pointer",
        }}
      >
        <input
          type="radio"
          name={question.id}
          value={String(opt.boolValue)}
          checked={value === opt.boolValue}
          onChange={() => onChange(opt.boolValue)}
          disabled={disabled}
          aria-describedby={`${question.id}-label`}
        />
        <span>{opt.label}</span>
      </label>
    ))}
  </div>
);

const DefaultBooleanSwitch = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<boolean>) => {
  const falseLabel = question.options?.[1]?.label ?? "No";
  const trueLabel = question.options?.[0]?.label ?? "Yes";
  const isChecked = value === true;

  return (
    <div
      style={{ display: "flex", alignItems: "center", gap: "10px" }}
      aria-describedby={describedBy(question, error)}
    >
      <span
        style={{
          fontSize: "14px",
          color: isChecked ? "#6b7280" : "#111827",
          fontWeight: isChecked ? 400 : 600,
          transition: "color 0.2s, font-weight 0.2s",
          userSelect: "none",
        }}
      >
        {falseLabel}
      </span>
      <button
        type="button"
        role="switch"
        id={question.id}
        aria-checked={isChecked}
        aria-labelledby={`${question.id}-label`}
        aria-describedby={describedBy(question, error)}
        aria-required={question.required || undefined}
        aria-invalid={error ? true : undefined}
        disabled={disabled}
        onClick={() => !disabled && onChange(!isChecked)}
        style={{
          position: "relative",
          display: "inline-flex",
          flexShrink: 0,
          width: "44px",
          height: "24px",
          borderRadius: "9999px",
          border: "2px solid transparent",
          outline: "none",
          cursor: disabled ? "not-allowed" : "pointer",
          backgroundColor: isChecked ? "#3b82f6" : "#d1d5db",
          transition: "background-color 0.2s ease",
          padding: 0,
          opacity: disabled ? 0.5 : 1,
          boxSizing: "border-box",
        }}
      >
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            top: "2px",
            left: isChecked ? "22px" : "2px",
            width: "16px",
            height: "16px",
            borderRadius: "9999px",
            backgroundColor: "#ffffff",
            transition: "left 0.2s ease",
            boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
          }}
        />
      </button>
      <span
        style={{
          fontSize: "14px",
          color: isChecked ? "#111827" : "#6b7280",
          fontWeight: isChecked ? 600 : 400,
          transition: "color 0.2s, font-weight 0.2s",
          userSelect: "none",
        }}
      >
        {trueLabel}
      </span>
    </div>
  );
};

const DefaultBooleanCheckbox = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<boolean>) => {
  const isChecked = value === true;
  return (
    <label
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <input
        type="checkbox"
        id={question.id}
        checked={isChecked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        required={question.required || undefined}
        aria-required={question.required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(question, error)}
      />
      <span style={{ fontSize: "14px" }}>{question.label}</span>
    </label>
  );
};

const DefaultBoolean = (props: QuestionComponentProps<boolean>) => {
  if (props.question.controlType === "switch") {
    return <DefaultBooleanSwitch {...props} />;
  }
  if (props.question.controlType === "checkbox") {
    return <DefaultBooleanCheckbox {...props} />;
  }
  return <DefaultBooleanRadio {...props} />;
};

const DefaultTimeInput = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<string>) => (
  <input
    type="time"
    id={question.id}
    value={value ?? ""}
    onChange={(e) => onChange(e.target.value)}
    disabled={disabled}
    min={question.minTime}
    max={question.maxTime}
    step={question.timeFormat === "12h" ? undefined : undefined}
    required={question.required || undefined}
    aria-required={question.required || undefined}
    aria-invalid={error ? true : undefined}
    aria-describedby={describedBy(question, error)}
    aria-label={question.label}
    style={getInputStyle(error)}
  />
);

const DefaultDatetimeInput = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<string>) => (
  <input
    type="datetime-local"
    id={question.id}
    value={value ?? ""}
    onChange={(e) => onChange(e.target.value)}
    disabled={disabled}
    min={question.minDatetime}
    max={question.maxDatetime}
    required={question.required || undefined}
    aria-required={question.required || undefined}
    aria-invalid={error ? true : undefined}
    aria-describedby={describedBy(question, error)}
    aria-label={question.label}
    style={getInputStyle(error)}
  />
);

const DefaultSlider = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<number>) => {
  const min = question.sliderMin ?? 0;
  const max = question.sliderMax ?? 100;
  const step = question.sliderStep ?? 1;
  const showValue = question.showValue !== false;
  const unit = question.unit ?? "";
  const current = value ?? min;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <input
          type="range"
          id={question.id}
          min={min}
          max={max}
          step={step}
          value={current}
          onChange={(e) => onChange(Number(e.target.value))}
          disabled={disabled}
          required={question.required || undefined}
          aria-required={question.required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(question, error)}
          aria-label={`${question.label}${unit ? ` (${unit})` : ""}`}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={current}
          aria-valuetext={`${current}${unit}`}
          style={{ flex: 1, cursor: disabled ? "default" : "pointer" }}
        />
        {showValue && (
          <span
            style={{
              fontSize: "14px",
              fontWeight: 600,
              color: "#374151",
              minWidth: "48px",
              textAlign: "right",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {current}
            {unit}
          </span>
        )}
      </div>
      {(question.minLabel || question.maxLabel) && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: "4px",
            fontSize: "12px",
            color: "#6b7280",
          }}
        >
          <span>{question.minLabel ?? min}</span>
          <span>{question.maxLabel ?? max}</span>
        </div>
      )}
    </div>
  );
};

const DefaultPhoneInput = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<string>) => (
  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
    {question.countryCode && (
      <span
        id={`${question.id}-prefix`}
        aria-hidden="true"
        style={{
          padding: "8px 10px",
          fontSize: "14px",
          border: "1px solid #d1d5db",
          borderRadius: "6px",
          backgroundColor: "#f9fafb",
          color: "#374151",
          fontWeight: 500,
          whiteSpace: "nowrap",
        }}
      >
        {question.countryCode}
      </span>
    )}
    <input
      type="tel"
      id={question.id}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      placeholder={question.placeholder ?? "Enter phone number"}
      disabled={disabled}
      required={question.required || undefined}
      aria-required={question.required || undefined}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy(question, error)}
      aria-label={`${question.label}${question.countryCode ? ` (${question.countryCode})` : ""}`}
      autoComplete="tel"
      style={{ ...getInputStyle(error), flex: 1 }}
    />
  </div>
);

// ─── URL Input ───────────────────────────────────────────────────
const DefaultUrlInput = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<string>) => (
  <input
    type="url"
    id={question.id}
    value={value ?? ""}
    onChange={(e) => onChange(e.target.value)}
    placeholder={question.placeholder ?? "https://example.com"}
    disabled={disabled}
    required={question.required || undefined}
    aria-required={question.required || undefined}
    aria-invalid={error ? true : undefined}
    aria-describedby={describedBy(question, error)}
    autoComplete="url"
    style={getInputStyle(error)}
  />
);

// ─── Password Input ──────────────────────────────────────────────
const DefaultPasswordInput = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<string>) => {
  const [visible, setVisible] = React.useState(false);
  const showToggle = question.passwordShowToggle !== false;

  return (
    <div
      style={{ position: "relative", display: "flex", alignItems: "center" }}
    >
      <input
        type={visible ? "text" : "password"}
        id={question.id}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={question.placeholder}
        disabled={disabled}
        required={question.required || undefined}
        aria-required={question.required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(question, error)}
        autoComplete="current-password"
        style={{
          ...getInputStyle(error),
          flex: 1,
          paddingRight: showToggle ? "40px" : undefined,
        }}
      />
      {showToggle && (
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          disabled={disabled}
          aria-label={visible ? "Hide password" : "Show password"}
          style={{
            position: "absolute",
            right: "10px",
            background: "none",
            border: "none",
            cursor: disabled ? "default" : "pointer",
            padding: "0",
            color: "#6b7280",
            fontSize: "14px",
            lineHeight: 1,
            display: "flex",
            alignItems: "center",
          }}
        >
          {visible ? (
            // eye-off icon (simple SVG)
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            // eye icon
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
};

// ─── File Upload ─────────────────────────────────────────────────
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

const FILE_TYPE_ICON: Record<string, string> = {
  "image/": "🖼️",
  "video/": "🎬",
  "audio/": "🎵",
  "application/pdf": "📄",
  "application/zip": "📦",
  "application/x-zip": "📦",
  "text/": "📝",
};

function fileIcon(mimeType: string): string {
  for (const [prefix, icon] of Object.entries(FILE_TYPE_ICON)) {
    if (mimeType.startsWith(prefix)) return icon;
  }
  return "📎";
}

/**
 * Returns true if a FileAnswer matches at least one token from an `accept` list.
 * Tokens can be:
 *   - An extension  → ".pdf"  (matches file name ending)
 *   - A MIME wildcard → "image/*"  (matches MIME type prefix)
 *   - An exact MIME  → "application/pdf"  (exact match)
 */
function matchesAccept(file: FileAnswer, tokens: string[]): boolean {
  const ext = "." + file.name.split(".").pop()!.toLowerCase();
  const mime = file.type.toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith(".")) {
      return ext === token;
    }
    if (token.endsWith("/*")) {
      return mime.startsWith(token.slice(0, -1)); // e.g. "image/" prefix
    }
    return mime === token;
  });
}

const DefaultFileInput = ({
  question,
  value,
  onChange,
  error,
  disabled,
}: QuestionComponentProps<FileAnswer[]>) => {
  const files: FileAnswer[] = Array.isArray(value) ? value : [];
  const maxFiles = question.maxFiles ?? 1;
  const multiple = maxFiles > 1;
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Re-validate total size constraint whenever the file list changes
  const checkTotalSize = useCallback(
    (currentFiles: FileAnswer[]): string | null => {
      if (question.maxTotalSize !== undefined) {
        const total = currentFiles.reduce((s, f) => s + f.size, 0);
        if (total > question.maxTotalSize) {
          return `Total size (${formatBytes(total)}) exceeds the ${formatBytes(question.maxTotalSize)} limit`;
        }
      }
      return null;
    },
    [question.maxTotalSize],
  );

  const addFiles = useCallback(
    (incoming: FileList | null) => {
      if (!incoming) return;

      const allIncoming: FileAnswer[] = Array.from(incoming).map((f) => ({
        name: f.name,
        size: f.size,
        type: f.type,
        lastModified: f.lastModified,
        file: f,
      }));

      // Deduplicate against existing files
      const deduplicated = allIncoming.filter(
        (n) => !files.some((e) => e.name === n.name && e.size === n.size),
      );

      // Validate accept types/extensions
      const acceptTokens = question.accept
        ? question.accept.split(",").map((t) => t.trim().toLowerCase())
        : null;

      const typeRejected: FileAnswer[] = [];
      const typeOk: FileAnswer[] = [];
      for (const f of deduplicated) {
        if (!acceptTokens || matchesAccept(f, acceptTokens)) {
          typeOk.push(f);
        } else {
          typeRejected.push(f);
        }
      }

      // Validate per-file size immediately
      const oversized =
        question.maxFileSize !== undefined
          ? typeOk.filter((f) => f.size > question.maxFileSize!)
          : [];
      const sizeOk = typeOk.filter(
        (f) =>
          question.maxFileSize === undefined || f.size <= question.maxFileSize,
      );

      // Respect maxFiles cap
      const available = maxFiles - files.length;
      const toAdd = sizeOk.slice(0, available);
      const tooMany = sizeOk.length - toAdd.length;
      const merged = [...files, ...toAdd];

      // Build inline error message
      const msgs: string[] = [];
      if (typeRejected.length > 0) {
        msgs.push(
          `${typeRejected.map((f) => f.name).join(", ")} ${typeRejected.length === 1 ? "is not an accepted file type" : "are not accepted file types"} (allowed: ${question.accept})`,
        );
      }
      if (oversized.length > 0) {
        const limit = formatBytes(question.maxFileSize!);
        msgs.push(
          `${oversized.map((f) => f.name).join(", ")} ${oversized.length === 1 ? "exceeds" : "exceed"} the ${limit} per-file limit`,
        );
      }
      if (tooMany > 0) {
        msgs.push(
          `${tooMany} file${tooMany > 1 ? "s" : ""} could not be added — maximum of ${maxFiles} reached`,
        );
      }
      const totalErr = checkTotalSize(merged);
      if (totalErr) msgs.push(totalErr);

      setLocalError(msgs.length > 0 ? msgs.join(". ") : null);
      onChange(merged);
    },
    [
      files,
      maxFiles,
      question.accept,
      question.maxFileSize,
      checkTotalSize,
      onChange,
    ],
  );

  const removeFile = useCallback(
    (index: number) => {
      const next = files.filter((_, i) => i !== index);
      // After removal, re-validate remaining files and clear error if all ok
      const msgs: string[] = [];
      if (question.maxFileSize !== undefined) {
        const still = next.filter((f) => f.size > question.maxFileSize!);
        if (still.length > 0) {
          const limit = formatBytes(question.maxFileSize);
          msgs.push(
            `${still.map((f) => f.name).join(", ")} ${still.length === 1 ? "exceeds" : "exceed"} the ${limit} per-file limit`,
          );
        }
      }
      const totalErr = checkTotalSize(next);
      if (totalErr) msgs.push(totalErr);
      setLocalError(msgs.length > 0 ? msgs.join(". ") : null);
      onChange(next);
      // Reset the underlying input so re-selecting the same file triggers change
      if (inputRef.current) inputRef.current.value = "";
    },
    [files, question.maxFileSize, checkTotalSize, onChange],
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragOver(false);
      if (!disabled) addFiles(e.dataTransfer.files);
    },
    [addFiles, disabled],
  );

  const canAddMore = files.length < maxFiles;

  const zoneStyle: React.CSSProperties = {
    border: `2px dashed ${dragOver ? "#3b82f6" : localError || error ? "#ef4444" : "#d1d5db"}`,
    borderRadius: "8px",
    padding: "20px 16px",
    textAlign: "center",
    cursor: disabled || !canAddMore ? "default" : "pointer",
    background: dragOver ? "#eff6ff" : "#fafafa",
    transition: "border-color 0.15s, background 0.15s",
    opacity: disabled ? 0.6 : 1,
  };

  return (
    <div>
      {/* Drop zone */}
      {canAddMore && (
        <div
          style={zoneStyle}
          onClick={() => !disabled && inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          aria-label={`Drop files here or click to browse. ${question.accept ? `Accepted: ${question.accept}.` : ""}`}
        >
          <div style={{ fontSize: "28px", marginBottom: "6px" }}>📁</div>
          <div
            style={{
              fontSize: "13px",
              fontWeight: 600,
              color: "#374151",
              marginBottom: "2px",
            }}
          >
            {dragOver
              ? "Release to upload"
              : "Drop files here or click to browse"}
          </div>
          <div style={{ fontSize: "12px", color: "#9ca3af" }}>
            {[
              question.accept && `Accepted: ${question.accept}`,
              maxFiles > 1 && `Up to ${maxFiles} files`,
              question.maxFileSize &&
                `Max ${formatBytes(question.maxFileSize)} per file`,
              question.maxTotalSize &&
                `Max ${formatBytes(question.maxTotalSize)} total`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </div>
          <input
            ref={inputRef}
            type="file"
            id={question.id}
            accept={question.accept}
            multiple={multiple}
            disabled={disabled}
            style={{ display: "none" }}
            aria-hidden="true"
            onChange={(e) => addFiles(e.target.files)}
          />
        </div>
      )}

      {/* File list */}
      {files.length > 0 && (
        <ul
          style={{
            listStyle: "none",
            margin: canAddMore ? "8px 0 0" : "0",
            padding: 0,
            display: "flex",
            flexDirection: "column",
            gap: "6px",
          }}
        >
          {files.map((f, i) => (
            <li
              key={`${f.name}-${f.size}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 10px",
                background: "#f3f4f6",
                borderRadius: "6px",
                fontSize: "13px",
              }}
            >
              <span style={{ fontSize: "18px", flexShrink: 0 }}>
                {fileIcon(f.type)}
              </span>
              <span
                style={{
                  flex: 1,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  color: "#111827",
                  fontWeight: 500,
                }}
                title={f.name}
              >
                {f.name}
              </span>
              <span
                style={{ flexShrink: 0, color: "#6b7280", fontSize: "12px" }}
              >
                {formatBytes(f.size)}
              </span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeFile(i)}
                  aria-label={`Remove ${f.name}`}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "#ef4444",
                    fontSize: "14px",
                    padding: "0 2px",
                    flexShrink: 0,
                    lineHeight: 1,
                  }}
                >
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* "Add more" button when drop zone is hidden (max reached) */}
      {!canAddMore && !disabled && (
        <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#9ca3af" }}>
          Maximum of {maxFiles} file{maxFiles === 1 ? "" : "s"} reached. Remove
          a file to replace it.
        </p>
      )}

      {/* Inline constraint errors — real-time feedback (engine errors shown by QuestionRenderer) */}
      {localError && (
        <p
          role="alert"
          style={{
            margin: "6px 0 0",
            fontSize: "13px",
            color: "#ef4444",
            display: "flex",
            alignItems: "flex-start",
            gap: "4px",
          }}
        >
          <span aria-hidden="true">⚠</span>
          {localError}
        </p>
      )}
    </div>
  );
};

// ─── Built-in component map ─────────────────────────────────────
const DEFAULT_COMPONENTS: Record<
  string,
  React.ComponentType<QuestionComponentProps<any>>
> = {
  text: DefaultTextInput,
  email: DefaultTextInput,
  number: DefaultTextInput,
  url: DefaultUrlInput,
  password: DefaultPasswordInput,
  textarea: DefaultTextarea,
  radio: DefaultRadioGroup,
  checkbox: DefaultCheckboxGroup,
  select: DefaultSelect,
  date: DefaultDateInput,
  time: DefaultTimeInput,
  datetime: DefaultDatetimeInput,
  slider: DefaultSlider,
  phone: DefaultPhoneInput,
  rating: DefaultRating,
  boolean: DefaultBoolean,
  file: DefaultFileInput,
};

// ─── QuestionRenderer ───────────────────────────────────────────

export interface QuestionRendererProps {
  question: Question;
  value: AnswerValue;
  onChange: (value: AnswerValue) => void;
  error?: string;
  disabled?: boolean;
  /** Custom component overrides */
  components?: QuestionComponents;
  /** Custom class names */
  className?: string;
  /** Question number to display */
  questionNumber?: number;
}

export const QuestionRenderer = memo(
  ({
    question,
    value,
    onChange,
    error,
    disabled = false,
    components = {},
    className,
    questionNumber,
  }: QuestionRendererProps) => {
    const isCustomComponent = Boolean(components[question.type]);
    // Resolve the component for this question type
    const Component =
      (components[question.type] as React.ComponentType<
        QuestionComponentProps<any>
      >) ?? DEFAULT_COMPONENTS[question.type];

    if (!Component) {
      return (
        <div
          style={{
            color: "#ef4444",
            padding: "8px",
            border: "1px solid #ef4444",
            borderRadius: "4px",
          }}
        >
          Unknown question type: &quot;{question.type}&quot;
        </div>
      );
    }

    return (
      <div
        className={className}
        style={{ marginBottom: "20px" }}
        data-question-id={question.id}
        data-question-type={question.type}
      >
        {isCustomComponent ? (
          <Component
            question={question}
            value={value as any}
            onChange={onChange as any}
            error={error}
            disabled={disabled}
            questionNumber={questionNumber}
          />
        ) : (
          <>
            {!question.hideLabel && (
              <label
                id={`${question.id}-label`}
                htmlFor={question.id}
                style={{
                  display: "block",
                  marginBottom: "6px",
                  fontWeight: 500,
                  fontSize: "14px",
                }}
              >
                {questionNumber !== undefined && (
                  <span style={{ marginRight: "4px", color: "#6b7280" }}>
                    {questionNumber}.
                  </span>
                )}
                {question.label}
                {question.required && (
                  <span
                    style={{ color: "#ef4444", marginLeft: "4px" }}
                    aria-hidden="true"
                  >
                    *
                  </span>
                )}
              </label>
            )}

            {question.description && (
              <p
                id={`${question.id}-desc`}
                style={{
                  margin: "0 0 8px",
                  fontSize: "13px",
                  color: "#6b7280",
                }}
              >
                {question.description}
              </p>
            )}

            <Component
              question={question}
              value={value as any}
              onChange={onChange as any}
              error={error}
              disabled={disabled}
              questionNumber={questionNumber}
            />

            {error && (
              <p
                id={`${question.id}-error`}
                role="alert"
                aria-live="assertive"
                aria-atomic="true"
                style={{
                  margin: "4px 0 0",
                  fontSize: "13px",
                  color: "#ef4444",
                }}
              >
                {error}
              </p>
            )}
          </>
        )}
      </div>
    );
  },
);

QuestionRenderer.displayName = "QuestionRenderer";

// ─── Styles ─────────────────────────────────────────────────────
const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 12px",
  fontSize: "14px",
  border: "1px solid #d1d5db",
  borderRadius: "6px",
  boxSizing: "border-box",
  fontFamily: "inherit",
};

const getInputStyle = (error?: string): React.CSSProperties => ({
  ...inputStyle,
  ...(error
    ? { border: "2px solid #ef4444", boxShadow: "0 0 0 1px #ef444433" }
    : {}),
});

export { DEFAULT_COMPONENTS };

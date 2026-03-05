import React, { memo, useCallback, useState } from "react";
import type { Question, QuestionType, Option } from "../types";

export interface QuestionEditorProps {
  question: Question;
  pageId: string;
  onUpdate: (
    questionId: string,
    pageId: string,
    updates: Partial<Question>,
  ) => void;
  onDelete: (questionId: string, pageId: string) => void;
}

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "text", label: "Text Input" },
  { value: "textarea", label: "Textarea" },
  { value: "number", label: "Number" },
  { value: "email", label: "Email" },
  { value: "url", label: "URL" },
  { value: "password", label: "Password" },
  { value: "phone", label: "Phone Number" },
  { value: "radio", label: "Radio Group" },
  { value: "checkbox", label: "Checkbox Group" },
  { value: "select", label: "Dropdown" },
  { value: "date", label: "Date" },
  { value: "time", label: "Time" },
  { value: "datetime", label: "Date & Time" },
  { value: "slider", label: "Slider" },
  { value: "rating", label: "Rating" },
  { value: "boolean", label: "Boolean (Yes/No)" },
  { value: "file", label: "File Upload" },
];

const TYPES_WITH_OPTIONS: QuestionType[] = ["radio", "checkbox", "select"];

export const QuestionEditor = memo(
  ({ question, pageId, onUpdate, onDelete }: QuestionEditorProps) => {
    const [showAdvanced, setShowAdvanced] = useState(false);
    const hasOptions = TYPES_WITH_OPTIONS.includes(question.type);

    const update = useCallback(
      (updates: Partial<Question>) => {
        onUpdate(question.id, pageId, updates);
      },
      [onUpdate, question.id, pageId],
    );

    const addOption = useCallback(() => {
      const options = [...(question.options ?? [])];
      const idx = options.length + 1;
      options.push({ label: `Option ${idx}`, value: `option_${idx}` });
      update({ options });
    }, [question.options, update]);

    const updateOption = useCallback(
      (index: number, field: keyof Option, value: string) => {
        const options = [...(question.options ?? [])];
        options[index] = { ...options[index], [field]: value };
        update({ options });
      },
      [question.options, update],
    );

    const removeOption = useCallback(
      (index: number) => {
        const options = [...(question.options ?? [])];
        options.splice(index, 1);
        update({ options });
      },
      [question.options, update],
    );

    return (
      <div style={editorContainerStyle}>
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "12px",
          }}
        >
          <span
            style={{
              fontSize: "12px",
              color: "#9ca3af",
              fontFamily: "monospace",
            }}
          >
            {question.id}
          </span>
          <button
            type="button"
            onClick={() => onDelete(question.id, pageId)}
            style={deleteBtnStyle}
            title="Delete question"
          >
            ✕
          </button>
        </div>

        {/* Label */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Question Label</label>
          <input
            type="text"
            value={question.label}
            onChange={(e) => update({ label: e.target.value })}
            style={inputStyle}
            placeholder="Enter question label"
          />
        </div>

        {/* Type */}
        <div style={fieldStyle}>
          <label style={labelStyle}>Type</label>
          <select
            value={question.type}
            onChange={(e) => {
              const newType = e.target.value as QuestionType;
              const updates: Partial<Question> = { type: newType };
              // Add default options when switching to a type that needs them
              if (
                TYPES_WITH_OPTIONS.includes(newType) &&
                (!question.options || question.options.length === 0)
              ) {
                updates.options = [
                  { label: "Option 1", value: "option_1" },
                  { label: "Option 2", value: "option_2" },
                ];
              }
              update(updates);
            }}
            style={inputStyle}
          >
            {QUESTION_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {/* Required */}
        <div
          style={{
            ...fieldStyle,
            flexDirection: "row",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <input
            type="checkbox"
            id={`${question.id}-required`}
            checked={question.required ?? false}
            onChange={(e) => update({ required: e.target.checked })}
          />
          <label
            htmlFor={`${question.id}-required`}
            style={{ fontSize: "13px", cursor: "pointer" }}
          >
            Required
          </label>
        </div>

        {/* Rate Count (for rating type) */}
        {question.type === "rating" && (
          <div style={fieldStyle}>
            <label style={labelStyle}>Display Mode</label>
            <div
              style={{
                display: "flex",
                gap: "6px",
              }}
            >
              {(["stars", "buttons"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => update({ displayMode: mode })}
                  style={{
                    flex: 1,
                    padding: "6px 12px",
                    fontSize: "12px",
                    fontWeight: 600,
                    border:
                      (question.displayMode ?? "stars") === mode
                        ? "2px solid #3b82f6"
                        : "1px solid #d1d5db",
                    borderRadius: "6px",
                    background:
                      (question.displayMode ?? "stars") === mode
                        ? "#eff6ff"
                        : "#fff",
                    color:
                      (question.displayMode ?? "stars") === mode
                        ? "#3b82f6"
                        : "#374151",
                    cursor: "pointer",
                    textTransform: "capitalize" as const,
                  }}
                >
                  {mode === "stars" ? "★ Stars" : "# Buttons"}
                </button>
              ))}
            </div>
          </div>
        )}
        {question.type === "rating" && (
          <div style={fieldStyle}>
            <label style={labelStyle}>
              {(question.displayMode ?? "stars") === "stars"
                ? "Number of Stars"
                : "Number of Buttons"}
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <input
                type="range"
                min={2}
                max={10}
                value={question.rateCount ?? 5}
                onChange={(e) => update({ rateCount: Number(e.target.value) })}
                style={{ flex: 1 }}
              />
              <span
                style={{
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#374151",
                  minWidth: "20px",
                  textAlign: "center",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {question.rateCount ?? 5}
              </span>
            </div>
            <div style={{ display: "flex", gap: "2px", marginTop: "6px" }}>
              {Array.from({ length: question.rateCount ?? 5 }, (_, i) => (
                <span
                  key={i}
                  style={{
                    fontSize:
                      (question.displayMode ?? "stars") === "stars"
                        ? "16px"
                        : "12px",
                    color:
                      (question.displayMode ?? "stars") === "stars"
                        ? "#fbbf24"
                        : "#3b82f6",
                    fontWeight:
                      (question.displayMode ?? "stars") === "buttons"
                        ? 600
                        : undefined,
                  }}
                >
                  {(question.displayMode ?? "stars") === "stars" ? "★" : i + 1}
                </span>
              ))}
            </div>
          </div>
        )}
        {question.type === "rating" && (
          <div style={fieldStyle}>
            <label style={labelStyle}>Min Label</label>
            <input
              value={question.minLabel ?? ""}
              onChange={(e) =>
                update({ minLabel: e.target.value || undefined })
              }
              placeholder="e.g. Not at all likely"
              style={{ ...inputStyle, fontSize: "12px" }}
            />
          </div>
        )}
        {question.type === "rating" && (
          <div style={fieldStyle}>
            <label style={labelStyle}>Max Label</label>
            <input
              value={question.maxLabel ?? ""}
              onChange={(e) =>
                update({ maxLabel: e.target.value || undefined })
              }
              placeholder="e.g. Extremely likely"
              style={{ ...inputStyle, fontSize: "12px" }}
            />
          </div>
        )}

        {/* Slider options */}
        {question.type === "slider" && (
          <>
            <div style={fieldStyle}>
              <label style={labelStyle}>Min / Max / Step</label>
              <div style={{ display: "flex", gap: "6px" }}>
                <input
                  type="number"
                  value={question.sliderMin ?? 0}
                  onChange={(e) =>
                    update({ sliderMin: Number(e.target.value) })
                  }
                  placeholder="Min"
                  style={{ ...inputStyle, flex: 1 }}
                />
                <input
                  type="number"
                  value={question.sliderMax ?? 100}
                  onChange={(e) =>
                    update({ sliderMax: Number(e.target.value) })
                  }
                  placeholder="Max"
                  style={{ ...inputStyle, flex: 1 }}
                />
                <input
                  type="number"
                  value={question.sliderStep ?? 1}
                  onChange={(e) =>
                    update({ sliderStep: Number(e.target.value) })
                  }
                  placeholder="Step"
                  style={{ ...inputStyle, flex: 1 }}
                />
              </div>
            </div>
            <div style={fieldStyle}>
              <label style={labelStyle}>Unit</label>
              <input
                value={question.unit ?? ""}
                onChange={(e) => update({ unit: e.target.value || undefined })}
                placeholder="e.g. %, px, kg"
                style={{ ...inputStyle, fontSize: "12px" }}
              />
            </div>
            <div style={fieldStyle}>
              <label style={labelStyle}>Min Label</label>
              <input
                value={question.minLabel ?? ""}
                onChange={(e) =>
                  update({ minLabel: e.target.value || undefined })
                }
                placeholder="e.g. Low"
                style={{ ...inputStyle, fontSize: "12px" }}
              />
            </div>
            <div style={fieldStyle}>
              <label style={labelStyle}>Max Label</label>
              <input
                value={question.maxLabel ?? ""}
                onChange={(e) =>
                  update({ maxLabel: e.target.value || undefined })
                }
                placeholder="e.g. High"
                style={{ ...inputStyle, fontSize: "12px" }}
              />
            </div>
            <div
              style={{
                ...fieldStyle,
                flexDirection: "row",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <input
                type="checkbox"
                id={`${question.id}-show-value`}
                checked={question.showValue !== false}
                onChange={(e) => update({ showValue: e.target.checked })}
              />
              <label
                htmlFor={`${question.id}-show-value`}
                style={{ fontSize: "13px", cursor: "pointer" }}
              >
                Show current value
              </label>
            </div>
          </>
        )}

        {/* Phone options */}
        {question.type === "phone" && (
          <div style={fieldStyle}>
            <label style={labelStyle}>Country Code</label>
            <input
              value={question.countryCode ?? ""}
              onChange={(e) =>
                update({ countryCode: e.target.value || undefined })
              }
              placeholder="e.g. +1, +91, +44"
              style={{ ...inputStyle, fontSize: "12px" }}
            />
          </div>
        )}

        {/* Password options */}
        {question.type === "password" && (
          <div style={fieldStyle}>
            <label
              style={{
                ...labelStyle,
                display: "flex",
                alignItems: "center",
                gap: "8px",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={question.passwordShowToggle !== false}
                onChange={(e) =>
                  update({ passwordShowToggle: e.target.checked })
                }
              />
              Show / hide toggle button
            </label>
          </div>
        )}

        {/* Time options */}
        {question.type === "time" && (
          <>
            <div style={fieldStyle}>
              <label style={labelStyle}>Time Format</label>
              <div style={{ display: "flex", gap: "6px" }}>
                {(["24h", "12h"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => update({ timeFormat: fmt })}
                    style={{
                      flex: 1,
                      padding: "6px 12px",
                      fontSize: "12px",
                      fontWeight: 600,
                      border:
                        (question.timeFormat ?? "24h") === fmt
                          ? "2px solid #3b82f6"
                          : "1px solid #d1d5db",
                      borderRadius: "6px",
                      background:
                        (question.timeFormat ?? "24h") === fmt
                          ? "#eff6ff"
                          : "#fff",
                      color:
                        (question.timeFormat ?? "24h") === fmt
                          ? "#3b82f6"
                          : "#374151",
                      cursor: "pointer",
                    }}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
            <div style={fieldStyle}>
              <label style={labelStyle}>Min / Max Time</label>
              <div style={{ display: "flex", gap: "6px" }}>
                <input
                  type="time"
                  value={question.minTime ?? ""}
                  onChange={(e) =>
                    update({ minTime: e.target.value || undefined })
                  }
                  style={{ ...inputStyle, flex: 1 }}
                />
                <input
                  type="time"
                  value={question.maxTime ?? ""}
                  onChange={(e) =>
                    update({ maxTime: e.target.value || undefined })
                  }
                  style={{ ...inputStyle, flex: 1 }}
                />
              </div>
            </div>
          </>
        )}

        {/* Datetime options */}
        {question.type === "datetime" && (
          <div style={fieldStyle}>
            <label style={labelStyle}>Min / Max Datetime</label>
            <div style={{ display: "flex", gap: "6px" }}>
              <input
                type="datetime-local"
                value={question.minDatetime ?? ""}
                onChange={(e) =>
                  update({ minDatetime: e.target.value || undefined })
                }
                style={{ ...inputStyle, flex: 1, fontSize: "12px" }}
              />
              <input
                type="datetime-local"
                value={question.maxDatetime ?? ""}
                onChange={(e) =>
                  update({ maxDatetime: e.target.value || undefined })
                }
                style={{ ...inputStyle, flex: 1, fontSize: "12px" }}
              />
            </div>
          </div>
        )}

        {/* File upload options */}
        {question.type === "file" && (
          <>
            <div style={fieldStyle}>
              <label style={labelStyle}>Accepted File Types</label>
              <input
                type="text"
                value={question.accept ?? ""}
                onChange={(e) =>
                  update({ accept: e.target.value || undefined })
                }
                placeholder="e.g. image/*,.pdf,.docx"
                style={{ ...inputStyle, fontSize: "12px" }}
              />
              <span
                style={{ fontSize: "11px", color: "#9ca3af", marginTop: "2px" }}
              >
                Comma-separated MIME types or extensions
              </span>
            </div>

            <div style={fieldStyle}>
              <label style={labelStyle}>Max Files</label>
              <div
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                <input
                  type="range"
                  min={1}
                  max={20}
                  value={question.maxFiles ?? 1}
                  onChange={(e) => update({ maxFiles: Number(e.target.value) })}
                  style={{ flex: 1 }}
                />
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#374151",
                    minWidth: "24px",
                    textAlign: "center",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {question.maxFiles ?? 1}
                </span>
              </div>
              <span
                style={{ fontSize: "11px", color: "#9ca3af", marginTop: "2px" }}
              >
                {(question.maxFiles ?? 1) > 1
                  ? "Multiple files enabled"
                  : "Single file"}
              </span>
            </div>

            <div style={fieldStyle}>
              <label style={labelStyle}>Max File Size</label>
              <div
                style={{ display: "flex", gap: "6px", alignItems: "center" }}
              >
                <input
                  type="number"
                  min={0}
                  value={
                    question.maxFileSize !== undefined
                      ? Math.round(question.maxFileSize / (1024 * 1024))
                      : ""
                  }
                  onChange={(e) => {
                    const mb = Number(e.target.value);
                    update({
                      maxFileSize: mb > 0 ? mb * 1024 * 1024 : undefined,
                    });
                  }}
                  placeholder="No limit"
                  style={{ ...inputStyle, flex: 1 }}
                />
                <span
                  style={{
                    fontSize: "13px",
                    color: "#6b7280",
                    whiteSpace: "nowrap",
                  }}
                >
                  MB / file
                </span>
              </div>
            </div>

            <div style={fieldStyle}>
              <label style={labelStyle}>Max Total Size</label>
              <div
                style={{ display: "flex", gap: "6px", alignItems: "center" }}
              >
                <input
                  type="number"
                  min={0}
                  value={
                    question.maxTotalSize !== undefined
                      ? Math.round(question.maxTotalSize / (1024 * 1024))
                      : ""
                  }
                  onChange={(e) => {
                    const mb = Number(e.target.value);
                    update({
                      maxTotalSize: mb > 0 ? mb * 1024 * 1024 : undefined,
                    });
                  }}
                  placeholder="No limit"
                  style={{ ...inputStyle, flex: 1 }}
                />
                <span
                  style={{
                    fontSize: "13px",
                    color: "#6b7280",
                    whiteSpace: "nowrap",
                  }}
                >
                  MB total
                </span>
              </div>
            </div>
          </>
        )}

        {/* Options (for radio/checkbox/select) */}
        {hasOptions && (
          <div style={fieldStyle}>
            <label style={labelStyle}>Options</label>
            {question.options?.map((opt, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  gap: "6px",
                  marginBottom: "6px",
                  alignItems: "center",
                }}
              >
                <input
                  type="text"
                  value={opt.label}
                  onChange={(e) => updateOption(idx, "label", e.target.value)}
                  placeholder="Label"
                  style={{ ...inputStyle, flex: 1 }}
                />
                <input
                  type="text"
                  value={opt.value}
                  onChange={(e) => updateOption(idx, "value", e.target.value)}
                  placeholder="Value"
                  style={{ ...inputStyle, flex: 1 }}
                />
                <button
                  type="button"
                  onClick={() => removeOption(idx)}
                  style={{ ...deleteBtnStyle, fontSize: "14px" }}
                  title="Remove option"
                >
                  ✕
                </button>
              </div>
            ))}
            <button type="button" onClick={addOption} style={addOptionBtnStyle}>
              + Add Option
            </button>
          </div>
        )}

        {/* Advanced toggle */}
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          style={{
            background: "none",
            border: "none",
            color: "#3b82f6",
            fontSize: "13px",
            cursor: "pointer",
            padding: "4px 0",
            fontFamily: "inherit",
          }}
        >
          {showAdvanced ? "▾ Hide Advanced" : "▸ Show Advanced"}
        </button>

        {showAdvanced && (
          <div style={{ marginTop: "8px" }}>
            {/* Description */}
            <div style={fieldStyle}>
              <label style={labelStyle}>Description</label>
              <input
                type="text"
                value={question.description ?? ""}
                onChange={(e) =>
                  update({ description: e.target.value || undefined })
                }
                style={inputStyle}
                placeholder="Optional helper text"
              />
            </div>

            {/* Placeholder */}
            <div style={fieldStyle}>
              <label style={labelStyle}>Placeholder</label>
              <input
                type="text"
                value={question.placeholder ?? ""}
                onChange={(e) =>
                  update({ placeholder: e.target.value || undefined })
                }
                style={inputStyle}
                placeholder="Input placeholder"
              />
            </div>

            {/* Visible If */}
            <div style={fieldStyle}>
              <label style={labelStyle}>Visible If (condition)</label>
              <input
                type="text"
                value={question.visibleIf ?? ""}
                onChange={(e) =>
                  update({ visibleIf: e.target.value || undefined })
                }
                style={{
                  ...inputStyle,
                  fontFamily: "monospace",
                  fontSize: "12px",
                }}
                placeholder="{q1} === 'yes'"
              />
              <span style={{ fontSize: "11px", color: "#9ca3af" }}>
                Use {"{questionId}"} to reference other answers
              </span>
            </div>

            {/* Default Value */}
            <div style={fieldStyle}>
              <label style={labelStyle}>Default Value</label>
              <input
                type="text"
                value={String(question.defaultValue ?? "")}
                onChange={(e) =>
                  update({ defaultValue: e.target.value || undefined })
                }
                style={inputStyle}
                placeholder="Default answer"
              />
            </div>
          </div>
        )}
      </div>
    );
  },
);

QuestionEditor.displayName = "QuestionEditor";

// ─── Styles ─────────────────────────────────────────────────────
const editorContainerStyle: React.CSSProperties = {
  padding: "16px",
  border: "1px solid #e5e7eb",
  borderRadius: "8px",
  backgroundColor: "#fff",
};

const fieldStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  marginBottom: "12px",
};

const labelStyle: React.CSSProperties = {
  fontSize: "12px",
  fontWeight: 600,
  color: "#374151",
  marginBottom: "4px",
  textTransform: "uppercase",
  letterSpacing: "0.5px",
};

const inputStyle: React.CSSProperties = {
  padding: "6px 10px",
  fontSize: "13px",
  border: "1px solid #d1d5db",
  borderRadius: "4px",
  outline: "none",
  fontFamily: "inherit",
  boxSizing: "border-box",
};

const deleteBtnStyle: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "#ef4444",
  cursor: "pointer",
  fontSize: "16px",
  padding: "2px 6px",
  borderRadius: "4px",
  lineHeight: 1,
};

const addOptionBtnStyle: React.CSSProperties = {
  background: "none",
  border: "1px dashed #d1d5db",
  borderRadius: "4px",
  padding: "6px 12px",
  fontSize: "13px",
  color: "#6b7280",
  cursor: "pointer",
  width: "100%",
  fontFamily: "inherit",
};

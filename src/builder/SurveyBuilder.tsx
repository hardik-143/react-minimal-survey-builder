import React, {
  useReducer,
  useCallback,
  useEffect,
  useRef,
  useState,
  memo,
  useMemo,
} from "react";
import type { SurveySchema, Question } from "../types";
import { builderReducer, createInitialBuilderState } from "./builder-reducer";
import { QuestionEditor } from "./QuestionEditor";
import { SurveyRenderer } from "../react/SurveyRenderer";

// ─── SurveyBuilder Props ────────────────────────────────────────

export interface SurveyBuilderProps {
  /** Current schema value (controlled) */
  value?: SurveySchema;
  /** Called when the schema changes */
  onChange?: (schema: SurveySchema) => void;
  /** Custom class name */
  className?: string;
  /** Show the live preview panel */
  showPreview?: boolean;
  /** Show the JSON editor panel */
  showJson?: boolean;
  /** Customize builder layout */
  layout?: "horizontal" | "vertical";
}

export const SurveyBuilder = memo(
  ({
    value,
    onChange,
    className,
    showPreview = true,
    showJson = false,
    layout = "horizontal",
  }: SurveyBuilderProps) => {
    const [state, dispatch] = useReducer(builderReducer, value, (initial) =>
      createInitialBuilderState(initial),
    );
    const [activeTab, setActiveTab] = useState<"editor" | "preview" | "json">(
      "editor",
    );
    const dragItemRef = useRef<{ pageId: string; index: number } | null>(null);
    const dragOverItemRef = useRef<{ pageId: string; index: number } | null>(
      null,
    );

    // Sync controlled value
    const prevValueRef = useRef(value);
    useEffect(() => {
      if (value && value !== prevValueRef.current) {
        dispatch({ type: "SET_SCHEMA", payload: value });
        prevValueRef.current = value;
      }
    }, [value]);

    // Notify parent of changes
    const prevSchemaRef = useRef(state.schema);
    useEffect(() => {
      if (state.schema !== prevSchemaRef.current) {
        onChange?.(state.schema);
        prevSchemaRef.current = state.schema;
      }
    }, [state.schema, onChange]);

    const selectedPage = useMemo(
      () =>
        state.schema.pages.find((p) => p.id === state.selectedPageId) ??
        state.schema.pages[0],
      [state.schema.pages, state.selectedPageId],
    );

    // ─── Handlers ─────────────────────────────────────────────
    const handleAddQuestion = useCallback((pageId: string) => {
      dispatch({ type: "ADD_QUESTION", payload: { pageId } });
    }, []);

    const handleUpdateQuestion = useCallback(
      (questionId: string, pageId: string, updates: Partial<Question>) => {
        dispatch({
          type: "UPDATE_QUESTION",
          payload: { pageId, questionId, updates },
        });
      },
      [],
    );

    const handleDeleteQuestion = useCallback(
      (questionId: string, pageId: string) => {
        dispatch({ type: "REMOVE_QUESTION", payload: { pageId, questionId } });
      },
      [],
    );

    const handleSelectQuestion = useCallback((questionId: string | null) => {
      dispatch({ type: "SELECT_QUESTION", payload: { questionId } });
    }, []);

    // ─── Drag & Drop (HTML5 native — zero dependencies) ─────
    const handleDragStart = useCallback((pageId: string, index: number) => {
      dragItemRef.current = { pageId, index };
      dispatch({ type: "SET_DRAGGING", payload: true });
    }, []);

    const handleDragOver = useCallback(
      (e: React.DragEvent, pageId: string, index: number) => {
        e.preventDefault();
        dragOverItemRef.current = { pageId, index };
      },
      [],
    );

    const handleDrop = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      const from = dragItemRef.current;
      const to = dragOverItemRef.current;

      if (from && to) {
        if (from.pageId === to.pageId) {
          dispatch({
            type: "REORDER_QUESTIONS",
            payload: {
              pageId: from.pageId,
              fromIndex: from.index,
              toIndex: to.index,
            },
          });
        } else {
          dispatch({
            type: "MOVE_QUESTION",
            payload: {
              fromPageId: from.pageId,
              toPageId: to.pageId,
              fromIndex: from.index,
              toIndex: to.index,
            },
          });
        }
      }

      dragItemRef.current = null;
      dragOverItemRef.current = null;
      dispatch({ type: "SET_DRAGGING", payload: false });
    }, []);

    const handleDragEnd = useCallback(() => {
      dragItemRef.current = null;
      dragOverItemRef.current = null;
      dispatch({ type: "SET_DRAGGING", payload: false });
    }, []);

    // ─── Survey title editing ───────────────────────────────────
    const handleTitleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        dispatch({
          type: "SET_SCHEMA",
          payload: { ...state.schema, title: e.target.value },
        });
      },
      [state.schema],
    );

    // ─── JSON editor ───────────────────────────────────────────
    const jsonString = useMemo(
      () => JSON.stringify(state.schema, null, 2),
      [state.schema],
    );

    const handleJsonChange = useCallback(
      (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        try {
          const parsed = JSON.parse(e.target.value);
          dispatch({ type: "SET_SCHEMA", payload: parsed });
        } catch {
          // Invalid JSON — ignore until valid
        }
      },
      [],
    );

    // ─── Render ─────────────────────────────────────────────────
    const isHorizontal = layout === "horizontal";

    return (
      <div
        className={className}
        style={{
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          display: "flex",
          flexDirection: isHorizontal ? "row" : "column",
          gap: "16px",
          minHeight: "500px",
        }}
      >
        {/* LEFT: Builder Panel */}
        <div
          style={{
            flex: isHorizontal ? "1 1 50%" : "auto",
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Tabs */}
          <div
            style={{
              display: "flex",
              gap: "0",
              borderBottom: "1px solid #e5e7eb",
              marginBottom: "16px",
            }}
          >
            {(["editor", "preview", "json"] as const)
              .filter((tab) => {
                if (tab === "preview" && !showPreview) return false;
                if (tab === "json" && !showJson) return false;
                return true;
              })
              .map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  style={{
                    padding: "8px 16px",
                    fontSize: "13px",
                    fontWeight: activeTab === tab ? 600 : 400,
                    color: activeTab === tab ? "#3b82f6" : "#6b7280",
                    background: "none",
                    border: "none",
                    borderBottom:
                      activeTab === tab
                        ? "2px solid #3b82f6"
                        : "2px solid transparent",
                    cursor: "pointer",
                    fontFamily: "inherit",
                    textTransform: "capitalize",
                  }}
                >
                  {tab}
                </button>
              ))}
          </div>

          {/* Editor Tab */}
          {activeTab === "editor" && (
            <div style={{ flex: 1, overflow: "auto" }}>
              {/* Survey Title */}
              <div style={{ marginBottom: "16px" }}>
                <input
                  type="text"
                  value={state.schema.title ?? ""}
                  onChange={handleTitleChange}
                  placeholder="Survey Title"
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    fontSize: "18px",
                    fontWeight: 700,
                    border: "1px solid #e5e7eb",
                    borderRadius: "6px",
                    outline: "none",
                    boxSizing: "border-box",
                    fontFamily: "inherit",
                  }}
                />
              </div>

              {/* Page Tabs */}
              <div
                style={{
                  display: "flex",
                  gap: "8px",
                  marginBottom: "16px",
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                {state.schema.pages.map((page, idx) => (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: "SELECT_PAGE",
                        payload: { pageId: page.id },
                      })
                    }
                    style={{
                      padding: "6px 14px",
                      fontSize: "13px",
                      fontWeight: state.selectedPageId === page.id ? 600 : 400,
                      backgroundColor:
                        state.selectedPageId === page.id
                          ? "#3b82f6"
                          : "#f3f4f6",
                      color:
                        state.selectedPageId === page.id ? "#fff" : "#374151",
                      border: "none",
                      borderRadius: "16px",
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    {page.title || `Page ${idx + 1}`}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => dispatch({ type: "ADD_PAGE" })}
                  style={{
                    padding: "6px 14px",
                    fontSize: "13px",
                    backgroundColor: "transparent",
                    color: "#3b82f6",
                    border: "1px dashed #3b82f6",
                    borderRadius: "16px",
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  + Page
                </button>
                {state.schema.pages.length > 1 && state.selectedPageId && (
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: "REMOVE_PAGE",
                        payload: { pageId: state.selectedPageId! },
                      })
                    }
                    style={{
                      padding: "4px 8px",
                      fontSize: "12px",
                      backgroundColor: "transparent",
                      color: "#ef4444",
                      border: "none",
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                    title="Remove current page"
                  >
                    Remove Page
                  </button>
                )}
              </div>

              {/* Page Title */}
              {selectedPage && (
                <div style={{ marginBottom: "12px" }}>
                  <input
                    type="text"
                    value={selectedPage.title ?? ""}
                    onChange={(e) =>
                      dispatch({
                        type: "UPDATE_PAGE",
                        payload: {
                          pageId: selectedPage.id,
                          updates: { title: e.target.value },
                        },
                      })
                    }
                    placeholder="Page Title"
                    style={{
                      width: "100%",
                      padding: "6px 10px",
                      fontSize: "14px",
                      border: "1px solid #e5e7eb",
                      borderRadius: "4px",
                      outline: "none",
                      boxSizing: "border-box",
                      fontFamily: "inherit",
                    }}
                  />
                </div>
              )}

              {/* Questions List */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                {selectedPage?.questions.map((question, idx) => (
                  <div
                    key={question.id}
                    draggable
                    onDragStart={() => handleDragStart(selectedPage.id, idx)}
                    onDragOver={(e) => handleDragOver(e, selectedPage.id, idx)}
                    onDrop={handleDrop}
                    onDragEnd={handleDragEnd}
                    onClick={() => handleSelectQuestion(question.id)}
                    style={{
                      cursor: "grab",
                      opacity: state.isDragging ? 0.8 : 1,
                      border:
                        state.selectedQuestionId === question.id
                          ? "2px solid #3b82f6"
                          : "1px solid transparent",
                      borderRadius: "10px",
                      transition: "border-color 0.15s ease",
                    }}
                  >
                    {/* Drag Handle + Collapsed View */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "8px 12px",
                        backgroundColor: "#f9fafb",
                        borderRadius:
                          state.selectedQuestionId === question.id
                            ? "8px 8px 0 0"
                            : "8px",
                        borderBottom:
                          state.selectedQuestionId === question.id
                            ? "1px solid #e5e7eb"
                            : "none",
                      }}
                    >
                      <span
                        style={{
                          color: "#9ca3af",
                          cursor: "grab",
                          userSelect: "none",
                        }}
                      >
                        ⠿
                      </span>
                      <span
                        style={{ flex: 1, fontSize: "14px", fontWeight: 500 }}
                      >
                        {question.label || "Untitled"}
                      </span>
                      <span
                        style={{
                          fontSize: "11px",
                          padding: "2px 8px",
                          backgroundColor: "#e5e7eb",
                          borderRadius: "10px",
                          color: "#6b7280",
                        }}
                      >
                        {question.type}
                      </span>
                    </div>

                    {/* Expanded Editor */}
                    {state.selectedQuestionId === question.id && (
                      <QuestionEditor
                        question={question}
                        pageId={selectedPage.id}
                        onUpdate={handleUpdateQuestion}
                        onDelete={handleDeleteQuestion}
                      />
                    )}
                  </div>
                ))}

                {/* Add Question Button */}
                <button
                  type="button"
                  onClick={() =>
                    handleAddQuestion(
                      selectedPage?.id ?? state.schema.pages[0].id,
                    )
                  }
                  style={{
                    padding: "12px",
                    fontSize: "14px",
                    fontWeight: 500,
                    color: "#6b7280",
                    backgroundColor: "#fff",
                    border: "2px dashed #d1d5db",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontFamily: "inherit",
                    transition: "border-color 0.15s ease, color 0.15s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = "#3b82f6";
                    e.currentTarget.style.color = "#3b82f6";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = "#d1d5db";
                    e.currentTarget.style.color = "#6b7280";
                  }}
                >
                  + Add Question
                </button>
              </div>
            </div>
          )}

          {/* Preview Tab */}
          {activeTab === "preview" && showPreview && (
            <div
              style={{
                flex: 1,
                overflow: "auto",
                padding: "16px",
                backgroundColor: "#f9fafb",
                borderRadius: "8px",
              }}
            >
              <SurveyRenderer
                schema={state.schema}
                options={{
                  onSubmit: (answers) =>
                    console.log("Preview submit:", answers),
                }}
              />
            </div>
          )}

          {/* JSON Tab */}
          {activeTab === "json" && (
            <div style={{ flex: 1 }}>
              <textarea
                value={jsonString}
                onChange={handleJsonChange}
                style={{
                  width: "100%",
                  height: "100%",
                  minHeight: "400px",
                  padding: "12px",
                  fontSize: "12px",
                  fontFamily: '"SF Mono", "Fira Code", monospace',
                  border: "1px solid #e5e7eb",
                  borderRadius: "6px",
                  resize: "vertical",
                  outline: "none",
                  boxSizing: "border-box",
                  backgroundColor: "#fafafa",
                  lineHeight: 1.5,
                }}
              />
            </div>
          )}
        </div>

        {/* RIGHT: Live Preview (only in horizontal layout, editor tab) */}
        {isHorizontal && showPreview && activeTab === "editor" && (
          <div
            style={{
              flex: "1 1 50%",
              minWidth: 0,
              padding: "20px",
              backgroundColor: "#f9fafb",
              borderRadius: "8px",
              border: "1px solid #e5e7eb",
              overflow: "auto",
            }}
          >
            <div
              style={{
                fontSize: "12px",
                color: "#9ca3af",
                marginBottom: "12px",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                fontWeight: 600,
              }}
            >
              Live Preview
            </div>
            <SurveyRenderer
              schema={state.schema}
              options={{
                onSubmit: (answers) => console.log("Preview submit:", answers),
              }}
            />
          </div>
        )}
      </div>
    );
  },
);

SurveyBuilder.displayName = "SurveyBuilder";

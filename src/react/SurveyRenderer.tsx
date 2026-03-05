import React, { memo, useMemo, useCallback } from "react";
import type {
  SurveySchema,
  SurveyOptions,
  QuestionComponents,
  AnswerValue,
} from "../types";
import { useSurvey } from "./useSurvey";
import { QuestionRenderer } from "./QuestionRenderer";

// ─── SurveyRenderer Props ───────────────────────────────────────

export interface SurveyRendererProps {
  /** The survey JSON schema */
  schema: SurveySchema;
  /** Survey options (callbacks, initial answers, etc.) */
  options?: SurveyOptions;
  /** Custom component overrides by question type */
  components?: QuestionComponents;
  /** Custom class name for the survey container */
  className?: string;
  /** Render prop for full control over layout */
  children?: (survey: ReturnType<typeof useSurvey>) => React.ReactNode;
  /** Disable all inputs */
  disabled?: boolean;
  /** Custom header renderer */
  renderHeader?: (props: {
    title?: string;
    description?: string;
    progress: number;
    currentPage: number;
    totalPages: number;
  }) => React.ReactNode;
  /** Custom footer/navigation renderer */
  renderFooter?: (props: {
    hasPrevPage: boolean;
    hasNextPage: boolean;
    isLastPage: boolean;
    prevPage: () => void;
    nextPage: () => void;
    submit: () => void;
    isValid: boolean;
  }) => React.ReactNode;
  /** Custom success/thank-you screen */
  renderComplete?: () => React.ReactNode;
}

export const SurveyRenderer = memo(
  ({
    schema,
    options,
    components,
    className,
    children,
    disabled = false,
    renderHeader,
    renderFooter,
    renderComplete,
  }: SurveyRendererProps) => {
    const survey = useSurvey(schema, options);
    const {
      survey: parsedSchema,
      answers,
      setAnswer,
      errors,
      getError,
      currentPageIndex,
      totalPages,
      hasNextPage,
      hasPrevPage,
      nextPage,
      prevPage,
      submit,
      isSubmitted,
      isValid,
      progress,
      getPageQuestions,
    } = survey;

    const currentPage = parsedSchema.pages[currentPageIndex];
    const visibleQuestions = useMemo(
      () => getPageQuestions(currentPageIndex),
      [getPageQuestions, currentPageIndex],
    );
    const isLastPage = currentPageIndex === totalPages - 1;

    const handleSubmit = useCallback(
      (e?: React.FormEvent) => {
        e?.preventDefault();
        submit();
      },
      [submit],
    );

    // ─── Render prop mode ────────────────────────────────────
    if (children) {
      return <>{children(survey)}</>;
    }

    // ─── Submitted state ─────────────────────────────────────
    if (isSubmitted) {
      if (renderComplete) return <>{renderComplete()}</>;
      return (
        <div style={{ textAlign: "center", padding: "40px 20px" }}>
          <div style={{ fontSize: "48px", marginBottom: "16px" }}>✓</div>
          <h2 style={{ margin: "0 0 8px", fontSize: "20px", fontWeight: 600 }}>
            Thank you!
          </h2>
          <p style={{ margin: 0, color: "#6b7280" }}>
            Your response has been submitted.
          </p>
        </div>
      );
    }

    // ─── Question numbering ─────────────────────────────────
    const showNumbers = parsedSchema.settings?.showQuestionNumbers ?? true;
    let questionOffset = 0;
    if (showNumbers) {
      for (let i = 0; i < currentPageIndex; i++) {
        questionOffset += parsedSchema.pages[i].questions.length;
      }
    }

    return (
      <form
        className={`rmsb-survey ${className ?? ""}`.trim()}
        onSubmit={handleSubmit}
        noValidate
        style={{
          maxWidth: "640px",
          margin: "0 auto",
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        }}
      >
        {/* Scoped keyboard-focus styles for accessibility */}
        <style>{`
          .rmsb-survey input:focus-visible,
          .rmsb-survey textarea:focus-visible,
          .rmsb-survey select:focus-visible {
            outline: 2px solid #3b82f6;
            outline-offset: 1px;
            border-color: #3b82f6 !important;
          }
          .rmsb-survey button:focus-visible {
            outline: 2px solid #3b82f6;
            outline-offset: 2px;
          }
          .rmsb-survey input[type="radio"]:focus-visible,
          .rmsb-survey input[type="checkbox"]:focus-visible {
            outline: 2px solid #3b82f6;
            outline-offset: 2px;
          }
          .rmsb-survey input[type="range"]:focus-visible {
            outline: 2px solid #3b82f6;
            outline-offset: 2px;
          }
        `}</style>

        {/* Header */}
        {renderHeader ? (
          renderHeader({
            title: parsedSchema.title,
            description: parsedSchema.description,
            progress,
            currentPage: currentPageIndex + 1,
            totalPages,
          })
        ) : (
          <div style={{ marginBottom: "24px" }}>
            {parsedSchema.title && (
              <h1
                style={{ margin: "0 0 4px", fontSize: "24px", fontWeight: 700 }}
              >
                {parsedSchema.title}
              </h1>
            )}
            {parsedSchema.description && (
              <p
                style={{
                  margin: "0 0 12px",
                  color: "#6b7280",
                  fontSize: "14px",
                }}
              >
                {parsedSchema.description}
              </p>
            )}
            {parsedSchema.settings?.showProgress && totalPages > 1 && (
              <div style={{ marginBottom: "16px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "12px",
                    color: "#6b7280",
                    marginBottom: "4px",
                  }}
                >
                  <span>
                    Page {currentPageIndex + 1} of {totalPages}
                  </span>
                  <span>{progress}% complete</span>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: "4px",
                    backgroundColor: "#e5e7eb",
                    borderRadius: "2px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${progress}%`,
                      height: "100%",
                      backgroundColor: "#3b82f6",
                      borderRadius: "2px",
                      transition: "width 0.3s ease",
                    }}
                  />
                </div>
              </div>
            )}
            {currentPage?.title && (
              <h2
                style={{ margin: "0 0 4px", fontSize: "18px", fontWeight: 600 }}
              >
                {currentPage.title}
              </h2>
            )}
            {currentPage?.description && (
              <p
                style={{
                  margin: "0 0 8px",
                  color: "#6b7280",
                  fontSize: "13px",
                }}
              >
                {currentPage.description}
              </p>
            )}
          </div>
        )}

        {/* Questions */}
        {visibleQuestions.map((question, idx) => (
          <QuestionRenderer
            key={question.id}
            question={question}
            value={answers[question.id]}
            onChange={(value: AnswerValue) => setAnswer(question.id, value)}
            error={getError(question.id)}
            disabled={disabled}
            components={components}
            questionNumber={showNumbers ? questionOffset + idx + 1 : undefined}
          />
        ))}

        {/* Footer / Navigation */}
        {renderFooter ? (
          renderFooter({
            hasPrevPage,
            hasNextPage,
            isLastPage,
            prevPage,
            nextPage: () => nextPage(),
            submit: () => submit(),
            isValid,
          })
        ) : (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: "24px",
              gap: "12px",
            }}
          >
            {hasPrevPage && parsedSchema.settings?.allowBack ? (
              <button
                type="button"
                onClick={prevPage}
                style={secondaryBtnStyle}
              >
                {parsedSchema.settings?.prevText ?? "Previous"}
              </button>
            ) : (
              <div />
            )}

            {isLastPage ? (
              <button type="submit" style={primaryBtnStyle}>
                {parsedSchema.settings?.submitText ?? "Submit"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => nextPage()}
                style={primaryBtnStyle}
              >
                {parsedSchema.settings?.nextText ?? "Next"}
              </button>
            )}
          </div>
        )}

        {/* Submission errors */}
        {errors.some((e) => e.questionId === "__submit__") && (
          <p
            role="alert"
            style={{ color: "#ef4444", fontSize: "14px", marginTop: "12px" }}
          >
            {errors.find((e) => e.questionId === "__submit__")?.message}
          </p>
        )}
      </form>
    );
  },
);

SurveyRenderer.displayName = "SurveyRenderer";

// ─── Button Styles ──────────────────────────────────────────────
const primaryBtnStyle: React.CSSProperties = {
  padding: "10px 24px",
  fontSize: "14px",
  fontWeight: 600,
  color: "#fff",
  backgroundColor: "#3b82f6",
  border: "none",
  borderRadius: "6px",
  cursor: "pointer",
  fontFamily: "inherit",
};

const secondaryBtnStyle: React.CSSProperties = {
  padding: "10px 24px",
  fontSize: "14px",
  fontWeight: 600,
  color: "#374151",
  backgroundColor: "#f3f4f6",
  border: "1px solid #d1d5db",
  borderRadius: "6px",
  cursor: "pointer",
  fontFamily: "inherit",
};

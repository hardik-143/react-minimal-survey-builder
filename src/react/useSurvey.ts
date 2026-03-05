import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import type {
  SurveySchema,
  SurveyOptions,
  SurveyAnswers,
  AnswerValue,
  ValidationError,
  Question,
  Page,
} from "../types";
import { parseSchema, getAllQuestions } from "../core/schema-parser";
import { validateSurvey, validatePage } from "../core/validation-engine";
import {
  getVisibleQuestionIds,
  getVisiblePages,
  getVisibleQuestionsForPage,
} from "../core/condition-evaluator";

export interface UseSurveyReturn {
  /** The parsed survey schema */
  survey: SurveySchema;
  /** Current answer values */
  answers: SurveyAnswers;
  /** Set a single answer */
  setAnswer: (questionId: string, value: AnswerValue) => void;
  /** Set multiple answers at once */
  setAnswers: (answers: Partial<SurveyAnswers>) => void;
  /** Current validation errors */
  errors: ValidationError[];
  /** Get error for a specific question */
  getError: (questionId: string) => string | undefined;
  /** Whether the entire survey is currently valid */
  isValid: boolean;
  /** Validate entire survey */
  validate: () => ValidationError[];
  /** Validate current page only */
  validateCurrentPage: () => ValidationError[];
  /** Get all visible questions (across all pages) */
  getVisibleQuestions: () => Question[];
  /** Get visible questions for a specific page */
  getPageQuestions: (pageIndex: number) => Question[];
  /** Get visible pages */
  visiblePages: Page[];
  /** Current page index */
  currentPageIndex: number;
  /** Total number of pages */
  totalPages: number;
  /** Whether there is a next page */
  hasNextPage: boolean;
  /** Whether there is a previous page */
  hasPrevPage: boolean;
  /** Go to next page (validates current page first if configured) */
  nextPage: () => boolean;
  /** Go to previous page */
  prevPage: () => boolean;
  /** Go to specific page */
  goToPage: (pageIndex: number) => boolean;
  /** Submit the survey */
  submit: () => Promise<{ success: boolean; errors: ValidationError[] }>;
  /** Whether the survey has been submitted */
  isSubmitted: boolean;
  /** Reset the survey */
  reset: () => void;
  /** Progress percentage (0-100) */
  progress: number;
}

/**
 * Main React hook for managing survey state, validation, and navigation.
 *
 * @example
 * ```tsx
 * const { answers, setAnswer, validate, submit } = useSurvey(schema, {
 *   onSubmit: (answers) => console.log(answers),
 * });
 * ```
 */
export function useSurvey(
  schema: SurveySchema,
  options: SurveyOptions = {},
): UseSurveyReturn {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  // Parse schema once (memoized)
  const parsedSchema = useMemo(() => parseSchema(schema), [schema]);

  // Build initial answers
  const initialAnswers = useMemo(() => {
    const defaults: SurveyAnswers = {};
    for (const q of getAllQuestions(parsedSchema)) {
      if (q.defaultValue !== undefined) {
        defaults[q.id] = q.defaultValue;
      }
    }
    return { ...defaults, ...options.initialAnswers };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsedSchema]);

  const [answers, setAnswersState] = useState<SurveyAnswers>(initialAnswers);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Compute visibility
  const visibleQuestionIds = useMemo(
    () => getVisibleQuestionIds(parsedSchema, answers),
    [parsedSchema, answers],
  );

  const visiblePages = useMemo(
    () => getVisiblePages(parsedSchema, answers),
    [parsedSchema, answers],
  );

  // ─── setAnswer ────────────────────────────────────────────
  const setAnswer = useCallback((questionId: string, value: AnswerValue) => {
    setAnswersState((prev) => {
      const next = { ...prev, [questionId]: value };
      optionsRef.current.onChange?.(next, questionId);
      return next;
    });
    // Clear error for this question
    setErrors((prev) => prev.filter((e) => e.questionId !== questionId));
  }, []);

  const setAnswersBulk = useCallback((newAnswers: Partial<SurveyAnswers>) => {
    setAnswersState((prev) => {
      const next = { ...prev, ...newAnswers };
      return next;
    });
  }, []);

  // ─── Validation ───────────────────────────────────────────
  const validate = useCallback((): ValidationError[] => {
    const errs = validateSurvey(parsedSchema, answers, visibleQuestionIds, optionsRef.current.validators);
    setErrors(errs);
    optionsRef.current.onValidate?.(errs);
    return errs;
  }, [parsedSchema, answers, visibleQuestionIds]);

  const validateCurrentPage = useCallback((): ValidationError[] => {
    const errs = validatePage(
      parsedSchema,
      currentPageIndex,
      answers,
      visibleQuestionIds,
      optionsRef.current.validators,
    );
    setErrors(errs);
    return errs;
  }, [parsedSchema, currentPageIndex, answers, visibleQuestionIds]);

  const getError = useCallback(
    (questionId: string): string | undefined => {
      return errors.find((e) => e.questionId === questionId)?.message;
    },
    [errors],
  );

  // ─── Navigation ───────────────────────────────────────────
  const totalPages = parsedSchema.pages.length;
  const hasNextPage = currentPageIndex < totalPages - 1;
  const hasPrevPage = currentPageIndex > 0;

  const nextPage = useCallback((): boolean => {
    if (currentPageIndex >= totalPages - 1) return false;

    if (parsedSchema.settings?.validateOnPageChange) {
      const errs = validatePage(
        parsedSchema,
        currentPageIndex,
        answers,
        visibleQuestionIds,
        optionsRef.current.validators,
      );
      if (errs.length > 0) {
        setErrors(errs);
        return false;
      }
    }

    const next = currentPageIndex + 1;
    setCurrentPageIndex(next);
    setErrors([]);
    optionsRef.current.onPageChange?.(next);
    return true;
  }, [currentPageIndex, totalPages, parsedSchema, answers, visibleQuestionIds]);

  const prevPage = useCallback((): boolean => {
    if (currentPageIndex <= 0) return false;
    if (!parsedSchema.settings?.allowBack) return false;
    const prev = currentPageIndex - 1;
    setCurrentPageIndex(prev);
    setErrors([]);
    optionsRef.current.onPageChange?.(prev);
    return true;
  }, [currentPageIndex, parsedSchema.settings?.allowBack]);

  const goToPage = useCallback(
    (pageIndex: number): boolean => {
      if (pageIndex < 0 || pageIndex >= totalPages) return false;
      setCurrentPageIndex(pageIndex);
      setErrors([]);
      optionsRef.current.onPageChange?.(pageIndex);
      return true;
    },
    [totalPages],
  );

  // ─── Visibility Helpers ───────────────────────────────────
  const getVisibleQuestions = useCallback((): Question[] => {
    return getAllQuestions(parsedSchema).filter((q) =>
      visibleQuestionIds.has(q.id),
    );
  }, [parsedSchema, visibleQuestionIds]);

  const getPageQuestions = useCallback(
    (pageIndex: number): Question[] => {
      const page = parsedSchema.pages[pageIndex];
      if (!page) return [];
      return getVisibleQuestionsForPage(page, answers);
    },
    [parsedSchema, answers],
  );

  // ─── Submit ───────────────────────────────────────────────
  const submit = useCallback(async (): Promise<{
    success: boolean;
    errors: ValidationError[];
  }> => {
    const errs = validateSurvey(parsedSchema, answers, visibleQuestionIds, optionsRef.current.validators);
    if (errs.length > 0) {
      setErrors(errs);
      return { success: false, errors: errs };
    }

    try {
      await optionsRef.current.onSubmit?.(answers);
      setIsSubmitted(true);
      return { success: true, errors: [] };
    } catch (error) {
      const submitErr: ValidationError = {
        questionId: "__submit__",
        message: error instanceof Error ? error.message : "Submission failed",
        rule: "custom",
      };
      setErrors([submitErr]);
      return { success: false, errors: [submitErr] };
    }
  }, [parsedSchema, answers, visibleQuestionIds]);

  // ─── Reset ────────────────────────────────────────────────
  const reset = useCallback(() => {
    setAnswersState(initialAnswers);
    setErrors([]);
    setCurrentPageIndex(0);
    setIsSubmitted(false);
  }, [initialAnswers]);

  // ─── Progress ─────────────────────────────────────────────
  const progress = useMemo(() => {
    const visible = getAllQuestions(parsedSchema).filter((q) =>
      visibleQuestionIds.has(q.id),
    );
    if (visible.length === 0) return 100;
    const answered = visible.filter((q) => {
      const val = answers[q.id];
      return (
        val !== null &&
        val !== undefined &&
        val !== "" &&
        !(Array.isArray(val) && val.length === 0)
      );
    }).length;
    return Math.round((answered / visible.length) * 100);
  }, [parsedSchema, answers, visibleQuestionIds]);

  const isValid = errors.length === 0;

  return {
    survey: parsedSchema,
    answers,
    setAnswer,
    setAnswers: setAnswersBulk,
    errors,
    getError,
    isValid,
    validate,
    validateCurrentPage,
    getVisibleQuestions,
    getPageQuestions,
    visiblePages,
    currentPageIndex,
    totalPages,
    hasNextPage,
    hasPrevPage,
    nextPage,
    prevPage,
    goToPage,
    submit,
    isSubmitted,
    reset,
    progress,
  };
}

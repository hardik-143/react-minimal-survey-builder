import type {
  Question,
  ValidationRule,
  ValidationError,
  AnswerValue,
  SurveyAnswers,
  SurveySchema,
  FileAnswer,
} from "../types";
import { getAllQuestions } from "./schema-parser";

type ValidatorMap = Record<
  string,
  (
    value: AnswerValue,
    question: Question,
    answers: SurveyAnswers,
  ) => string | null
>;

/**
 * Validates a single answer against a question's validation rules.
 */
export function validateQuestion(
  question: Question,
  value: AnswerValue,
  answers: SurveyAnswers,
  validators?: ValidatorMap,
): ValidationError[] {
  const errors: ValidationError[] = [];

  // Check required first
  if (question.required && isEmpty(value)) {
    errors.push({
      questionId: question.id,
      message: `"${question.label}" is required`,
      rule: "required",
    });
    return errors; // Skip other validations if required and empty
  }

  // Boolean checkbox with required:true must be checked (value === true)
  if (
    question.type === "boolean" &&
    question.controlType === "checkbox" &&
    question.required &&
    value !== true
  ) {
    errors.push({
      questionId: question.id,
      message: `"${question.label}" must be confirmed`,
      rule: "required",
    });
    return errors;
  }

  // Skip further validation if value is empty and not required
  if (isEmpty(value)) {
    return errors;
  }

  // Run explicit validation rules
  const rules = question.validation ?? [];
  for (const rule of rules) {
    const error = applyRule(rule, value, question, answers);
    if (error) {
      errors.push(error);
    }
  }

  // ── File-specific built-in constraints ──────────────────────
  if (question.type === "file" && isFileAnswerArray(value)) {
    const files = value as FileAnswer[];

    if (question.maxFiles !== undefined && files.length > question.maxFiles) {
      errors.push({
        questionId: question.id,
        message: `"${question.label}" allows at most ${question.maxFiles} file${question.maxFiles === 1 ? "" : "s"}`,
        rule: "max",
      });
    }

    if (question.maxFileSize !== undefined) {
      const oversized = files.filter((f) => f.size > question.maxFileSize!);
      if (oversized.length > 0) {
        const limit = formatBytes(question.maxFileSize);
        const names = oversized.map((f) => f.name).join(", ");
        errors.push({
          questionId: question.id,
          message: `The following file${oversized.length > 1 ? "s exceed" : " exceeds"} the ${limit} size limit: ${names}`,
          rule: "max",
        });
      }
    }

    if (question.maxTotalSize !== undefined) {
      const total = files.reduce((sum, f) => sum + f.size, 0);
      if (total > question.maxTotalSize) {
        errors.push({
          questionId: question.id,
          message: `Total upload size must not exceed ${formatBytes(question.maxTotalSize)}`,
          rule: "max",
        });
      }
    }
  }

  // Run external validator if provided
  const externalValidator = validators?.[question.id];
  if (externalValidator) {
    const msg = externalValidator(value, question, answers);
    if (msg) {
      errors.push({ questionId: question.id, message: msg, rule: "custom" });
    }
  }

  return errors;
}

/**
 * Validates all questions on a specific page.
 */
export function validatePage(
  schema: SurveySchema,
  pageIndex: number,
  answers: SurveyAnswers,
  visibleQuestionIds: Set<string>,
  validators?: ValidatorMap,
): ValidationError[] {
  const page = schema.pages[pageIndex];
  if (!page) return [];

  return page.questions
    .filter((q) => visibleQuestionIds.has(q.id))
    .flatMap((q) => validateQuestion(q, answers[q.id], answers, validators));
}

/**
 * Validates the entire survey.
 */
export function validateSurvey(
  schema: SurveySchema,
  answers: SurveyAnswers,
  visibleQuestionIds: Set<string>,
  validators?: ValidatorMap,
): ValidationError[] {
  return getAllQuestions(schema)
    .filter((q) => visibleQuestionIds.has(q.id))
    .flatMap((q) => validateQuestion(q, answers[q.id], answers, validators));
}

// ─── Rule Application ───────────────────────────────────────────
function applyRule(
  rule: ValidationRule,
  value: AnswerValue,
  question: Question,
  answers: SurveyAnswers,
): ValidationError | null {
  const strValue = String(value ?? "");

  switch (rule.type) {
    case "required":
      if (isEmpty(value)) {
        return makeError(question.id, rule, `"${question.label}" is required`);
      }
      break;

    case "minLength":
      if (typeof rule.value === "number" && strValue.length < rule.value) {
        return makeError(
          question.id,
          rule,
          `"${question.label}" must be at least ${rule.value} characters`,
        );
      }
      break;

    case "maxLength":
      if (typeof rule.value === "number" && strValue.length > rule.value) {
        return makeError(
          question.id,
          rule,
          `"${question.label}" must be at most ${rule.value} characters`,
        );
      }
      break;

    case "min":
      if (typeof rule.value === "number" && Number(value) < rule.value) {
        return makeError(
          question.id,
          rule,
          `"${question.label}" must be at least ${rule.value}`,
        );
      }
      break;

    case "max":
      if (typeof rule.value === "number" && Number(value) > rule.value) {
        return makeError(
          question.id,
          rule,
          `"${question.label}" must be at most ${rule.value}`,
        );
      }
      break;

    case "pattern": {
      const pattern =
        rule.value instanceof RegExp
          ? rule.value
          : new RegExp(String(rule.value));
      if (!pattern.test(strValue)) {
        return makeError(
          question.id,
          rule,
          `"${question.label}" does not match the required pattern`,
        );
      }
      break;
    }

    case "email": {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(strValue)) {
        return makeError(
          question.id,
          rule,
          `"${question.label}" must be a valid email`,
        );
      }
      break;
    }

    case "url": {
      try {
        const parsed = new URL(strValue);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          return makeError(
            question.id,
            rule,
            `"${question.label}" must be a valid URL (http or https)`,
          );
        }
      } catch {
        return makeError(
          question.id,
          rule,
          `"${question.label}" must be a valid URL`,
        );
      }
      break;
    }

    case "phone": {
      // Accepts: +1234567890, (123) 456-7890, 123-456-7890, +91 98765 43210, etc.
      const phonePattern = /^\+?[\d\s\-().]{7,20}$/;
      if (!phonePattern.test(strValue)) {
        return makeError(
          question.id,
          rule,
          `"${question.label}" must be a valid phone number`,
        );
      }
      break;
    }

    case "time": {
      // Accepts HH:MM or HH:MM:SS in 24h format
      const timePattern = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;
      if (!timePattern.test(strValue)) {
        return makeError(
          question.id,
          rule,
          `"${question.label}" must be a valid time (HH:MM)`,
        );
      }
      break;
    }

    case "custom":
      if (rule.validator) {
        const result = rule.validator(value, question, answers);
        if (result !== true && typeof result === "string") {
          return makeError(question.id, rule, result);
        }
        if (result === false) {
          return makeError(
            question.id,
            rule,
            rule.message ?? `"${question.label}" is invalid`,
          );
        }
      }
      break;
  }

  return null;
}

// ─── Helpers ────────────────────────────────────────────────────
function isEmpty(value: AnswerValue): boolean {
  if (value === null || value === undefined || value === "") return true;
  if (Array.isArray(value) && value.length === 0) return true;
  return false;
}

function isFileAnswerArray(value: AnswerValue): value is FileAnswer[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    typeof (value[0] as FileAnswer).file !== "undefined"
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function makeError(
  questionId: string,
  rule: ValidationRule,
  defaultMessage: string,
): ValidationError {
  return {
    questionId,
    message: rule.message ?? defaultMessage,
    rule: rule.type,
  };
}

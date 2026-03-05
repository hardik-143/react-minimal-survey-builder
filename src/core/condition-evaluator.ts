import type { SurveyAnswers, SurveySchema, Question, Page } from "../types";

/**
 * Evaluates a condition expression against the current answers.
 *
 * Supported syntax:
 *   "{questionId} === 'value'"
 *   "{q1} !== 'no'"
 *   "{q1} === 'yes' && {q2} === 'male'"
 *   "{q1} === 'yes' || {q2} === 'yes'"
 *   "{q1}" (truthy check)
 *
 * Variables are wrapped in curly braces: {questionId}
 */
export function evaluateCondition(
  condition: string | undefined,
  answers: SurveyAnswers,
): boolean {
  if (!condition || condition.trim() === "") return true;

  try {
    // Replace {questionId} with actual values
    const expression = condition.replace(
      /\{([^}]+)\}/g,
      (_match, id: string) => {
        const val = answers[id.trim()];
        if (val === null || val === undefined) return "undefined";
        if (typeof val === "string") return JSON.stringify(val);
        if (Array.isArray(val)) return JSON.stringify(val);
        return String(val);
      },
    );

    // Safe evaluation: only allow comparison operators, booleans, strings, numbers
    return safeEval(expression);
  } catch {
    // If condition evaluation fails, show the question by default
    console.warn(
      `[react-minimal-survey-builder] Failed to evaluate condition: "${condition}"`,
    );
    return true;
  }
}

/**
 * Returns the set of visible question IDs based on conditional logic.
 */
export function getVisibleQuestionIds(
  schema: SurveySchema,
  answers: SurveyAnswers,
): Set<string> {
  const visible = new Set<string>();

  for (const page of schema.pages) {
    // Check page-level visibility
    if (!evaluateCondition(page.visibleIf, answers)) {
      continue;
    }

    for (const question of page.questions) {
      if (evaluateCondition(question.visibleIf, answers)) {
        visible.add(question.id);
      }
    }
  }

  return visible;
}

/**
 * Returns visible pages (pages whose visibleIf condition evaluates to true).
 */
export function getVisiblePages(
  schema: SurveySchema,
  answers: SurveyAnswers,
): Page[] {
  return schema.pages.filter((page) =>
    evaluateCondition(page.visibleIf, answers),
  );
}

/**
 * Returns visible questions for a specific page.
 */
export function getVisibleQuestionsForPage(
  page: Page,
  answers: SurveyAnswers,
): Question[] {
  if (!evaluateCondition(page.visibleIf, answers)) return [];
  return page.questions.filter((q) => evaluateCondition(q.visibleIf, answers));
}

// ─── Safe Expression Evaluator ─────────────────────────────────
// A minimal, safe evaluator that handles basic comparison expressions.
// Does NOT use eval() — parses expressions manually instead.

function safeEval(expr: string): boolean {
  const trimmed = expr.trim();

  // Handle logical operators (lowest precedence)
  // Split on && and || while respecting grouping
  const orParts = splitLogical(trimmed, "||");
  if (orParts.length > 1) {
    return orParts.some((part) => safeEval(part));
  }

  const andParts = splitLogical(trimmed, "&&");
  if (andParts.length > 1) {
    return andParts.every((part) => safeEval(part));
  }

  // Handle negation
  if (trimmed.startsWith("!")) {
    return !safeEval(trimmed.slice(1));
  }

  // Handle parentheses
  if (trimmed.startsWith("(") && trimmed.endsWith(")")) {
    return safeEval(trimmed.slice(1, -1));
  }

  // Handle comparison operators
  for (const op of ["===", "!==", ">=", "<=", ">", "<", "==", "!="] as const) {
    const idx = trimmed.indexOf(op);
    if (idx !== -1) {
      const left = parseValue(trimmed.slice(0, idx).trim());
      const right = parseValue(trimmed.slice(idx + op.length).trim());
      return compare(left, right, op);
    }
  }

  // Handle includes/contains
  if (trimmed.includes(".includes(")) {
    const match = trimmed.match(/^(.+)\.includes\((.+)\)$/);
    if (match) {
      const arr = parseValue(match[1].trim());
      const val = parseValue(match[2].trim());
      if (Array.isArray(arr)) {
        return arr.includes(val as string);
      }
      if (typeof arr === "string") {
        return arr.includes(String(val));
      }
    }
  }

  // Truthy check
  const val = parseValue(trimmed);
  return isTruthy(val);
}

function splitLogical(expr: string, operator: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";

  for (let i = 0; i < expr.length; i++) {
    if (expr[i] === "(") depth++;
    if (expr[i] === ")") depth--;

    if (depth === 0 && expr.startsWith(operator, i)) {
      parts.push(current);
      current = "";
      i += operator.length - 1;
    } else {
      current += expr[i];
    }
  }

  parts.push(current);
  return parts.map((p) => p.trim()).filter(Boolean);
}

type ParsedValue = string | number | boolean | null | undefined | string[];

function parseValue(raw: string): ParsedValue {
  const trimmed = raw.trim();

  if (trimmed === "undefined") return undefined;
  if (trimmed === "null") return null;
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;

  // String literal
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    return trimmed.slice(1, -1);
  }

  // Array literal
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }

  // Number
  const num = Number(trimmed);
  if (!isNaN(num) && trimmed !== "") return num;

  return trimmed;
}

function compare(left: ParsedValue, right: ParsedValue, op: string): boolean {
  switch (op) {
    case "===":
    case "==":
      return left === right;
    case "!==":
    case "!=":
      return left !== right;
    case ">":
      return Number(left) > Number(right);
    case "<":
      return Number(left) < Number(right);
    case ">=":
      return Number(left) >= Number(right);
    case "<=":
      return Number(left) <= Number(right);
    default:
      return false;
  }
}

function isTruthy(val: ParsedValue): boolean {
  if (
    val === null ||
    val === undefined ||
    val === "" ||
    val === false ||
    val === 0
  ) {
    return false;
  }
  if (Array.isArray(val) && val.length === 0) return false;
  return true;
}

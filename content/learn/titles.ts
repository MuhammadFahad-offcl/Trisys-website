import { toolById, type Draft } from "./tools";

const DEFAULT_GRADE = "your class";

export function gradeOf(prompt: string): string {
  const match = /\b(?:grade|year|class)\s+\d{1,2}\b/i.exec(prompt)?.[0];
  return match ? match.charAt(0).toUpperCase() + match.slice(1).toLowerCase() : DEFAULT_GRADE;
}

/** "Create a quiz on", "Letter to families about", "Quiz me on": what comes before the topic. */
const REQUEST =
  /^(?:please\s+)?(?:(?:create|make|write|build|draft|give|quiz)\s+)?(?:me\s+)?(?:an?\s+|the\s+)?(?:(?:(?:lesson|practice|reading|slide|report)\s+(?:card\s+)?)?(?:plan|quiz|rubric|test|worksheet|sheet|passage|slides?|deck|presentation|report|summary|newsletter|letter|email|feedback|comment)\s+)?(?:to\s+families\s+)?(?:on|about|of)\s+/i;

/** "Create a quiz on fractions for Grade 4" becomes "fractions". */
export function topicOf(prompt: string): string {
  const topic = prompt
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\s*\b(?:for|in)\s+(?:my\s+)?(?:grade|year|class)\s+\d{1,2}\b/i, "")
    .replace(/^(?:please\s+)?(?:can you\s+)?(?:help me\s+)?(?:understand|explain)\s+/i, "")
    .replace(REQUEST, "")
    .replace(/[?.!]+$/, "");
  const result = topic || prompt.trim();
  return result.length > 70 ? `${result.slice(0, 69).trimEnd()}…` : result;
}

export function titleOf({ toolId, prompt }: Pick<Draft, "toolId" | "prompt">): string {
  return `${toolById(toolId).output}: ${topicOf(prompt)}`;
}

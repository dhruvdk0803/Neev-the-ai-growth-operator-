// Tolerant JSON extraction for model output: strips markdown fences,
// locates the first balanced JSON value, and repairs common defects.

export function extractJson(raw: string): unknown {
  let text = raw.trim();

  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();

  const start = findFirst(text, ["{", "["]);
  if (start === -1) throw new Error("No JSON value found in model output");
  const candidate = sliceBalanced(text, start);

  try {
    return JSON.parse(candidate);
  } catch {
    // common repair: trailing commas before } or ]
    const repaired = candidate.replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(repaired);
  }
}

function findFirst(text: string, chars: string[]): number {
  const indexes = chars.map((c) => text.indexOf(c)).filter((i) => i !== -1);
  return indexes.length ? Math.min(...indexes) : -1;
}

function sliceBalanced(text: string, start: number): string {
  const open = text[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  // unbalanced — return rest and let JSON.parse surface the error
  return text.slice(start);
}

#!/usr/bin/env bun
/**
 * Seed YAML Validator for Ouroboros
 * Parses and validates seed specifications
 *
 * Usage:
 *   bun scripts/validate.ts <yaml_content_or_file_path>
 *
 * If input is a file path ending in .yaml/.yml and exists, reads the file.
 * Otherwise, treats input as inline YAML content.
 *
 * Output: JSON with parsed seed or validation errors
 *   Success: {"valid": true, "seed": {...}}
 *   Failure: {"valid": false, "errors": [...]}  (exit code 1)
 */

import { existsSync, readFileSync } from "fs";

// ---------------------------------------------------------------------------
// Minimal YAML parser
// ---------------------------------------------------------------------------
// Handles the subset of YAML used by Ouroboros seeds:
//   - Key-value pairs:   goal: Build a CLI
//   - Quoted strings:    goal: "Build a CLI"
//   - Block scalars:     goal: >  /  goal: |
//   - Lists:             - item
//   - Nested objects:    key:\n  subkey: value
//   - Inline objects in lists:  - name: foo, type: string
//   - Comments:          # ignored
// ---------------------------------------------------------------------------

type YAMLValue = string | number | boolean | YAMLValue[] | { [key: string]: YAMLValue };

function stripQuotes(s: string): string {
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1);
  }
  return s;
}

function coerce(raw: string): YAMLValue {
  const s = stripQuotes(raw);
  if (s === "true") return true;
  if (s === "false") return false;
  if (s === "null" || s === "~") return "";
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return s;
}

function indentLevel(line: string): number {
  const m = line.match(/^(\s*)/);
  return m ? m[1].length : 0;
}

function parseSimpleYAML(text: string): Record<string, YAMLValue> {
  const lines = text.split("\n");
  const root: Record<string, YAMLValue> = {};

  // Stack tracks nested context: each entry is { obj, indent, key }
  // where obj is the parent object, indent is the indentation level of
  // keys belonging to that object, and key is the key in the parent.
  type Frame = { obj: Record<string, YAMLValue>; indent: number };
  const stack: Frame[] = [{ obj: root, indent: 0 }];

  let i = 0;

  function currentFrame(): Frame {
    return stack[stack.length - 1];
  }

  /** Pop frames until we find one whose indent is <= the given level. */
  function popToIndent(indent: number): void {
    while (stack.length > 1 && currentFrame().indent > indent) {
      stack.pop();
    }
  }

  /** Collect a block scalar (| or >) starting from the next line. */
  function collectBlockScalar(startIdx: number, baseIndent: number, fold: boolean): { value: string; nextIdx: number } {
    const parts: string[] = [];
    let j = startIdx;
    let blockIndent = -1;
    while (j < lines.length) {
      const raw = lines[j];
      // Blank lines are preserved in block scalars
      if (raw.trim() === "") {
        parts.push("");
        j++;
        continue;
      }
      const lvl = indentLevel(raw);
      if (lvl <= baseIndent) break; // dedented past block — done
      if (blockIndent < 0) blockIndent = lvl; // first content line sets indent
      parts.push(raw.slice(blockIndent));
      j++;
    }
    // Trim trailing blank lines
    while (parts.length > 0 && parts[parts.length - 1] === "") parts.pop();
    const value = fold ? parts.join(" ").replace(/ {2,}/g, " ").trim() : parts.join("\n");
    return { value, nextIdx: j };
  }

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Skip blank lines and comments
    if (!trimmed || trimmed.startsWith("#")) {
      i++;
      continue;
    }

    const indent = indentLevel(rawLine);

    // --- List item ---
    const listMatch = rawLine.match(/^(\s*)-\s+(.*)/);
    if (listMatch) {
      const listIndent = listMatch[1].length;
      const value = listMatch[2].trim();

      // Find the array to append to — it's the value of the last key
      // at a shallower indent.
      popToIndent(listIndent);
      const frame = currentFrame();

      // Find the last key that was set to an array in the current frame
      let targetArr: YAMLValue[] | null = null;
      const keys = Object.keys(frame.obj);
      for (let k = keys.length - 1; k >= 0; k--) {
        if (Array.isArray(frame.obj[keys[k]])) {
          targetArr = frame.obj[keys[k]] as YAMLValue[];
          break;
        }
      }

      if (targetArr) {
        // Check for block scalar indicator on a list item
        if (value === "|" || value === ">") {
          const { value: blockVal, nextIdx } = collectBlockScalar(i + 1, listIndent + 1, value === ">");
          targetArr.push(blockVal);
          i = nextIdx;
          continue;
        }

        // Check if the value looks like an inline object: key: val, key: val
        // But only if there are comma-separated key:value pairs
        if (value.includes(":") && value.includes(",")) {
          const obj: Record<string, YAMLValue> = {};
          let isObj = true;
          for (const part of value.split(",")) {
            const kvMatch = part.trim().match(/^([^:]+):\s*(.*)/);
            if (kvMatch) {
              obj[kvMatch[1].trim()] = coerce(kvMatch[2].trim());
            } else {
              isObj = false;
              break;
            }
          }
          if (isObj && Object.keys(obj).length > 0) {
            targetArr.push(obj);
            i++;
            continue;
          }
        }

        // Check if next lines are indented key-value pairs (nested object in list)
        if (value.includes(":")) {
          const kvMatch = value.match(/^([^:]+):\s*(.*)/);
          if (kvMatch) {
            // Peek ahead — if next non-blank line at deeper indent has a key:
            // this is a nested object
            const obj: Record<string, YAMLValue> = {};
            obj[kvMatch[1].trim()] = coerce(kvMatch[2].trim());

            // Collect remaining keys at indented level
            let j = i + 1;
            const nestedIndent = indentLevel(rawLine) + 2; // expected indent for object keys
            while (j < lines.length) {
              const nl = lines[j];
              const nt = nl.trim();
              if (!nt || nt.startsWith("#")) { j++; continue; }
              const nlIndent = indentLevel(nl);
              if (nlIndent < nestedIndent) break;
              if (nlIndent === nestedIndent || nlIndent > nestedIndent) {
                const nkvMatch = nt.match(/^([^:]+):\s*(.*)/);
                if (nkvMatch && nlIndent >= nestedIndent) {
                  obj[nkvMatch[1].trim()] = coerce(nkvMatch[2].trim());
                  j++;
                  continue;
                }
              }
              break;
            }
            targetArr.push(Object.keys(obj).length === 1 && kvMatch[2].trim() === "" ? obj : obj);
            if (Object.keys(obj).length > 1 || kvMatch[2].trim() === "") {
              i = j;
              continue;
            }
          }
        }

        // Plain string list item
        targetArr.push(coerce(value));
      }
      i++;
      continue;
    }

    // --- Key: value ---
    const kvMatch = trimmed.match(/^([a-zA-Z_][\w_]*)\s*:\s*(.*)/);
    if (kvMatch) {
      const key = kvMatch[1];
      const val = kvMatch[2].trim();

      popToIndent(indent);
      const frame = currentFrame();

      if (!val) {
        // Empty value — could be start of a nested object or list
        // Peek at next non-blank/non-comment line
        let j = i + 1;
        while (j < lines.length && (!lines[j].trim() || lines[j].trim().startsWith("#"))) j++;
        if (j < lines.length && lines[j].trim().startsWith("-")) {
          // It's a list
          frame.obj[key] = [];
        } else {
          // It's a nested object
          const nested: Record<string, YAMLValue> = {};
          frame.obj[key] = nested;
          stack.push({ obj: nested, indent: indent + 2 });
        }
      } else if (val === "|" || val === ">") {
        // Block scalar
        const { value: blockVal, nextIdx } = collectBlockScalar(i + 1, indent, val === ">");
        frame.obj[key] = blockVal;
        i = nextIdx;
        continue;
      } else {
        frame.obj[key] = coerce(val);
      }
      i++;
      continue;
    }

    // Skip lines we can't parse
    i++;
  }

  return root;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

function validate(content: string): void {
  const seed = parseSimpleYAML(content);
  const errors: string[] = [];

  if (!seed.goal) {
    errors.push("Missing required field: goal");
  }

  if (!seed.acceptance_criteria) {
    errors.push("Missing required field: acceptance_criteria");
  } else if (!Array.isArray(seed.acceptance_criteria)) {
    errors.push("acceptance_criteria must be a list");
  } else if ((seed.acceptance_criteria as YAMLValue[]).length === 0) {
    errors.push("acceptance_criteria must not be empty");
  }

  if (errors.length > 0) {
    console.log(JSON.stringify({ valid: false, errors }));
    process.exit(1);
  }

  console.log(JSON.stringify({ valid: true, seed }));
}

// ---------------------------------------------------------------------------
// CLI entry
// ---------------------------------------------------------------------------

const input = process.argv[2];
if (!input) {
  console.error("Usage: bun scripts/validate.ts <yaml_content_or_file_path>");
  process.exit(1);
}

// If input looks like a file path and exists, read it
if ((input.endsWith(".yaml") || input.endsWith(".yml")) && existsSync(input)) {
  validate(readFileSync(input, "utf-8"));
} else {
  validate(input);
}

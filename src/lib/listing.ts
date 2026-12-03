/**
 * listing.ts - the shown listing as a file, and as an edit.
 *
 * The panel is display-only, so the only way an edit leaves the page is a copy
 * that has to be pasteable straight into the demo file. That means the payload
 * has to be that file's own array literal, quote style included: a copied
 * listing that differs from the file by a quote mark is a diff he has to read.
 */
import { stripMarker } from "./plan";

/**
 * One line as a TypeScript string literal.
 *
 * Prettier's rule: double quotes, unless the text holds more double quotes than
 * single ones, in which case single quotes need fewer escapes. Copying a listing
 * therefore reproduces the file byte for byte instead of nearly.
 */
export function quote(text: string): string {
  const doubles = (text.match(/"/g) ?? []).length;
  const singles = (text.match(/'/g) ?? []).length;
  const escaped = text.replace(/\\/g, "\\\\");
  if (doubles > singles) return "'" + escaped.replace(/'/g, "\\'") + "'";
  return '"' + escaped.replace(/"/g, '\\"') + '"';
}

/** The whole listing in the shape the demo file declares it. */
export function toFilePayload(code: string[], declaration = "const CSHARP = ["): string {
  const lines = [declaration, ...code.map((line) => "  " + quote(line) + ","), "];"];
  return lines.join("\n") + "\n";
}

/** One flag per line: true where the edited line differs from the committed one. */
export function diffMask(committed: string[], draft: string[]): boolean[] {
  return committed.map((line, index) => line !== draft[index]);
}

/**
 * Lines that used to say which executed line they mirror and no longer do.
 * A copied listing that lost a marker pastes back without that line's highlight.
 */
export function lostMarkers(committed: string[], draft: string[]): number[] {
  const lost: number[] = [];
  committed.forEach((line, index) => {
    const had = stripMarker(line).jsLine;
    const has = stripMarker(draft[index] ?? "").jsLine;
    if (had !== null && has === null) lost.push(index);
  });
  return lost;
}

/**
 * Allocation Table: Maps class/section to notebook requirements per student.
 * Format: { [className]: { [notebookId]: quantityPerStudent } }
 * Notebook ID format: type_pages_size (e.g. "Ruled_192_L")
 */

export const NOTEBOOK_ALLOCATION: Record<string, Record<string, number>> = {
  "LKG": { "Unruled_80_K": 4, "SquareLine_80_K": 2 },
  "UKG": { "Unruled_80_K": 4, "SquareLine_80_K": 2 },
  "I": { "Ruled_192_L": 4, "FourLine_192_L": 2, "SquareLine_192_L": 2 },
  "II": { "Ruled_192_L": 4, "FourLine_192_L": 2, "SquareLine_192_L": 2 },
  "III": { "Ruled_192_L": 6, "FourLine_192_L": 2 },
  "IV": { "Ruled_192_L": 6, "FourLine_192_L": 2 },
  "V": { "Ruled_192_L": 8 },
  "VI": { "Ruled_192_L": 10 },
  "VII": { "Ruled_192_L": 10 },
  "VIII": { "Ruled_192_L": 12 },
  "IX": { "Ruled_192_L": 12 },
  "X": { "Ruled_192_L": 15 },
  "XI": { "Ruled_192_L": 15 },
  "XII": { "Ruled_192_L": 15 },
};

export const CLASSES = ["LKG", "UKG", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const SECTIONS = ["A", "B", "C", "D", "E"]; // Including E as requested "A, B, E, D" implies at least A-E

export const APP_NAME = "SMMHSS Note tracker";

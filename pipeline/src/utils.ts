/**
 * Utility functions for the SOTU Explorer pipeline.
 */

/**
 * Convert a name to a URL-friendly slug.
 * slugify("George Washington") -> "george-washington"
 */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Generate a speech ID from year, slug, and optional index.
 * speechId(1790, "george-washington") -> "1790-george-washington"
 * speechId(1790, "george-washington", 2) -> "1790-george-washington-02"
 */
export function speechId(
  year: number,
  slug: string,
  index?: number,
): string {
  const base = `${year}-${slug}`;
  if (index != null) {
    return `${base}-${String(index).padStart(2, "0")}`;
  }
  return base;
}

/**
 * Calculate the Congress number for a given year.
 * The 1st Congress began in 1789. Each Congress lasts 2 years.
 * congressNumber(1790) -> 2, congressNumber(2024) -> 118
 */
export function congressNumber(year: number): number {
  // The 1st Congress: 1789-1791
  // Congress number = floor((year - 1789) / 2) + 1
  return Math.floor((year - 1789) / 2) + 1;
}

/**
 * Wait for a specified number of milliseconds.
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const MONTHS: Record<string, number> = {
  january: 1,
  february: 2,
  march: 3,
  april: 4,
  may: 5,
  june: 6,
  july: 7,
  august: 8,
  september: 9,
  october: 10,
  november: 11,
  december: 12,
};

/**
 * Parse a date string like "January 8, 1790" into an ISO date and year.
 * parseDate("January 8, 1790") -> { iso: "1790-01-08", year: 1790 }
 */
export function parseDate(dateStr: string): { iso: string; year: number } {
  const trimmed = dateStr.trim();
  const match = trimmed.match(
    /^(\w+)\s+(\d{1,2}),?\s+(\d{4})$/,
  );
  if (!match) {
    throw new Error(`Cannot parse date: "${dateStr}"`);
  }
  const [, monthName, day, yearStr] = match;
  const monthNum = MONTHS[monthName.toLowerCase()];
  if (!monthNum) {
    throw new Error(`Unknown month: "${monthName}" in date "${dateStr}"`);
  }
  const year = parseInt(yearStr, 10);
  const dayNum = parseInt(day, 10);
  const iso = `${year}-${String(monthNum).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
  return { iso, year };
}

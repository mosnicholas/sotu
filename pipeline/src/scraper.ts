/**
 * Scraper module for the SOTU Explorer pipeline.
 *
 * Scrapes State of the Union address listings and individual speech texts
 * from the American Presidency Project at presidency.ucsb.edu.
 */

import * as cheerio from "cheerio";
import { delay } from "./utils.js";

const BASE_URL = "https://www.presidency.ucsb.edu";
const USER_AGENT = "sotu-explorer-pipeline/0.1.0";
const MAX_PAGES = 50;

const SPOKEN_LISTING_URL =
  "https://www.presidency.ucsb.edu/documents/app-categories/spoken-addresses-and-remarks/presidential/state-the-union-addresses?items_per_page=60";
const WRITTEN_LISTING_URL =
  "https://www.presidency.ucsb.edu/documents/app-categories/citations/presidential/state-the-union-written-messages?items_per_page=60";

export interface DiscoveredSpeech {
  url: string;
  title: string;
  dateStr: string;
  president: string;
  deliveryFormat: "spoken" | "written";
}

/**
 * Parse a single listing page and extract all speech entries from it.
 * Returns the discovered speeches and the URL of the next page (if any).
 */
function parseListingPage(
  html: string,
  deliveryFormat: "spoken" | "written",
): { speeches: DiscoveredSpeech[]; nextPageUrl: string | null } {
  const $ = cheerio.load(html);
  const speeches: DiscoveredSpeech[] = [];

  // Each result is in a `.views-row` container
  $(".views-row").each((_i, row) => {
    const $row = $(row);

    // Date: inside an h4 > span.date-display-single
    const dateStr =
      $row.find("span.date-display-single").text().trim() || "";

    // Title: inside .field-title a[href^="/documents/"]
    const titleLink = $row.find('.field-title a[href^="/documents/"]').first();
    const title = titleLink.text().trim();
    const href = titleLink.attr("href") || "";

    // President: link with href containing /people/president/
    const presidentLink = $row
      .find('a[href*="/people/president/"]')
      .first();
    const president = presidentLink.text().trim();

    if (href && title) {
      speeches.push({
        url: `${BASE_URL}${href}`,
        title,
        dateStr,
        president,
        deliveryFormat,
      });
    }
  });

  // Pagination: find the "next" link
  let nextPageUrl: string | null = null;
  const nextLink = $("li.next a").first();
  if (nextLink.length > 0) {
    const nextHref = nextLink.attr("href");
    if (nextHref) {
      nextPageUrl = `${BASE_URL}${nextHref}`;
    }
  }

  return { speeches, nextPageUrl };
}

/**
 * Fetch all pages of a listing and return discovered speeches.
 */
async function fetchListing(
  startUrl: string,
  deliveryFormat: "spoken" | "written",
  delayMs: number,
): Promise<DiscoveredSpeech[]> {
  const allSpeeches: DiscoveredSpeech[] = [];
  let pageNum = 1;
  let url: string | null = startUrl;

  while (url && pageNum <= MAX_PAGES) {
    console.log(
      `Fetching ${deliveryFormat} listing page ${pageNum}...`,
    );
    const resp = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
    });
    if (!resp.ok) {
      throw new Error(
        `Failed to fetch ${url}: ${resp.status} ${resp.statusText}`,
      );
    }
    const html = await resp.text();
    const { speeches, nextPageUrl } = parseListingPage(html, deliveryFormat);

    console.log(
      `  Found ${speeches.length} speeches on page ${pageNum}`,
    );
    allSpeeches.push(...speeches);

    url = nextPageUrl;
    pageNum++;

    if (url) {
      await delay(delayMs);
    }
  }

  return allSpeeches;
}

/**
 * Discover all State of the Union speeches from both spoken and written
 * listing pages on the American Presidency Project.
 *
 * @param delayMs - Delay between HTTP requests in milliseconds (default: 100)
 */
export async function discoverSpeeches(
  delayMs: number = 100,
): Promise<DiscoveredSpeech[]> {
  const spoken = await fetchListing(SPOKEN_LISTING_URL, "spoken", delayMs);
  await delay(delayMs);
  const written = await fetchListing(WRITTEN_LISTING_URL, "written", delayMs);

  const all = [...spoken, ...written];
  console.log(`Discovered ${all.length} speeches total`);
  console.log(
    `  Spoken: ${spoken.length}, Written: ${written.length}`,
  );
  return all;
}

/**
 * Fetch the text of an individual speech from its page URL.
 *
 * Tries the `.field-docs-content` selector first (standard Drupal field),
 * then falls back to finding the largest block of prose on the page.
 *
 * @param url - Full URL to the speech page
 * @returns Clean plain text of the speech
 */
export async function fetchSpeechText(url: string): Promise<string> {
  const resp = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
  });
  if (!resp.ok) {
    throw new Error(
      `Failed to fetch ${url}: ${resp.status} ${resp.statusText}`,
    );
  }
  const html = await resp.text();
  const $ = cheerio.load(html);

  // Primary selector: the Drupal field that holds speech content
  let contentEl = $(".field-docs-content");

  // Fallback selectors
  if (contentEl.length === 0) {
    contentEl = $("div.field--name-field-docs-content");
  }
  if (contentEl.length === 0) {
    contentEl = $(".pane-node-field-docs-content .pane-content");
  }

  // Last resort: find the largest text block in the main content area
  if (contentEl.length === 0) {
    let maxLen = 0;
    let bestEl: ReturnType<typeof $> | null = null;
    $("article, .node, main, #content")
      .find("div")
      .each((_i, el) => {
        const text = $(el).text().trim();
        if (text.length > maxLen) {
          maxLen = text.length;
          bestEl = $(el);
        }
      });
    if (bestEl) {
      contentEl = bestEl;
    }
  }

  if (contentEl.length === 0) {
    throw new Error(`Could not find speech content on page: ${url}`);
  }

  // Extract text, normalize whitespace
  let text = contentEl.text();

  // Collapse runs of whitespace within lines
  text = text.replace(/[ \t]+/g, " ");

  // Normalize line breaks: collapse 3+ newlines to double newline
  text = text.replace(/\n{3,}/g, "\n\n");

  // Trim each line
  text = text
    .split("\n")
    .map((line) => line.trim())
    .join("\n");

  // Final trim
  text = text.trim();

  return text;
}

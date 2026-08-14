import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { resume } from "./data.mjs";

const projectDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const indexPath = path.join(projectDir, "index.html");

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderEntry(entry) {
  return [
    '        <div class="entry">',
    '          <div class="entry-header">',
    `            <span class="subtitle">${escapeHtml(entry.title)}</span>`,
    `            <span class="dates">${escapeHtml(entry.dates)}</span>`,
    "          </div>",
    `          <div class="desc">${escapeHtml(entry.description)}</div>`,
    "        </div>",
  ].join("\n");
}

export function renderWebsiteSummary(summary) {
  return `    <p class="summary">${escapeHtml(summary)}</p>`;
}

export function renderWebsiteExperience(experience) {
  return experience
    .filter((company) => company.website)
    .map((company) => {
      const name = company.website.company ?? company.company;
      const entries = company.roles.flatMap(
        (role) => role.websiteEntries ?? [],
      );

      return [
        '      <div class="group">',
        `        <div class="title">${escapeHtml(name)} <span class="location">${escapeHtml(company.website.location)}</span></div>`,
        entries.map(renderEntry).join("\n"),
        "      </div>",
      ].join("\n");
    })
    .join("\n\n");
}

export function renderWebsiteEducation(education) {
  return education
    .map((entry) =>
      [
        '      <div class="entry">',
        '        <div class="entry-header">',
        `          <span class="title">${escapeHtml(entry.school)} <span class="location">${escapeHtml(entry.location)}</span></span>`,
        `          <span class="dates">${escapeHtml(entry.dates.replace(" - ", "–"))}</span>`,
        "        </div>",
        `        <div class="desc">${escapeHtml(entry.detail)}</div>`,
        "      </div>",
      ].join("\n"),
    )
    .join("\n\n");
}

export function replaceGeneratedRegion(source, region, markup) {
  const startMarker = `<!-- website-${region}:start -->`;
  const endMarker = `<!-- website-${region}:end -->`;
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker);

  if (start === -1 || end === -1 || end < start) {
    throw new Error(`Website ${region} markers are missing or out of order`);
  }

  const contentStart = source.indexOf("\n", start) + 1;
  const contentEnd = source.lastIndexOf("\n", end);

  if (contentStart === 0 || contentEnd < contentStart) {
    throw new Error(`Website ${region} markers must be on separate lines`);
  }

  return `${source.slice(0, contentStart)}${markup}${source.slice(contentEnd)}`;
}

export function replaceWebsiteExperience(source, markup) {
  return replaceGeneratedRegion(source, "experience", markup);
}

export function generateWebsite() {
  const source = fs.readFileSync(indexPath, "utf8");
  let updated = replaceGeneratedRegion(
    source,
    "summary",
    renderWebsiteSummary(resume.websiteSummary),
  );
  updated = replaceWebsiteExperience(
    updated,
    renderWebsiteExperience(resume.experience),
  );
  updated = replaceGeneratedRegion(
    updated,
    "education",
    renderWebsiteEducation(resume.education),
  );

  if (updated !== source) {
    fs.writeFileSync(indexPath, updated);
    console.log(`Generated ${indexPath}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  generateWebsite();
}

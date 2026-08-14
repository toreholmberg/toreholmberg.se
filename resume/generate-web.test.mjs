import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { resume } from "./data.mjs";
import {
  renderWebsiteEducation,
  renderWebsiteExperience,
  renderWebsiteSummary,
  replaceGeneratedRegion,
  replaceWebsiteExperience,
} from "./generate-web.mjs";

const projectDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const indexPath = path.join(projectDir, "index.html");
const publicResumePath = path.join(
  projectDir,
  "resume",
  "tore-holmberg-resume.pdf",
);

test("website intro matches the PDF resume", () => {
  const markup = renderWebsiteSummary(resume.summary);

  assert.equal(
    markup,
    '    <p class="summary">Engineering leader and frontend-leaning full-stack engineer with experience across product, platform, growth, and creative technology. Combines staff-level technical depth, engineering management experience, and strong design and UX judgment to help cross-functional teams turn ideas into polished, shippable products.</p>',
  );
});

test("website education renders directly from the shared resume data", () => {
  const markup = renderWebsiteEducation(resume.education);

  assert.deepEqual(
    [...markup.matchAll(/<span class="title">([^<]+)/g)].map((match) =>
      match[1].trim(),
    ),
    ["Hyper Island", "Umeå University"],
  );
  assert.deepEqual(
    [...markup.matchAll(/<span class="dates">([^<]+)<\/span>/g)].map(
      (match) => match[1],
    ),
    ["2007–2009", "2005–2007"],
  );
  assert.deepEqual(
    [...markup.matchAll(/<div class="desc">([^<]+)<\/div>/g)].map(
      (match) => match[1],
    ),
    [
      "AVET diploma in digital media",
      "Coursework in media and communication engineering",
    ],
  );
});

test("website experience renders the current concise role set from shared data", () => {
  const markup = renderWebsiteExperience(resume.experience);

  assert.deepEqual(
    [...markup.matchAll(/<div class="title">([^<]+)/g)].map((match) =>
      match[1].trim(),
    ),
    [
      "Early-stage music-tech venture",
      "Block",
      "Your Majesty",
      "Incredible Department",
      "AKQA",
    ],
  );
  assert.deepEqual(
    [...markup.matchAll(/<span class="subtitle">([^<]+)<\/span>/g)].map(
      (match) => match[1],
    ),
    [
      "Co-founder",
      "Staff Software Engineer",
      "Engineering Manager",
      "Design Technology Lead",
      "Tech Director",
      "Tech Lead",
      "Senior Developer",
      "Technical Lead",
      "Creative Developer",
    ],
  );
  assert.equal((markup.match(/class="desc"/g) ?? []).length, 9);
  assert.doesNotMatch(markup, /Technologies|Technical scope/);
  assert.doesNotMatch(markup, /Largest Contentful Paint|publishing-system/);
});

test("website role descriptions stay concise and aligned with the detailed resume", () => {
  const websiteEntries = resume.experience.flatMap((company) =>
    company.roles.flatMap((role) => role.websiteEntries ?? []),
  );

  assert.equal(websiteEntries.length, 9);
  assert.deepEqual(
    Object.fromEntries(
      websiteEntries.map((entry) => [entry.title, entry.description]),
    ),
    {
      "Co-founder":
        "Bootstrapping a platform for independent artists while owning product, design, engineering, and infrastructure from concept to alpha.",
      "Staff Software Engineer":
        "Led onboarding and activation engineering in Square's Growth org, improving conversion.",
      "Engineering Manager":
        "Set the strategy for Square's public web platform in the Growth org and led its modernization, publishing improvements, and team growth.",
      "Design Technology Lead":
        "Founded Square's Design Technology discipline, scaled the team, and established its recruiting process and career path.",
      "Tech Director":
        "Directed client projects from scoping through launch while recruiting and mentoring engineers and leading hands-on full-stack, DevOps, and systems work.",
      "Tech Lead":
        "Led technical planning and full-stack delivery across client projects while hiring and mentoring developers.",
      "Senior Developer": "Led full-stack development across client projects.",
      "Technical Lead":
        "Architected and built an eCommerce platform for selling trees to support rainforest preservation.",
      "Creative Developer":
        "Built campaign sites for Nike, Xbox, and Gap, plus reusable ActionScript 3 components and frameworks.",
    },
  );
  assert.ok(
    websiteEntries.every(
      (entry) => entry.description.length > 0 && entry.description.length <= 180,
    ),
  );
  assert.ok(
    websiteEntries.every((entry) =>
      resume.experience.every((company) =>
        company.roles.every((role) =>
          role.bullets?.every((bullet) => bullet !== entry.description) ?? true,
        ),
      ),
    ),
  );
});

test("website experience replacement only updates the generated region", () => {
  const source = [
    "before",
    "<!-- website-experience:start -->",
    "old experience",
    "<!-- website-experience:end -->",
    "after",
  ].join("\n");

  assert.equal(
    replaceWebsiteExperience(source, "new experience"),
    [
      "before",
      "<!-- website-experience:start -->",
      "new experience",
      "<!-- website-experience:end -->",
      "after",
    ].join("\n"),
  );
});

test("generated regions reject missing or out-of-order markers", () => {
  assert.throws(
    () => replaceGeneratedRegion("no markers", "summary", "summary"),
    /Website summary markers are missing or out of order/,
  );
});

test("checked-in website content matches the shared resume data", () => {
  const source = fs.readFileSync(indexPath, "utf8");
  let expected = replaceGeneratedRegion(
    source,
    "summary",
    renderWebsiteSummary(resume.summary),
  );
  expected = replaceWebsiteExperience(
    expected,
    renderWebsiteExperience(resume.experience),
  );
  expected = replaceGeneratedRegion(
    expected,
    "education",
    renderWebsiteEducation(resume.education),
  );

  assert.equal(source, expected);
});

test("website header links to the canonical public resume", () => {
  const source = fs.readFileSync(indexPath, "utf8");

  assert.match(
    source,
    /<a href="\/tore-holmberg-resume\.pdf" target="_blank" rel="noopener">resume<\/a>/,
  );
  assert.ok(fs.statSync(publicResumePath).size > 0);
});

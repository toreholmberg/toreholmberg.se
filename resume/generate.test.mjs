import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import PDFDocument from "pdfkit";

import { resume } from "./data.mjs";
import {
  getContact,
  getOutputPath,
  getPdfExperience,
  parsePrivateContact,
  wrapText,
} from "./generate.mjs";

const resumeDir = path.dirname(fileURLToPath(import.meta.url));
const fontFile = "/System/Library/Fonts/Avenir Next.ttc";

function createDocument() {
  const doc = new PDFDocument({ autoFirstPage: false });
  doc.addPage();
  doc.registerFont("regular", fontFile, "AvenirNext-Regular");
  return doc;
}

test("wrapText preserves every word while respecting the requested width", () => {
  const doc = createDocument();
  const text = "A concise line that should wrap without dropping or reordering words";
  const lines = wrapText(doc, text, "regular", 8.7, 150);

  assert.equal(lines.join(" "), text);
  assert.ok(lines.length > 1);
  assert.ok(
    lines.every(
      (line) => doc.font("regular").fontSize(8.7).widthOfString(line) <= 150,
    ),
  );
  doc.end();
});

test("shared resume data includes every section used by the PDF", () => {
  assert.equal(resume.experience[0].company, "Early-stage music-tech venture");
  assert.equal(resume.experience[1].roles.length, 3);
  assert.equal(resume.skills.length, 4);
  assert.equal(resume.education.length, 2);
});

test("PDF experience excludes website-only companies", () => {
  assert.deepEqual(
    getPdfExperience().map((company) => company.company),
    [
      "Early-stage music-tech venture",
      "Square / Block",
      "Your Majesty",
      "AKQA",
    ],
  );
});

test("public contact uses the website email and omits the phone", () => {
  const contact = getContact("public");

  assert.equal(contact.email, "tore@toreholmberg.se");
  assert.equal(contact.phone, undefined);
  assert.equal(contact.phoneHref, undefined);
});

test("private contact requires all values", () => {
  assert.throws(
    () => parsePrivateContact({ RESUME_PRIVATE_EMAIL: "private@example.com" }),
    /RESUME_PRIVATE_PHONE/,
  );
});

test("private contact reads email and phone from local configuration", () => {
  const contact = parsePrivateContact({
    RESUME_PRIVATE_EMAIL: "private@example.com",
    RESUME_PRIVATE_PHONE: "555-0100",
    RESUME_PRIVATE_PHONE_HREF: "tel:+15550100",
  });

  assert.deepEqual(contact, {
    email: "private@example.com",
    phone: "555-0100",
    phoneHref: "tel:+15550100",
  });
});

test("public and private PDFs use distinct output paths", () => {
  assert.equal(
    getOutputPath("public"),
    path.join(resumeDir, "tore-holmberg-resume.pdf"),
  );
  assert.equal(
    getOutputPath("private"),
    path.join(resumeDir, "tore-holmberg-resume-private.pdf"),
  );
});

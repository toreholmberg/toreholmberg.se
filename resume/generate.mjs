import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import PDFDocument from "pdfkit";

import { resume } from "./data.mjs";

const resumeDir = path.dirname(fileURLToPath(import.meta.url));
const fontFile = "/System/Library/Fonts/Avenir Next.ttc";
const privateConfigPath = path.join(resumeDir, ".env.local");

const fonts = {
  regular: "AvenirNext-Regular",
  demi: "AvenirNext-DemiBold",
  bold: "AvenirNext-Bold",
};

const colors = {
  dark: "#2F3437",
  body: "#495358",
  muted: "#596368",
};

const layout = {
  pageHeight: 792,
  left: 40,
  right: 572,
  dateX: 40,
  bodyX: 180,
};

layout.bodyWidth = layout.right - layout.bodyX;

export function getPdfExperience() {
  return resume.experience.filter((company) => company.pdf !== false);
}

export function getOutputPath(mode) {
  if (mode === "public") {
    return path.join(resumeDir, "tore-holmberg-resume.pdf");
  }
  if (mode === "private") {
    return path.join(resumeDir, "tore-holmberg-resume-private.pdf");
  }
  throw new Error(`Unknown resume mode: ${mode}`);
}

export function parsePrivateContact(values) {
  const required = [
    "RESUME_PRIVATE_EMAIL",
    "RESUME_PRIVATE_PHONE",
    "RESUME_PRIVATE_PHONE_HREF",
  ];
  const missing = required.filter((key) => !values[key]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing ${missing.join(", ")} in ${privateConfigPath}. Copy resume/.env.example to resume/.env.local and add the private values.`,
    );
  }
  return {
    email: values.RESUME_PRIVATE_EMAIL.trim(),
    phone: values.RESUME_PRIVATE_PHONE.trim(),
    phoneHref: values.RESUME_PRIVATE_PHONE_HREF.trim(),
  };
}

function parseEnvFile(contents) {
  return Object.fromEntries(
    contents
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => {
        const separator = line.indexOf("=");
        if (separator === -1) return [line, ""];
        return [line.slice(0, separator).trim(), line.slice(separator + 1).trim()];
      }),
  );
}

export function getContact(mode) {
  if (mode === "public") {
    return { email: resume.person.publicEmail };
  }
  if (mode !== "private") {
    throw new Error(`Unknown resume mode: ${mode}`);
  }
  if (!fs.existsSync(privateConfigPath)) {
    throw new Error(
      `Private contact config not found at ${privateConfigPath}. Copy resume/.env.example to resume/.env.local and add the private values.`,
    );
  }
  return parsePrivateContact(parseEnvFile(fs.readFileSync(privateConfigPath, "utf8")));
}

function registerFonts(doc) {
  doc.registerFont(fonts.regular, fontFile, fonts.regular);
  doc.registerFont(fonts.demi, fontFile, fonts.demi);
  doc.registerFont(fonts.bold, fontFile, fonts.bold);
}

function textWidth(doc, text, font, size) {
  return doc.font(font).fontSize(size).widthOfString(text, {
    characterSpacing: 0,
  });
}

export function wrapText(doc, text, font, size, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];

  const lines = [];
  let current = words[0];
  for (const word of words.slice(1)) {
    const candidate = `${current} ${word}`;
    if (textWidth(doc, candidate, font, size) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  lines.push(current);
  return lines;
}

function drawText(doc, text, x, y, { font, size, color = colors.body }) {
  const top = layout.pageHeight - y - size;
  doc.font(font).fontSize(size).fillColor(color).text(text, x, top, {
    lineBreak: false,
  });
}

function drawWrapped(
  doc,
  text,
  x,
  y,
  maxWidth,
  { font, size, leading, color = colors.body },
) {
  for (const line of wrapText(doc, text, font, size, maxWidth)) {
    drawText(doc, line, x, y, { font, size, color });
    y -= leading;
  }
  return y;
}

function drawLink(doc, label, url, x, y) {
  const size = 8.1;
  drawText(doc, label, x, y, {
    font: fonts.regular,
    size,
    color: colors.body,
  });
  doc.link(
    x,
    layout.pageHeight - (y + size + 1),
    textWidth(doc, label, fonts.regular, size),
    size + 3,
    url,
  );
}

function drawPageNumber(doc, label, y = 753) {
  const size = 8;
  const width = textWidth(doc, label, fonts.demi, size);
  drawText(doc, label, layout.right - width, y, {
    font: fonts.demi,
    size,
    color: colors.muted,
  });
}

function drawSectionLabel(doc, label, y) {
  drawText(doc, label, layout.left, y, {
    font: fonts.bold,
    size: 9.2,
    color: colors.dark,
  });
  doc
    .strokeColor(colors.muted)
    .lineWidth(1.2)
    .moveTo(layout.left, layout.pageHeight - (y - 7))
    .lineTo(layout.left + 30, layout.pageHeight - (y - 7))
    .stroke();
}

function drawSkillGroup(doc, group, x, y, width) {
  drawText(doc, group.label, x, y, {
    font: fonts.demi,
    size: 8.2,
    color: colors.dark,
  });
  y -= 14;
  return drawWrapped(doc, group.items, x, y, width, {
    font: fonts.regular,
    size: 7.7,
    leading: 10.3,
  });
}

function drawSkills(doc, y) {
  drawSectionLabel(doc, "Technical skills", y);
  const gridY = y;
  const columnGap = 18;
  const columnWidth = (layout.bodyWidth - columnGap) / 2;
  const rightColumn = layout.bodyX + columnWidth + columnGap;

  let leftBottom = drawSkillGroup(doc, resume.skills[0], layout.bodyX, gridY, columnWidth);
  let rightBottom = drawSkillGroup(doc, resume.skills[1], rightColumn, gridY, columnWidth);

  const secondRowY = Math.min(leftBottom, rightBottom) - 9;
  leftBottom = drawSkillGroup(doc, resume.skills[2], layout.bodyX, secondRowY, columnWidth);
  rightBottom = drawSkillGroup(doc, resume.skills[3], rightColumn, secondRowY, columnWidth);

  return Math.min(leftBottom, rightBottom) - 7;
}

function drawBullet(doc, bullet, y) {
  const bulletX = layout.bodyX;
  const textX = layout.bodyX + 11;
  doc
    .fillColor(colors.body)
    .circle(bulletX + 2, layout.pageHeight - (y + 2.6), 1.35)
    .fill();
  y = drawWrapped(doc, bullet, textX, y, layout.right - textX, {
    font: fonts.regular,
    size: 8.7,
    leading: 12,
  });
  return y - 3;
}

function drawTechnologyLine(doc, label, technologies, y) {
  return (
    drawWrapped(doc, `${label}: ${technologies}`, layout.bodyX, y, layout.bodyWidth, {
      font: fonts.regular,
      size: 7.6,
      leading: 10.2,
    }) - 4
  );
}

function drawRole(doc, role, y) {
  drawText(doc, role.dates, layout.dateX, y, {
    font: fonts.regular,
    size: 8.2,
    color: colors.muted,
  });

  drawText(doc, role.title, layout.bodyX, y, {
    font: fonts.demi,
    size: 9.4,
    color: colors.dark,
  });
  const titleWidth = textWidth(doc, role.title, fonts.demi, 9.4);
  drawText(doc, `· ${role.location}`, layout.bodyX + titleWidth + 5, y, {
    font: fonts.regular,
    size: 8.2,
  });
  y -= 14;

  y = drawTechnologyLine(
    doc,
    role.technologyLabel ?? "Technologies",
    role.technologies,
    y,
  );
  for (const bullet of role.bullets) {
    y = drawBullet(doc, bullet, y);
  }
  return y - 9;
}

function drawCompany(doc, company, roles, y) {
  drawText(doc, company, layout.bodyX, y, {
    font: fonts.bold,
    size: 10.8,
    color: colors.dark,
  });
  y -= 20;
  for (const role of roles) {
    y = drawRole(doc, role, y);
  }
  return y - 6;
}

function drawPrimaryHeader(doc, contact) {
  const { person } = resume;
  const leftColumn = 350;
  const rightColumn = 461;
  drawLink(doc, person.location, `https://maps.google.com/?q=${encodeURIComponent(person.location)}`, leftColumn, 753);
  if (contact.phone) {
    drawLink(doc, contact.phone, contact.phoneHref, leftColumn, 737);
  }
  drawText(doc, person.citizenship, leftColumn, contact.phone ? 721 : 737, {
    font: fonts.regular,
    size: 8.1,
  });

  drawLink(doc, contact.email, `mailto:${contact.email}`, rightColumn, 753);
  drawLink(doc, person.website, person.websiteHref, rightColumn, 737);
  drawLink(doc, person.linkedin, person.linkedinHref, rightColumn, 721);
  drawPageNumber(doc, "1 / 2", 773);

  drawText(doc, `${person.name}, ${person.headline}`, layout.left, 685, {
    font: fonts.bold,
    size: 17.6,
    color: colors.dark,
  });

  const y = drawWrapped(doc, resume.summary, layout.left, 654, layout.right - layout.left, {
    font: fonts.demi,
    size: 12.3,
    leading: 15.5,
  });
  return y - 17;
}

function drawRunningHeader(doc) {
  const { person } = resume;
  drawText(doc, person.name, layout.left, 750, {
    font: fonts.bold,
    size: 13,
    color: colors.dark,
  });
  drawText(
    doc,
    `${person.headline} · ${person.location} · ${person.website}`,
    layout.left,
    730,
    { font: fonts.regular, size: 8.4 },
  );
  drawPageNumber(doc, "2 / 2", 752);
  return 696;
}

function drawEducation(doc, y) {
  drawSectionLabel(doc, "Education", y);
  y -= 24;
  for (const education of resume.education) {
    drawText(doc, education.dates, layout.dateX, y, {
      font: fonts.regular,
      size: 8.2,
      color: colors.muted,
    });
    y = drawWrapped(
      doc,
      `${education.school} · ${education.detail} · ${education.location}`,
      layout.bodyX,
      y,
      layout.bodyWidth,
      { font: fonts.demi, size: 8.8, leading: 12, color: colors.dark },
    );
    y -= 10;
  }
  return y;
}

export async function generate(mode) {
  if (!fs.existsSync(fontFile)) {
    throw new Error(`Avenir Next font collection not found at ${fontFile}`);
  }
  const contact = getContact(mode);
  const outputPath = getOutputPath(mode);
  const experience = getPdfExperience();

  const doc = new PDFDocument({
    autoFirstPage: false,
    bufferPages: true,
    compress: true,
    info: {
      Title: "Tore Holmberg - Resume",
      Author: resume.person.name,
      Subject: "Engineering leadership and full-stack software engineering resume",
      Creator: "PDFKit",
    },
  });
  registerFonts(doc);
  const output = fs.createWriteStream(outputPath);
  const finished = new Promise((resolve, reject) => {
    output.on("finish", resolve);
    output.on("error", reject);
    doc.on("error", reject);
  });
  doc.pipe(output);

  doc.addPage({ size: "LETTER", margin: 0 });
  let y = drawPrimaryHeader(doc, contact);
  y = drawSkills(doc, y);
  drawSectionLabel(doc, "Work experience", y);
  y -= 12;
  y = drawCompany(doc, experience[0].company, experience[0].roles, y);
  y += 12;
  y = drawCompany(doc, experience[1].company, experience[1].roles.slice(0, 2), y);
  if (y < 28) {
    throw new Error(`Page 1 content overflowed: ${y.toFixed(1)}`);
  }

  doc.addPage({ size: "LETTER", margin: 0 });
  y = drawRunningHeader(doc);
  drawSectionLabel(doc, "Work experience (continued)", y);
  y -= 24;
  y = drawCompany(doc, experience[1].company, experience[1].roles.slice(2), y);
  y = drawCompany(doc, experience[2].company, experience[2].roles, y);
  y = drawCompany(doc, experience[3].company, experience[3].roles, y);
  y = drawEducation(doc, y);
  if (y < 32) {
    throw new Error(`Page 2 content overflowed: ${y.toFixed(1)}`);
  }

  doc.end();
  await finished;
  console.log(`Generated ${outputPath}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2] ?? "private";
  await generate(mode);
}

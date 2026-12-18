"use client";

import { jsPDF } from "jspdf";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";

function stripBoldMarkers(text) {
  return String(text || "").replace(/\*\*([^*]+)\*\*/g, "$1");
}

function parseBoldRuns(text) {
  const parts = String(text || "").split(/(\*\*[^*]+\*\*)/g);
  return parts
    .filter(Boolean)
    .map((part) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return new TextRun({ text: part.slice(2, -2), bold: true });
      }
      return new TextRun({ text: part });
    });
}

/**
 * Export Markdown-like text to a cleanly formatted multi-page PDF.
 */
export function downloadAsPdf(text, filename = "talaash-document.pdf") {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed = 18) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const lines = String(text || "").split(/\r?\n/);

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      y += 8;
      continue;
    }

    if (/^#\s+/.test(trimmed)) {
      const heading = stripBoldMarkers(trimmed.replace(/^#\s+/, ""));
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      const wrapped = doc.splitTextToSize(heading, maxWidth);
      ensureSpace(wrapped.length * 22 + 8);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 22 + 4;
      continue;
    }

    if (/^#{2,3}\s+/.test(trimmed)) {
      const heading = stripBoldMarkers(trimmed.replace(/^#{2,3}\s+/, ""));
      y += 6;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12.5);
      const wrapped = doc.splitTextToSize(heading, maxWidth);
      ensureSpace(wrapped.length * 16 + 10);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 16 + 2;
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y - 2, pageWidth - margin, y - 2);
      y += 8;
      continue;
    }

    const isBullet = /^[-*•]\s+/.test(trimmed);
    const cleanText = stripBoldMarkers(
      isBullet ? `•  ${trimmed.replace(/^[-*•]\s+/, "")}` : trimmed
    );

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    const wrapped = doc.splitTextToSize(cleanText, isBullet ? maxWidth - 10 : maxWidth);
    ensureSpace(wrapped.length * 15 + 4);
    doc.text(wrapped, isBullet ? margin + 8 : margin, y);
    y += wrapped.length * 15 + 3;
  }

  doc.save(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
}

/**
 * Export Markdown-like text to a Microsoft Word (.docx) file.
 */
export async function downloadAsDocx(text, filename = "talaash-document.docx") {
  const lines = String(text || "").split(/\r?\n/);
  const children = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      children.push(new Paragraph({ text: "" }));
      continue;
    }

    if (/^#\s+/.test(trimmed)) {
      children.push(
        new Paragraph({
          text: stripBoldMarkers(trimmed.replace(/^#\s+/, "")),
          heading: HeadingLevel.TITLE,
          spacing: { after: 120 },
        })
      );
      continue;
    }

    if (/^#{2,3}\s+/.test(trimmed)) {
      children.push(
        new Paragraph({
          text: stripBoldMarkers(trimmed.replace(/^#{2,3}\s+/, "")),
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 180, after: 80 },
        })
      );
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      children.push(
        new Paragraph({
          children: parseBoldRuns(trimmed.replace(/^[-*•]\s+/, "")),
          bullet: { level: 0 },
          spacing: { after: 60 },
        })
      );
      continue;
    }

    children.push(
      new Paragraph({
        children: parseBoldRuns(trimmed),
        spacing: { after: 80 },
      })
    );
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.endsWith(".docx") ? filename : `${filename}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

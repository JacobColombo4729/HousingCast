"use strict";
/** @file A small PDF writer for the Audit tab's Download results: text in Helvetica, wrapped, on Letter pages.

   The dashboard loads no outside libraries, so this writes the PDF file format directly: one object per page and
   font, text drawn with the standard Helvetica fonts every PDF reader has, and the byte offsets readers need.
   Lines wrap using Helvetica's published character widths. Characters outside the fonts' Western European set
   are replaced by "?". Used only by js/audit.js. */

// Helvetica's character widths (thousandths of the font size) for characters 32-126, from Adobe's font metrics.
const PDF_WIDTHS = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,
  278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,
  667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,
  500,722,500,500,500,334,260,334,584];
// Typographic characters mapped to their places in the fonts' WinAnsi encoding.
const PDF_ANSI = {"‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "…": 133, "§": 167, "×": 215};

/** Encode text as single-byte WinAnsi characters (one char per byte), "?" for anything the fonts lack. */
function pdfAnsi(text){
  return [...String(text)].map(c => { const k = c.charCodeAt(0); return PDF_ANSI[c] ? String.fromCharCode(PDF_ANSI[c]) : (k < 256 && k >= 32 ? c : (c === "\t" ? " " : "?")); }).join("");
}

/** The width of a line of text in points; bold is drawn about 6% wider. */
function pdfWidth(text, size, bold){
  let w = 0;
  for(const c of text){ const k = c.charCodeAt(0); w += (k >= 32 && k <= 126) ? PDF_WIDTHS[k - 32] : 556; }
  return w * size / 1000 * (bold ? 1.06 : 1);
}

/** Split text into lines no wider than a width, breaking at spaces (and inside words longer than a line). */
function pdfWrap(text, size, bold, width){
  const lines = [];
  String(text).split("\n").forEach(par => {
    let line = "";
    par.split(" ").forEach(word => {
      const next = line ? line + " " + word : word;
      if(pdfWidth(next, size, bold) <= width){ line = next; return; }
      if(line) lines.push(line);
      line = word;
      while(pdfWidth(line, size, bold) > width){   // a word longer than the line: cut it
        let cut = line.length;
        while(cut > 1 && pdfWidth(line.slice(0, cut), size, bold) > width) cut--;
        lines.push(line.slice(0, cut)); line = line.slice(cut);
      }
    });
    lines.push(line);
  });
  return lines;
}

/** Build a PDF from blocks of text and return it as a Blob.

   Each block is {text, size, bold, color: [r, g, b] from 0 to 1, indent, gap (space above), label: {text, color}}.
   A label is drawn to the left of the block's first line, in its own color (used for each test's status). */
function pdfDocument(blocks, title){
  const W = 612, H = 792, M = 54, pages = [];
  let ops = [], y = H - M;
  const newPage = () => { if(ops.length) pages.push(ops.join("\n")); ops = []; y = H - M; };
  const esc = s => pdfAnsi(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const text = (s, x, yy, size, bold, rgb) => ops.push(`${rgb.map(v => v.toFixed(3)).join(" ")} rg BT /${bold ? "F2" : "F1"} ${size} Tf ${x.toFixed(1)} ${yy.toFixed(1)} Td (${esc(s)}) Tj ET`);
  blocks.forEach(b => {
    const size = b.size || 10, lead = size * 1.35, indent = b.indent || 0, color = b.color || [0.1, 0.1, 0.1];
    const lines = pdfWrap(pdfAnsi(b.text), size, b.bold, W - 2 * M - indent);
    y -= b.gap || 0;
    if(y - lead * Math.min(lines.length, 2) < M) newPage();   // keep a heading with at least its next line
    lines.forEach((line, k) => {
      if(y - lead < M) newPage();
      y -= lead;
      if(k === 0 && b.label) text(b.label.text, M, y, size, true, b.label.color);
      text(line, M + indent, y, size, b.bold, color);
    });
  });
  newPage();
  // Objects: 1 catalog, 2 page list, 3 and 4 fonts, then a page and its content for each page, then the document info.
  const objs = [], kids = [];
  objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objs[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objs[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  pages.forEach((content, i) => {
    const pageNo = 5 + i * 2, footer = `0.45 0.45 0.45 rg BT /F1 8 Tf ${M} 30 Td (${esc(title + " - page " + (i + 1) + " of " + pages.length)}) Tj ET`;
    const stream = content + "\n" + footer;
    kids.push(`${pageNo} 0 R`);
    objs[pageNo] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pageNo + 1} 0 R >>`;
    objs[pageNo + 1] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });
  objs[2] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pages.length} >>`;
  const info = objs.length;
  objs[info] = `<< /Title (${esc(title)}) /Producer (HousingCast) >>`;
  let out = "%PDF-1.4\n%âãÏÓ\n";
  const offsets = [];
  for(let n = 1; n < objs.length; n++){ offsets[n] = out.length; out += `${n} 0 obj\n${objs[n]}\nendobj\n`; }
  const xref = out.length;
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n` + offsets.slice(1).map(o => String(o).padStart(10, "0") + " 00000 n \n").join("");
  out += `trailer\n<< /Size ${objs.length} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for(let k = 0; k < out.length; k++) bytes[k] = out.charCodeAt(k) & 255;
  return new Blob([bytes], {type: "application/pdf"});
}

/* Converts the arXiv HTML plain-text dump (source/arxiv_2412.16196.txt) into a
 * clean Markdown full-text file: data/AgroXAI_FullText.md */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');

const raw = fs.readFileSync(path.join(root, 'source', 'arxiv_2412.16196.txt'), 'utf8').split(/\r?\n/).map((l) => l.replace(/\s+$/, '').replace(/^\s+/, ''));

const bodyStart = raw.findIndex((l) => /^arXiv:2412\.16196v1/.test(l));
const bodyEnd = raw.findIndex((l, i) => i > bodyStart && /^Experimental support, please/.test(l));
const tocEnd = bodyStart;
const headings = new Set(
  raw.slice(0, tocEnd).map((l) => l.trim()).filter((l) => /^(Abstract|I{1,3}V?|V|VI{0,3}|IX|X)(-[A-C])?(\s+\d)?\s+\S/.test(l) || l === 'References')
);
// keep only TOC headings (they are the canonical section names)
const toc = [];
for (let i = 0; i < tocEnd; i++) {
  const l = raw[i].trim();
  if (!l) continue;
  if (l === 'Abstract' || l === 'References' || /^(I|II|III|IV|V)(-[A-C])?(\s+\d)?\s+/.test(l)) toc.push(l);
}
const headingSet = new Set(toc);

function isHeading(line) {
  return headingSet.has(line);
}
function headingLevel(h) {
  if (h === 'Abstract' || h === 'References') return 2;
  if (/^[IVX]+\s/.test(h)) return 2;
  if (/^[IVX]+-[A-C]\s+\d/.test(h)) return 4;
  if (/^[IVX]+-[A-C]\s/.test(h)) return 3;
  return 3;
}
function isTableTitle(line) {
  return /^TABLE\s+[IVX]+\s*:/.test(line);
}
function looksLikeProse(line) {
  if (line.length < 60) return false;
  if (/^[\d.\s%-]+$/.test(line)) return false;
  return /[.!?]["')\]]?\s*$/.test(line) || /^[A-Z][a-z]/.test(line) && line.split(' ').length > 10;
}

const out = [];
out.push('# AgroXAI: Explainable AI-Driven Crop Recommendation System for Agriculture 4.0');
out.push('');
out.push('> Full text extracted from the arXiv HTML edition of **arXiv:2412.16196v1** (16 Dec 2024, CC BY 4.0).');
out.push('> Authors: Özlem Turgut, İbrahim Kök, Suat Özdemir. A condensed summary lives in `AgroXAI_Article.md`.');
out.push('');
out.push('---');
out.push('');

let i = bodyStart;
let paragraph = [];
let inTable = false;
let tableCells = [];
let tableTitle = '';

function flushParagraph() {
  if (!paragraph.length) return;
  out.push(paragraph.join(' ').replace(/\s+/g, ' ').replace(/ ([.,;:)])/g, '$1').trim());
  out.push('');
  paragraph = [];
}
function flushTable() {
  if (!inTable) return;
  if (tableTitle) {
    out.push('### ' + tableTitle.replace(/\s+/g, ' ').trim());
    out.push('');
  }
  if (tableCells.length) {
    out.push('```text');
    // 6 cells per line keeps the raw table compact and readable
    for (let k = 0; k < tableCells.length; k += 6) {
      out.push(tableCells.slice(k, k + 6).join(' | '));
    }
    out.push('```');
    out.push('');
  }
  inTable = false;
  tableCells = [];
  tableTitle = '';
}

for (i = bodyStart + 1; i < bodyEnd; i++) {
  const line = raw[i].trim();
  if (!line) continue;
  if (/^License:\s*CC BY 4\.0/.test(line)) continue;
  if (isHeading(line)) {
    flushParagraph();
    flushTable();
    out.push('#'.repeat(headingLevel(line)) + ' ' + line);
    out.push('');
    continue;
  }
  if (isTableTitle(line)) {
    flushParagraph();
    flushTable();
    inTable = true;
    tableTitle = line;
    continue;
  }
  if (inTable) {
    if (looksLikeProse(line)) {
      flushTable();
      paragraph.push(line);
    } else {
      tableCells.push(line);
    }
    continue;
  }
  // skip the arXiv author block noise lines
  if (/^(Affiliation:|Email:)/.test(line) || /@/.test(line)) continue;
  paragraph.push(line);
}
flushParagraph();
flushTable();

const text = out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
fs.writeFileSync(path.join(root, 'data', 'AgroXAI_FullText.md'), text, 'utf8');
console.log('Wrote data/AgroXAI_FullText.md', (text.length / 1024).toFixed(1) + ' KB', 'lines:', text.split('\n').length);

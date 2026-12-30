import { PDFArray, PDFDict, PDFName, PDFNumber, PDFPage, PDFRawStream, decodePDFRawStream } from 'pdf-lib';
import type { Mark } from '../../core/analysis/blocks';

type M = number[];
const mul = (m: M, n: M): M => [
  m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3],
  m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3],
  m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5],
];
function box(m: M, x: number, y: number, w: number, h: number): Mark {
  const pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]];
  const xs = pts.map(([a, b]) => a * m[0] + b * m[2] + m[4]);
  const ys = pts.map(([a, b]) => a * m[1] + b * m[3] + m[5]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}
const text = (s: PDFRawStream) => {
  const bytes = decodePDFRawStream(s).decode();
  let out = '';
  for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return out;
};
const TOKEN = /%[^\r\n]*|\((?:\\[\s\S]|[^\\()]|\((?:\\[\s\S]|[^\\()])*\))*\)|<<|>>|<[^>]*>|\[|\]|\/[^\s/<>()[\]%]*|[^\s/<>()[\]%]+/g;

function walk(code: string, res: PDFDict | undefined, base: M, marks: Mark[], depth: number) {
  let ctm = base, white = false, size = 0, leading = 0;
  let tm: M = [1, 0, 0, 1, 0, 0], line: M = tm;
  const stack: { ctm: M; white: boolean }[] = [];
  let args: string[] = [], path: Mark[] = [];
  const nums = () => args.map(Number).filter((n) => !Number.isNaN(n));
  const move = (x: number, y: number) => { line = mul([1, 0, 0, 1, x, y], line); tm = line; };
  const show = () => {
    let chars = 0;
    for (const a of args) {
      if (a[0] === '(') chars += a.length - 2;
      else if (a[0] === '<') chars += (a.length - 2) / 4;
    }
    if (!chars) return;
    const width = chars * size * 0.5;
    const full = mul(tm, ctm);
    if (!white) marks.push({ ...box(full, 0, -0.2 * size, width, size), textPt: size * Math.hypot(full[2], full[3]) });
    tm = mul([1, 0, 0, 1, width, 0], tm);
  };

  TOKEN.lastIndex = 0;
  const tokens = code.match(TOKEN) ?? [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t[0] === '%') continue;
    if (/^[-+.\d(<>[\]/]/.test(t)) { args.push(t); continue; }
    const n = nums();
    if (t === 'q') stack.push({ ctm, white });
    else if (t === 'Q') ({ ctm, white } = stack.pop() ?? { ctm, white });
    else if (t === 'cm') ctm = mul(n, ctm);
    else if (t === 'g' || t === 'rg' || t === 'sc' || t === 'scn') white = n.length > 0 && n.every((v) => v === 1);
    else if (t === 'k') white = n.every((v) => v === 0);
    else if (t === 're') path.push(box(ctm, n[0], n[1], n[2], n[3]));
    else if (t === 'm' || t === 'l' || t === 'c') path.push(box(ctm, n[n.length - 2], n[n.length - 1], 0, 0));
    else if (/^(f\*?|F|B\*?|b\*?|S|s|n)$/.test(t)) {
      const filled = /^[fFbB]/.test(t);
      if (t !== 'n' && !(white && /^[fF]/.test(t))) {
        for (const p of path) {
          const short = Math.min(p.x1 - p.x0, p.y1 - p.y0), long = Math.max(p.x1 - p.x0, p.y1 - p.y0);
          const bar = filled && short >= 0.3 && short < 8 && long < 200 && long / short < 150;
          marks.push(bar ? { ...p, barPt: short } : p);
        }
      }
      path = [];
    }
    else if (t === 'BT') { tm = [1, 0, 0, 1, 0, 0]; line = tm; }
    else if (t === 'Tf') size = n[n.length - 1];
    else if (t === 'TL') leading = n[0];
    else if (t === 'Tm') { line = n; tm = n; }
    else if (t === 'Td') move(n[0], n[1]);
    else if (t === 'TD') { leading = -n[1]; move(n[0], n[1]); }
    else if (t === 'T*') move(0, -leading);
    else if (t === 'Tj' || t === 'TJ') show();
    else if (t === "'" || t === '"') { move(0, -leading); show(); }
    else if (t === 'ID') {
      marks.push({ ...box(ctm, 0, 0, 1, 1), image: true });
      while (i < tokens.length && tokens[i] !== 'EI') i++;
    }
    else if (t === 'Do' && depth < 6) {
      const xo = res?.lookupMaybe(PDFName.of('XObject'), PDFDict)?.lookup(PDFName.of(args[args.length - 1].slice(1)));
      if (xo instanceof PDFRawStream) {
        if (xo.dict.get(PDFName.of('Subtype')) === PDFName.of('Image')) marks.push({ ...box(ctm, 0, 0, 1, 1), image: true });
        else {
          const m = xo.dict.lookupMaybe(PDFName.of('Matrix'), PDFArray)?.asArray().map((v) => (v as PDFNumber).asNumber());
          const own = xo.dict.lookupMaybe(PDFName.of('Resources'), PDFDict) ?? res;
          walk(text(xo), own, m ? mul(m, ctm) : ctm, marks, depth + 1);
          TOKEN.lastIndex = 0;
        }
      }
    }
    args = [];
  }
}

export function pageMarks(page: PDFPage): Mark[] {
  const contents = page.node.Contents();
  const streams = contents instanceof PDFArray ? contents.asArray().map((r) => page.doc.context.lookup(r)) : [contents];
  const code = streams.map((s) => (s instanceof PDFRawStream ? text(s) : '')).join('\n');
  const marks: Mark[] = [];
  walk(code, page.node.Resources(), [1, 0, 0, 1, 0, 0], marks, 0);
  return marks;
}

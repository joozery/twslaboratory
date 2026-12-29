/** Turns an A4 sheet that is on screen into files that work on their own. Everything happens in the browser. */

const A4 = { mm: [210, 297], pt: [595.28, 841.89], px: [2480, 3508] } as const; // px: 300 dpi
const CSS_PX_PER_MM = 96 / 25.4;

async function dataUrl(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("โหลดรูปหรือฟอนต์ไม่สำเร็จ กรุณาลองใหม่");
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("อ่านรูปหรือฟอนต์ไม่สำเร็จ"));
    reader.readAsDataURL(blob);
  });
}

/** Whether a font file holds any of these characters, from its "U+E01-E5B, U+25CC" list */
function covers(range: string, codes: number[]) {
  if (!range) return true;
  return range.split(",").some((part) => {
    const [from, to = from] = part.trim().replace(/^U\+/i, "").split("-");
    const low = parseInt(from.replaceAll("?", "0"), 16);
    const high = parseInt(to.replaceAll("?", "F"), 16);
    return codes.some((c) => c >= low && c <= high);
  });
}

/** The page's own rules that apply to the sheet, with its fonts written into them */
async function stylesOf(sheet: HTMLElement) {
  const elements = [sheet, ...sheet.querySelectorAll("*")];
  const codes = [...new Set(sheet.textContent)].map((c) => c.codePointAt(0)!);
  const families = elements.map((el) => getComputedStyle(el).fontFamily).join();
  const files = new Map<string, Promise<string>>();

  const collect = async (rules: CSSRuleList, base: string): Promise<string> => {
    const kept = await Promise.all(
      [...rules].map(async (rule) => {
        if (rule instanceof CSSStyleRule) return elements.some((el) => el.matches(rule.selectorText)) ? rule.cssText : "";
        if (rule instanceof CSSFontFaceRule) {
          const family = rule.style.getPropertyValue("font-family").replace(/["']/g, "");
          if (!families.includes(family) || !covers(rule.style.getPropertyValue("unicode-range"), codes)) return "";
          let css = rule.cssText;
          for (const [whole, , path] of css.matchAll(/url\((["']?)(.*?)\1\)/g)) {
            const url = new URL(path, base).href;
            if (!files.has(url)) files.set(url, dataUrl(url));
            css = css.replace(whole, `url("${await files.get(url)}")`);
          }
          return css;
        }
        if (rule instanceof CSSGroupingRule) {
          const inner = await collect(rule.cssRules, base);
          return inner && `${rule.cssText.slice(0, rule.cssText.indexOf("{"))}{${inner}}`;
        }
        return "";
      }),
    );
    return kept.filter(Boolean).join("\n");
  };

  // browser extensions add style sheets from other sites, which cannot be read and are not ours
  const own = [...document.styleSheets].filter((s) => !s.href || new URL(s.href).origin === location.origin);
  const sheets = await Promise.all(own.map((s) => collect(s.cssRules, s.href ?? location.href)));
  return sheets.filter(Boolean).join("\n");
}

/** A copy of the sheet that needs nothing from this site */
async function standalone(sheet: HTMLElement) {
  const copy = sheet.cloneNode(true) as HTMLElement;
  const { fontFamily, letterSpacing } = getComputedStyle(sheet);
  Object.assign(copy.style, { fontFamily, letterSpacing });
  copy.style.setProperty("--font-mono", getComputedStyle(sheet).getPropertyValue("--font-mono"));
  const [css] = await Promise.all([
    stylesOf(sheet),
    ...[...copy.querySelectorAll("img")].map(async (img) => img.setAttribute("src", await dataUrl(img.src))),
  ]);
  return { copy, css };
}

/** A web page holding only the sheet; `print` opens the print dialog as soon as it loads */
export async function sheetHtml(sheet: HTMLElement, title: string, print = false) {
  const { copy, css } = await standalone(sheet);
  const page = document.implementation.createHTMLDocument(title);
  page.documentElement.lang = "th";
  const charset = page.createElement("meta");
  charset.setAttribute("charset", "utf-8");
  page.head.prepend(charset);
  const style = page.createElement("style");
  style.textContent = `${css}
@page { size: A4 portrait; margin: 0 }
body { margin: 0 }
@media screen { body { display: grid; justify-content: center; padding: 20px; background: #d5dce7 } }`;
  page.head.append(style);
  page.body.append(copy);
  if (print) {
    const script = page.createElement("script");
    script.textContent = "addEventListener('load', () => document.fonts.ready.then(() => print()))";
    page.body.append(script);
  }
  return new Blob([`<!DOCTYPE html>\n${page.documentElement.outerHTML}`], { type: "text/html;charset=utf-8" });
}

/** The sheet as a one-page PDF. The page is a 300 dpi picture, so Thai text looks the same everywhere. */
export async function sheetPdf(sheet: HTMLElement) {
  const { copy, css } = await standalone(sheet);
  const style = document.createElement("style");
  style.textContent = css;
  copy.prepend(style);

  const [width, height] = A4.px;
  const [w, h] = A4.mm.map((mm) => mm * CSS_PX_PER_MM);
  const image = new Image();
  // a data: address, because browsers do not let a canvas be saved after drawing this from a blob: one
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${w} ${h}"><foreignObject width="${w}" height="${h}">${new XMLSerializer().serializeToString(copy)}</foreignObject></svg>`,
  )}`;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("เบราว์เซอร์นี้สร้างไฟล์ PDF ไม่ได้");
  const draw = () => {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);
  };
  // Safari leaves out the logo and fonts the first time
  draw();
  await new Promise((resolve) => setTimeout(resolve, 200));
  draw();
  const jpeg = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.95));
  if (!jpeg) throw new Error("สร้างไฟล์ PDF ไม่สำเร็จ กรุณาลองใหม่");
  return pdfOf(jpeg);
}

/** The smallest PDF that shows one JPEG over a whole A4 page */
function pdfOf(jpeg: Blob) {
  const [w, h] = A4.pt;
  const content = `q ${w} 0 0 ${h} 0 0 cm /Page Do Q`;
  const objects: BlobPart[][] = [
    ["<< /Type /Catalog /Pages 2 0 R >>"],
    ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"],
    [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Page 5 0 R >> >> /Contents 4 0 R >>`],
    [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`],
    [
      `<< /Type /XObject /Subtype /Image /Width ${A4.px[0]} /Height ${A4.px[1]} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>\nstream\n`,
      jpeg,
      "\nendstream",
    ],
  ];
  const parts: BlobPart[] = ["%PDF-1.4\n"];
  let size = 9;
  const add = (part: BlobPart) => {
    parts.push(part);
    size += part instanceof Blob ? part.size : (part as string).length;
  };
  const offsets = objects.map((object, i) => {
    const at = size;
    [`${i + 1} 0 obj\n`, ...object, "\nendobj\n"].forEach(add);
    return at;
  });
  const start = size;
  add(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  offsets.forEach((at) => add(`${String(at).padStart(10, "0")} 00000 n \n`));
  add(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}

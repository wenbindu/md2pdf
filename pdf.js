import { readFileSync } from "node:fs";
import chromium from "@sparticuz/chromium";
import { Marked } from "marked";
import { chromium as playwright } from "playwright-core";

const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const markdown = new Marked({
  renderer: {
    html: ({ text }) => escape(text),
    link({ href, tokens }) {
      if (/^(https?:\/\/|mailto:)/i.test(href)) return false;
      return this.parser.parseInline(tokens);
    },
    image({ href, text }) {
      if (/^data:image\/(png|jpeg|gif|webp);base64,[a-z\d+/=\s]+$/i.test(href)) {
        return '<img src="' + href + '">';
      }
      return escape(text || "[Image]");
    },
  },
});

const fontFaces = [400, 700].flatMap(weight => ["normal", "italic"].map(style => {
  const path = new URL(`./fonts/pt-serif-latin-${weight}-${style}.woff2`, import.meta.url);
  const data = readFileSync(path).toString("base64");
  return `@font-face { font-family: Document; font-weight: ${weight}; font-style: ${style}; src: url(data:font/woff2;base64,${data}) format("woff2"); }`;
})).join("\n");

export function renderHtml(source) {
  return `<!doctype html><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:">
<style>
  ${fontFaces}
  @page { size: A4; margin: 19mm; background: white; }
  html { background: white; print-color-adjust: exact; }
  body { margin: 0; color: #272a28; font: 11pt/1.5 Document, serif; overflow-wrap: anywhere; }
  h1, h2, h3, h4, h5, h6 { line-height: 1.15; break-after: avoid; }
  h1 { font-size: 26pt; } h2 { font-size: 19pt; } h3 { font-size: 15pt; }
  body > :first-child { margin-top: 0; }
  blockquote { margin-left: 0; padding-left: 12pt; border-left: 2pt solid #8eaaa0; }
  pre, th { background: #eff3f1; } pre { padding: 8pt; white-space: pre-wrap; }
  table { border-collapse: collapse; } th, td { padding: 4pt 7pt; border-bottom: 1px solid #bbc7c1; }
  img { max-width: 100%; max-height: 245mm; } a { color: #285d4e; }
</style><body>${markdown.parse(source)}</body>`;
}

export async function md2pdf(source) {
  const hosted = process.env.VERCEL === "1" && process.env.VERCEL_ENV !== "development";
  const browser = await playwright.launch(hosted
    ? { args: chromium.args, executablePath: await chromium.executablePath() }
    : { channel: "chrome", executablePath: process.env.CHROME_EXECUTABLE_PATH });
  try {
    const page = await browser.newPage({ javaScriptEnabled: false, offline: true });
    await page.setContent(renderHtml(source));
    await page.evaluate(() => document.fonts.ready.then(() => true));
    return await page.pdf({ preferCSSPageSize: true, printBackground: true });
  } finally {
    await browser.close();
  }
}

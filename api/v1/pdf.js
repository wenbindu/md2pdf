import { md2pdf } from "../../pdf.js";

export async function POST(request) {
  const form = await request.formData().catch(() => null);
  const files = form?.getAll("file");
  const file = files?.[0];
  if (files?.length !== 1 || !(file instanceof File) || !/\.(md|markdown)$/i.test(file.name)) {
    return new Response("Choose one .md or .markdown file.", { status: 400 });
  }
  if (file.size > 4_000_000) return new Response("Choose a file under 4 MB.", { status: 413 });

  let source;
  try {
    source = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    return new Response("Save the Markdown file as UTF-8 and try again.", { status: 400 });
  }
  if (!source.trim()) return new Response("The Markdown file is empty.", { status: 400 });

  const pdf = await md2pdf(source);
  if (pdf.length > 4_500_000) {
    return new Response("The PDF is too large to download. Reduce embedded image sizes.", { status: 413 });
  }
  const filename = file.name.replace(/\.(md|markdown)$/i, ".pdf");
  return new Response(pdf, { headers: {
    "Content-Type": "application/pdf",
    "Content-Disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(filename).replaceAll("'", "%27"),
    "Cache-Control": "no-store",
  } });
}

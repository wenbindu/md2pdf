import { emphasisEdit } from "./emphasis.js";

const $ = id => document.getElementById(id);
const source = $("source"), frame = $("frame"), status = $("status");
let filename = "document.md", importId = 0, revision = 0;
let timer, pending, pdfUrl;
const workspace = $("workspace");

function changed(delay) {
  revision++;
  clearTimeout(timer);
  pending?.abort();
  pending = null;
  if (pdfUrl) URL.revokeObjectURL(pdfUrl);
  pdfUrl = null;
  frame.hidden = true;
  frame.removeAttribute("src");
  const empty = !source.value.trim();
  if (!empty && workspace.hidden) {
    document.querySelector("main").classList.remove("landing");
    workspace.hidden = false;
  }
  $("proof").hidden = empty;
  status.textContent = empty ? "" : "Preparing PDF…";
  if (!empty) timer = setTimeout(generate, delay);
}

source.oninput = event => {
  if (!event.isComposing) changed(event.inputType === "insertFromPaste" ? 0 : 700);
};
source.onkeydown = event => {
  if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey) return;
  const mark = { b: "**", i: "_" }[event.key.toLowerCase()];
  if (!mark) return;
  event.preventDefault();
  const edit = emphasisEdit(source.value, source.selectionStart, source.selectionEnd, mark);
  source.setRangeText(edit.insert, edit.from, edit.to);
  source.setSelectionRange(edit.start, edit.end);
  changed(700);
};

async function openFile(file) {
  if (!file) return;
  const version = revision, id = ++importId;
  try {
    if (!/\.(md|markdown)$/i.test(file.name)) throw new Error("Choose a .md or .markdown file.");
    if (file.size > 4_000_000) throw new Error("Choose a file under 4 MB.");
    const bytes = await file.arrayBuffer();
    if (version !== revision || id !== importId) return;
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!text.trim()) throw new Error("The Markdown file is empty.");
    filename = file.name;
    source.value = text;
    source.setSelectionRange(0, 0);
    changed(0);
    source.focus();
  } catch (error) {
    status.textContent = error instanceof TypeError ? "Save the file as UTF-8 and try again." : error.message;
  }
}
$("file").onchange = event => {
  openFile(event.target.files[0]);
  event.target.value = "";
};
document.ondragover = event => {
  if (event.dataTransfer.types.includes("Files")) event.preventDefault();
};
document.ondrop = event => {
  if (!event.dataTransfer.types.includes("Files")) return;
  event.preventDefault();
  if (event.dataTransfer.files.length === 1) openFile(event.dataTransfer.files[0]);
  else status.textContent = "Drop one Markdown file at a time.";
};
function pasteText(text) {
  if (workspace.hidden && !text.trim()) {
    status.textContent = "Paste some Markdown text to begin.";
    return;
  }
  source.setRangeText(text, source.selectionStart, source.selectionEnd, "end");
  changed(0);
  source.focus();
}
document.addEventListener("paste", event => {
  if (!workspace.hidden) return;
  const text = event.clipboardData?.getData("text/plain");
  if (!text) return;
  event.preventDefault();
  pasteText(text);
});
$("paste").onclick = async () => {
  const version = revision;
  try {
    const text = await navigator.clipboard.readText();
    if (version !== revision) return;
    pasteText(text);
  } catch {
    status.textContent = "Paste with ⌘V or Ctrl+V.";
    if (!workspace.hidden) source.focus();
  }
};

async function generate() {
  const version = revision;
  try {
    const file = new File([source.value], filename, { type: "text/markdown" });
    if (file.size > 4_000_000) throw new Error("Choose a document under 4 MB.");
    const form = new FormData();
    form.append("file", file);
    pending = new AbortController();
    const response = await fetch("/api/v1/pdf", { method: "POST", body: form, signal: pending.signal });
    if (!response.ok) throw new Error(response.headers.get("content-type")?.startsWith("text/plain")
      ? await response.text() : "Could not generate the preview. Edit the text or reopen the file to retry.");
    if (!response.headers.get("content-type")?.startsWith("application/pdf")) throw new Error("The PDF service is unavailable.");
    const blob = await response.blob();
    if (version !== revision) return;
    const name = filename.replace(/\.(md|markdown)$/i, ".pdf");
    pdfUrl = URL.createObjectURL(new File([blob], name, { type: "application/pdf" }));
    frame.src = pdfUrl;
    frame.hidden = false;
    status.textContent = name;
  } catch (error) {
    if (version === revision) {
      $("proof").hidden = true;
      status.textContent = error.message;
    }
  } finally {
    if (version === revision) pending = null;
  }
}

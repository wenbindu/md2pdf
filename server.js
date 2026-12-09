import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { POST } from "./api/v1/pdf.js";

const assets = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]], ["/favicon.svg", ["favicon.svg", "image/svg+xml"]],
  ["/editor.css", ["editor.css", "text/css"]], ...["editor.js", "emphasis.js"].map(name => ["/" + name, [name, "text/javascript"]]),
]);
createServer(async (req, res) => {
  try {
    if (req.method === "GET" && assets.has(req.url)) {
      const [name, type] = assets.get(req.url);
      const body = await readFile(new URL("./public/" + name, import.meta.url));
      res.writeHead(200, { "Content-Type": type }).end(body);
    } else if (req.method === "POST" && req.url === "/api/v1/pdf") {
      const request = new Request("http://localhost/api/v1/pdf", {
        method: "POST", headers: req.headers, body: req, duplex: "half",
      });
      const response = await POST(request);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } else {
      res.writeHead(404).end();
    }
  } catch (error) {
    console.error(error.message);
    res.writeHead(500).end("PDF conversion failed.");
  }
}).listen(4174, "127.0.0.1", () => console.log("md2pdf is running at http://127.0.0.1:4174"));

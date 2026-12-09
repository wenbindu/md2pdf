# md2pdf

Click the import area, drop one UTF-8 Markdown file, or paste text directly on the opening screen. The editor and automatic PDF preview appear together. The preview refreshes as you edit. Save the PDF using the download icon in the preview toolbar. Use Markdown or Ctrl/Cmd+B and Ctrl/Cmd+I for emphasis. The renderer supports headings, lists, tables, fenced code, web links and embedded raster images. External images use their alt text.

## Run locally

Use Node.js 22.17 or newer in the 22.x series and Google Chrome.

```sh
npm ci
npm start
```

Open [md2pdf](http://127.0.0.1:4174). Press **Ctrl+C** in that terminal to stop. For a custom Chrome or Chromium installation, set `CHROME_EXECUTABLE_PATH` to its executable.

## Publish on Vercel

From the project directory, sign in and deploy. Select your Vercel team and the md2pdf project when prompted.

```sh
npx vercel login
npx vercel --prod
```

The CLI prints the production URL. Vercel serves the page from `public/`. The Node.js function at `/api/v1/pdf` uses bundled Chromium. [Vercel CLI deployment guide](https://vercel.com/docs/projects/deploy-from-cli)

## HTTP API

```sh
curl --fail -F 'file=@notes.md' http://127.0.0.1:4174/api/v1/pdf -o notes.pdf
```

## GitHub releases

Each push to `main` runs the tests and converts a sample Markdown document to PDF. If both checks pass, GitHub Actions tags the tested commit and publishes a ZIP under **Releases → Assets**. The tag uses the workflow run number, so run 1 produces `v1.0.1` and `md2pdf-v1.0.1.zip`. Re-running the same workflow run reuses its tag.

Unzip the package and follow **Run locally** above. The workflow uses GitHub’s built-in token. Vercel production deployment is configured separately.

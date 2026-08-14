# Resume

The resume is generated with Node and [PDFKit](https://pdfkit.org/).

## Generate the PDFs

From the repository root:

```sh
pnpm install
pnpm test:resume
pnpm resume:public
pnpm resume
```

The commands create two variants:

```text
resume/tore-holmberg-resume.pdf          # public: website email, no phone
resume/tore-holmberg-resume-private.pdf  # private: private email and phone
```

The public PDF can be committed or published. The private PDF is ignored by Git.

## Private contact details

Create the local configuration once:

```sh
cp resume/.env.example resume/.env.local
```

Then replace the placeholders in `.env.local` with the private email and phone. The file is ignored by Git, and `pnpm resume` exits with a clear error if it is missing or incomplete.

## Files

- `data.mjs` contains public contact details and the shared PDF and website content.
- `.env.example` documents the private contact settings without real values.
- `.env.local` contains the real private email and phone and is ignored by Git.
- `generate.mjs` contains only the PDF layout and rendering code.
- `generate-web.mjs` renders the concise website intro, experience, and education into marked regions in `index.html`.
- `generate.test.mjs` verifies wrapping, source-data shape, contact privacy, and output paths.
- `generate-web.test.mjs` verifies the website role set, concise descriptions, and generated markup.
- `tore-holmberg-resume.pdf` is the public generated artifact.
- `tore-holmberg-resume-private.pdf` is the ignored private artifact.

Each relevant role keeps its concise `websiteEntries` beside the detailed PDF data.
The website generator uses those short entries plus the shared education records,
while the PDF generator continues to use technologies and complete bullets. Run
`pnpm generate:web` after changing shared content; tests fail if the checked-in website
markup is stale.

The website build copies `tore-holmberg-resume.pdf` into `dist/` for the header link.
Keeping the canonical generated PDF here avoids a duplicate artifact under `public/`.

## Requirements

- Node.js and pnpm
- macOS with Avenir Next installed at `/System/Library/Fonts/Avenir Next.ttc`

The generator intentionally uses the macOS system font so the Node output matches the current resume design. It exits with a clear error if that font is unavailable.

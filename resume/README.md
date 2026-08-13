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

- `data.mjs` contains public contact details and the shared resume content.
- `.env.example` documents the private contact settings without real values.
- `.env.local` contains the real private email and phone and is ignored by Git.
- `generate.mjs` contains only the PDF layout and rendering code.
- `generate.test.mjs` verifies wrapping, source-data shape, contact privacy, and output paths.
- `tore-holmberg-resume.pdf` is the public generated artifact.
- `tore-holmberg-resume-private.pdf` is the ignored private artifact.

Keeping the content separate from the PDF layout is the first step toward using the same role data for the website. The website can later select shorter descriptions from the shared data while the PDF continues to use the complete bullets.

For that follow-up, a practical shape is to add a short website summary to each relevant role in `data.mjs`, then generate or hydrate the site's experience markup from the same objects. The detailed `bullets` remain PDF-only while the short summary remains website-only.

## Requirements

- Node.js and pnpm
- macOS with Avenir Next installed at `/System/Library/Fonts/Avenir Next.ttc`

The generator intentionally uses the macOS system font so the Node output matches the current resume design. It exits with a clear error if that font is unavailable.

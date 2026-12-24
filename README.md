# Dream Room Designer

Static site (HTML, CSS, JavaScript). No build step, no packages.

| File | Purpose |
|---|---|
| index.html, styles.css, script.js | Landing page |
| editor.html, editor.css, editor.js | 3D editor, served at `/editor` |
| engine.js | WebGL room renderer used by both pages |
| privacy.html, terms.html | Draft legal pages |
| vercel.json | Clean URLs (`/editor`, `/privacy`, `/terms`) |

## Deploy
1. Create a GitHub repository and upload every file to its root.
2. In Vercel: Add New > Project > import the repository.
3. Framework Preset: **Other**. Leave build and output settings empty. Deploy.

## Run locally
`npx serve` in this folder. Opening index.html directly from disk will not work, because links use root paths.

## Before launch
- Replace `hello@example.com` with your address.
- Replace the social links with your profiles.
- Confirm the pricing plans and complete the legal pages.
- Check each photo, and consider hosting your own copies.

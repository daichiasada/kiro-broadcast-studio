# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## S3 storage (server side)

The Hono server can store generated CM scripts in S3 (`scripts/cm/<ids>.json`). It is off unless `S3_BUCKET_NAME` is set. Region comes from `S3_REGION`, then `AWS_REGION`, then `ap-northeast-1`. Writes are best effort and never fail an API response. No route lets a guest pick a key or upload bytes. `server/storage.mjs` also has `putScreenshot` and `presignScreenshotGet`, which are not wired to any route yet. The bucket template and owner steps are in `infra/`. The variable name that the Amplify s3 integration injects is unverified, so map it to `S3_BUCKET_NAME`.

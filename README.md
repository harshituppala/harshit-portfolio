# Harshit Uppala portfolio

A React and TypeScript portfolio with project case studies, source links, experience, credentials and a résumé. The repository root is the only application. The live site is https://d3u8ln2fi2f426.cloudfront.net/.

## Development

Use Node 24 and pnpm 11.25.0.

```sh
corepack enable
corepack prepare pnpm@11.25.0 --activate
pnpm install --frozen-lockfile
pnpm dev
```

## Production build

```sh
pnpm build
pnpm preview --host 127.0.0.1
```

The static output is in `dist/`. Project content lives in `src/data/portfolio.ts` and `src/data/projectDetails.ts`. The résumé PDF and social preview are in `public/`. The résumé source is retained in `resume/`.

## Publication checks

Check the desktop and mobile layout, case study dialog and keyboard focus, source and demo links, résumé download, visible email and copy fallback. Keep results scoped to their recorded benchmark. Do not present a planned feature or a historical passing report as a current deployed capability.

CI builds the root app. The optional deployment workflow uses an existing AWS role, S3 bucket and CloudFront distribution supplied through repository variables and the production environment. It does not create infrastructure. See [deployment](DEPLOYMENT.md).

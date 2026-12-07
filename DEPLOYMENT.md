# Static deployment

Build the repository root with `pnpm install --frozen-lockfile` and `pnpm build`. The `dist` folder contains the full static site. The runtime does not need a server or private keys.

## Existing AWS hosting

Use the existing private S3 origin and CloudFront distribution. Do not make the bucket public. Before uploading, retain the current deployed objects in a private rollback location. Upload immutable assets first, then the HTML entry point. Give HTML a short cache lifetime and invalidate the changed entry and public document paths in CloudFront.

The GitHub workflow reads these repository variables:

- `AWS_DEPLOY_ROLE_ARN`
- `AWS_REGION`
- `PORTFOLIO_BUCKET`
- `CLOUDFRONT_DISTRIBUTION_ID`

Use a repository scoped role with access limited to the existing portfolio bucket and distribution. Configure the protected production environment before enabling publication. Leaving the variables unset skips deployment. No AWS access keys belong in the repository.

After publication, confirm that the live HTML references the new asset hashes, the résumé and social preview return successfully, and the main interactions work at desktop and phone widths. Revert the HTML and asset manifest from the private backup if verification fails.

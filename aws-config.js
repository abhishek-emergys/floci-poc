// aws-config.js - shared AWS SDK config for all clients
// Local: set AWS_ENDPOINT_URL=http://localhost:4566 -> talks to Floci
// Prod:  leave AWS_ENDPOINT_URL unset              -> talks to real AWS
const endpoint = process.env.AWS_ENDPOINT_URL;
const region = process.env.AWS_REGION;

export const awsConfig = {
  // No hardcoded default: if unset, the SDK uses the profile/env region,
  // and fails loudly instead of silently using the wrong region in prod.
  ...(region && { region }),
  ...(endpoint && { endpoint }),
};

// S3 on localhost needs path-style URLs (localhost:4566/bucket)
export const s3Config = {
  ...awsConfig,
  ...(endpoint && { forcePathStyle: true }),
};

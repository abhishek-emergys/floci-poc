// aws-config.js
const endpoint = process.env.AWS_ENDPOINT_URL;

export const awsConfig = {
  region: process.env.AWS_REGION || "us-east-1",
  ...(endpoint && { endpoint }),
};

export const s3Config = {
  ...awsConfig,
  ...(endpoint && { forcePathStyle: true }),
};

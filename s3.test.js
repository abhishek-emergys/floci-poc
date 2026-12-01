// runs against a fresh, throwaway Floci container
import { test, before, after } from "node:test";
import assert from "node:assert";
import { FlociContainer } from "@floci/testcontainers";
import {
  S3Client,
  CreateBucketCommand,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";

let floci, s3;

before(
  async () => {
    floci = await new FlociContainer().start();
    s3 = new S3Client({
      endpoint: floci.getEndpoint(), // random port, not 4566
      region: floci.getRegion(),
      forcePathStyle: true,
      credentials: {
        accessKeyId: floci.getAccessKey(),
        secretAccessKey: floci.getSecretKey(),
      },
    });
  },
  { timeout: 120_000 }, // first run pulls the image; fail instead of hanging
);

after(async () => {
  await floci?.stop();
});

test("uploads and reads a file from S3", async () => {
  const Bucket = "test-bucket";
  await s3.send(new CreateBucketCommand({ Bucket }));
  await s3.send(new PutObjectCommand({ Bucket, Key: "a.txt", Body: "ok" }));
  const res = await s3.send(new GetObjectCommand({ Bucket, Key: "a.txt" }));
  assert.strictEqual(await res.Body.transformToString(), "ok");
});

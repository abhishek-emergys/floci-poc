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

before(async () => {
  floci = await new FlociContainer().start();
  s3 = new S3Client({
    endpoint: floci.getEndpoint(),
    region: floci.getRegion(),
    forcePathStyle: true,
    credentials: {
      accessKeyId: floci.getAccessKey(),
      secretAccessKey: floci.getSecretKey(),
    },
  });
});

after(async () => {
  await floci?.stop();
});

test("uploads and reads a file from S3", async () => {
  await s3.send(new CreateBucketCommand({ Bucket: "t" }));
  await s3.send(
    new PutObjectCommand({ Bucket: "t", Key: "a.txt", Body: "ok" }),
  );
  const res = await s3.send(
    new GetObjectCommand({ Bucket: "t", Key: "a.txt" }),
  );
  assert.strictEqual(await res.Body.transformToString(), "ok");
});

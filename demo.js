// S3 + SQS + DynamoDB example against local Floci
import {
  S3Client,
  CreateBucketCommand,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import {
  SQSClient,
  CreateQueueCommand,
  SendMessageCommand,
  ReceiveMessageCommand,
  DeleteMessageCommand,
} from "@aws-sdk/client-sqs";
import {
  DynamoDBClient,
  CreateTableCommand,
  waitUntilTableExists,
} from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
} from "@aws-sdk/lib-dynamodb";
import { awsConfig, s3Config } from "./aws-config.js";

// Safety: this demo creates resources, so only allow a local endpoint
const endpoint = process.env.AWS_ENDPOINT_URL ?? "";
if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/.test(endpoint)) {
  console.error(
    "Refusing to run: set AWS_ENDPOINT_URL to local Floci, e.g. http://localhost:4566",
  );
  process.exit(1);
}

// Ignore only "already exists" errors so the demo can be re-run
const ignoreIfExists =
  (...names) =>
  (err) => {
    if (!names.includes(err.name)) throw err;
  };

const s3 = new S3Client(s3Config);
const sqs = new SQSClient(awsConfig);
const ddbRaw = new DynamoDBClient(awsConfig);
const ddb = DynamoDBDocumentClient.from(ddbRaw);

// --- S3 ---
const Bucket = "node-demo";
await s3
  .send(new CreateBucketCommand({ Bucket }))
  .catch(ignoreIfExists("BucketAlreadyOwnedByYou", "BucketAlreadyExists"));
await s3.send(
  new PutObjectCommand({ Bucket, Key: "hi.txt", Body: "hello from node" }),
);
const obj = await s3.send(new GetObjectCommand({ Bucket, Key: "hi.txt" }));
console.log("S3:", await obj.Body.transformToString());

// --- SQS ---
const { QueueUrl } = await sqs.send(
  new CreateQueueCommand({ QueueName: "node-demo" }),
);
await sqs.send(new SendMessageCommand({ QueueUrl, MessageBody: "order-42" }));
const msg = await sqs.send(
  new ReceiveMessageCommand({
    QueueUrl,
    MaxNumberOfMessages: 1,
    WaitTimeSeconds: 2, // wait briefly instead of returning empty
  }),
);
const m = msg.Messages?.[0];
console.log("SQS:", m?.Body);
if (m) {
  // Delete after processing, otherwise it reappears after the visibility timeout
  await sqs.send(
    new DeleteMessageCommand({ QueueUrl, ReceiptHandle: m.ReceiptHandle }),
  );
}

// --- DynamoDB ---
const TableName = "node-users";
await ddbRaw
  .send(
    new CreateTableCommand({
      TableName,
      AttributeDefinitions: [{ AttributeName: "id", AttributeType: "S" }],
      KeySchema: [{ AttributeName: "id", KeyType: "HASH" }],
      BillingMode: "PAY_PER_REQUEST",
    }),
  )
  .catch(ignoreIfExists("ResourceInUseException"));
// Real AWS creates tables asynchronously; wait until it is ACTIVE
await waitUntilTableExists({ client: ddbRaw, maxWaitTime: 30 }, { TableName });
await ddb.send(
  new PutCommand({ TableName, Item: { id: "1", name: "Abhishek" } }),
);
const user = await ddb.send(new GetCommand({ TableName, Key: { id: "1" } }));
console.log("DynamoDB:", user.Item);

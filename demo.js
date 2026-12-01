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
} from "@aws-sdk/client-sqs";
import { DynamoDBClient, CreateTableCommand } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
} from "@aws-sdk/lib-dynamodb";
import { awsConfig, s3Config } from "./aws-config.js";

const s3 = new S3Client(s3Config);
const sqs = new SQSClient(awsConfig);
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient(awsConfig));

// S3
await s3.send(new CreateBucketCommand({ Bucket: "node-demo" })).catch(() => {});
await s3.send(
  new PutObjectCommand({
    Bucket: "node-demo",
    Key: "hi.txt",
    Body: "hello from node",
  }),
);
const obj = await s3.send(
  new GetObjectCommand({ Bucket: "node-demo", Key: "hi.txt" }),
);
console.log("S3:", await obj.Body.transformToString());

// SQS
const { QueueUrl } = await sqs.send(
  new CreateQueueCommand({ QueueName: "node-demo" }),
);
await sqs.send(new SendMessageCommand({ QueueUrl, MessageBody: "order-42" }));
const msg = await sqs.send(new ReceiveMessageCommand({ QueueUrl }));
console.log("SQS:", msg.Messages?.[0]?.Body);

// DynamoDB
await ddb
  .send(
    new CreateTableCommand({
      TableName: "node-users",
      AttributeDefinitions: [{ AttributeName: "id", AttributeType: "S" }],
      KeySchema: [{ AttributeName: "id", KeyType: "HASH" }],
      BillingMode: "PAY_PER_REQUEST",
    }),
  )
  .catch(() => {});
await ddb.send(
  new PutCommand({
    TableName: "node-users",
    Item: { id: "1", name: "Abhishek" },
  }),
);
const user = await ddb.send(
  new GetCommand({ TableName: "node-users", Key: { id: "1" } }),
);
console.log("DynamoDB:", user.Item);

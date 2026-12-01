# Floci POC — Local AWS for Development & Testing

Run AWS services (S3, SQS, SNS, DynamoDB, Lambda, SSM, Secrets Manager, …) **locally** with [Floci](https://github.com/floci-io/floci), so we can develop and test without a real AWS account, cost, or risk to shared environments.

---

## Why we use it

| Problem | How Floci helps |
|---|---|
| Testing against real AWS costs money and can break shared/dev resources | Everything runs on your machine in Docker |
| Slow feedback (deploy → test) | Local endpoint, starts in milliseconds |
| Tests interfere with each other | Testcontainers gives each test run a fresh, throwaway instance |
| LocalStack Community now needs an auth token | Floci is free, MIT licensed, no account needed |

**How it works:** Floci listens on `http://localhost:4566` and speaks the AWS API. Our code reads the endpoint from `AWS_ENDPOINT_URL`. Locally that points to Floci. In production it is **not set**, so the same code talks to real AWS.

```
Your app / AWS CLI  ──►  http://localhost:4566  ──►  Floci (Docker)
```

> ⚠️ Floci is an emulator. Behaviour can differ from real AWS (e.g. IAM permissions aren't strictly enforced). Always do a final check in a real AWS dev account before release.

---

## Prerequisites (one-time)

| Tool | Version | Check |
|---|---|---|
| Docker Desktop | running | `docker ps` |
| AWS CLI | v2.13+ | `aws --version` |
| Node.js | v18+ | `node --version` |
| Git | any | `git --version` |

### Install AWS CLI (Windows)

```powershell
winget install Amazon.AWSCLI
```

Close **all** terminals and open a new PowerShell, then run `aws --version`.

**If `aws` is "not recognized":**
1. Check that it's installed: `Test-Path "C:\Program Files\Amazon\AWSCLIV2\aws.exe"` should print `True`.
2. Press Win and open **"Edit environment variables for your account"**. Under **User** variables, edit **Path**, click **New**, and add `C:\Program Files\Amazon\AWSCLIV2`.
3. Close all terminals and reopen.

---

## Setup (one-time)

### 1. Clone and install

```powershell
git clone <REPO_URL>
cd floci-poc
npm install
```

### 2. Create the `floci` AWS profile

```powershell
aws configure set aws_access_key_id test --profile floci
aws configure set aws_secret_access_key test --profile floci
aws configure set region us-east-1 --profile floci
aws configure set endpoint_url http://localhost:4566 --profile floci
```

> We use a **separate profile** so your default/real AWS profile is never touched. You only hit Floci when `AWS_PROFILE=floci`.

---

## Daily use

### 1. Start Floci

```powershell
docker compose up -d
Invoke-RestMethod http://localhost:4566/_localstack/health
```

### 2. Point this terminal at Floci

Run this in **every new terminal**:

```powershell
$env:AWS_PROFILE = "floci"
$env:AWS_ENDPOINT_URL = "http://localhost:4566"
```

> Do **not** use `setx` to make these permanent. Setting them per terminal keeps it obvious when you are on Floci and when you are not.

### 3. Verify you are on Floci (not real AWS)

```powershell
aws sts get-caller-identity
```

Expected: `"Account": "000000000000"`. **If you see a real account number, stop.**

### 4. Run the checks

```powershell
npm run smoke   # CLI smoke test
npm run demo    # Node SDK demo (refuses to run unless AWS_ENDPOINT_URL is localhost)
npm test        # automated tests (Testcontainers)
```

Expected:

```
Floci OK (account 000000000000) / S3 OK / SQS OK / All good
S3: hello from node | SQS: order-42 | DynamoDB: { id: '1', name: 'Abhishek' }
# pass 1
```

### 5. Stop Floci

```powershell
docker compose stop     # stop, keep container
docker compose down     # stop and remove container (local Floci data is LOST)
```

---

## Using Floci in our Node.js code

Always import the shared config. **Never hardcode the endpoint.**

```javascript
import { S3Client } from "@aws-sdk/client-s3";
import { SQSClient } from "@aws-sdk/client-sqs";
import { awsConfig, s3Config } from "./aws-config.js";

const s3 = new S3Client(s3Config);   // S3 needs path-style for localhost
const sqs = new SQSClient(awsConfig);
```

| Environment | `AWS_ENDPOINT_URL` | Talks to |
|---|---|---|
| Local dev | `http://localhost:4566` | Floci |
| Tests | set by Testcontainers (random port) | Throwaway Floci |
| Production | **not set** | Real AWS |

---

## Project structure

```
floci-poc/
├─ compose.yml        # Floci container definition
├─ aws-config.js      # Shared AWS SDK config (endpoint from env)
├─ demo.js            # S3 + SQS + DynamoDB example
├─ s3.test.js         # Automated test using Testcontainers
├─ smoke-test.ps1     # Quick CLI health check
├─ package.json
├─ package-lock.json  # exact dependency versions (commit this!)
├─ README.md
└─ .gitignore
```

---

## Useful commands

| Task | Command |
|---|---|
| Logs | `docker logs -f floci` |
| Web UI | http://localhost:4566/_floci/ui |
| List buckets | `aws s3 ls` |
| List queues | `aws sqs list-queues` |
| List tables | `aws dynamodb list-tables` |
| Restart | `docker compose restart` |

> **PowerShell tips:** the line-continuation character is a backtick (`` ` ``), not `\`. For JSON arguments, write the JSON to a file and pass `file://item.json`.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `aws` not recognized | See *Install AWS CLI* above (PATH fix), then reopen the terminal |
| `aws: command not found` inside Docker Desktop's "Open in Terminal" | That shell runs **inside** the container. Use your normal PowerShell instead |
| `sts get-caller-identity` shows a real account | Run `$env:AWS_PROFILE="floci"`, then check `aws configure list --profile floci` |
| Connection refused on 4566 | `docker compose up -d`, then check `docker ps` |
| Port 4566 already in use | Another Floci/LocalStack is running. Find it with `docker ps` and stop it |
| S3 "getaddrinfo ENOTFOUND bucket.localhost" | Use `s3Config` (it sets `forcePathStyle: true`) |
| Lambda invoke fails | Check that `compose.yaml` mounts `/var/run/docker.sock`. The first run pulls an image, so it is slow |
| `npm test` hangs or fails to start | Docker Desktop must be running |

---

## Team rules

1. **Never hardcode** `localhost:4566` or credentials in app code. Use `aws-config.js` and environment variables.
2. **Always run** `aws sts get-caller-identity` before running destructive commands.
3. **Don't commit** `.env`, real AWS keys, or Floci data folders (see `.gitignore`).
4. **Pin the Floci image version** in `compose.yaml` when we move beyond the POC, so everyone gets the same behaviour.

---

## Links

- Floci: https://github.com/floci-io/floci
- Floci CLI: https://github.com/floci-io/floci-cli
- Docs: https://floci.io/floci/
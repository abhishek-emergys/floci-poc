$ErrorActionPreference = "Stop"
$env:AWS_PROFILE = "floci"
$acct = aws sts get-caller-identity --query Account --output text
if ($acct -ne "000000000000") { Write-Error "NOT FLOCI ($acct) - aborting" }
$b = "smoke-$(Get-Random)"
aws s3 mb "s3://$b" | Out-Null; aws s3 rb "s3://$b" | Out-Null; "S3 OK"
$q = aws sqs create-queue --queue-name $b --query QueueUrl --output text
aws sqs send-message --queue-url $q --message-body hi | Out-Null
if ((aws sqs receive-message --queue-url $q) -match "hi") { "SQS OK" }
aws sqs delete-queue --queue-url $q
"All good"
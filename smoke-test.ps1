# quick check that local Floci is up and working
$ErrorActionPreference = "Stop"
$env:AWS_PROFILE = "floci"

# Run an aws command and fail if it fails.
# (ErrorActionPreference=Stop does NOT catch failures of external programs like aws.exe)
function Invoke-Aws {
    $out = & aws @args
    if ($LASTEXITCODE -ne 0) { throw "FAILED: aws $($args -join ' ')" }
    return ($out -join "`n").Trim()
}

# 1. Safety: make sure we are on Floci, not real AWS
$acct = Invoke-Aws sts get-caller-identity --query Account --output text
if ($acct -ne "000000000000") { throw "NOT FLOCI (account: $acct) - aborting" }
"Floci OK (account $acct)"

$name = "smoke-$(Get-Random)"

# 2. S3
Invoke-Aws s3 mb "s3://$name" | Out-Null
Invoke-Aws s3 rb "s3://$name" | Out-Null
"S3 OK"

# 3. SQS
$q = Invoke-Aws sqs create-queue --queue-name $name --query QueueUrl --output text
try {
    Invoke-Aws sqs send-message --queue-url $q --message-body hi | Out-Null
    $body = Invoke-Aws sqs receive-message --queue-url $q --wait-time-seconds 2 --query "Messages[0].Body" --output text
    if ($body -ne "hi") { throw "SQS: expected 'hi', got '$body'" }
    "SQS OK"
}
finally {
    Invoke-Aws sqs delete-queue --queue-url $q | Out-Null   # always clean up
}

"All good"
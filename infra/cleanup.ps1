param(
    [string]$StackName = "lab-component-inventory",
    [string]$Region = "ap-southeast-2"
)

$ErrorActionPreference = "Stop"

Write-Host "=== LabComponentInventory AWS Cleanup ===" -ForegroundColor Yellow

$AccountId = aws sts get-caller-identity --query Account --output text --region $Region
if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($AccountId)) {
    throw "AWS CLI is not configured."
}

$ImagesBucket = "$StackName-images-$AccountId-$Region"
$FrontendBucket = "$StackName-web-$AccountId-$Region"
$ArtifactsBucket = "labventroy-artifacts-$AccountId-$Region"

$prevPref = $ErrorActionPreference
$ErrorActionPreference = "Continue"

# 1. Empty S3 buckets so CloudFormation can delete them cleanly
Write-Host "[1/3] Emptying S3 buckets ($ImagesBucket, $FrontendBucket)..." -ForegroundColor Cyan
aws s3 rm "s3://$ImagesBucket" --recursive --region $Region *> $null
aws s3 rm "s3://$FrontendBucket" --recursive --region $Region *> $null

# 2. Delete CloudFormation stack (DynamoDB, S3 Images Bucket, Lambda, IAM Role, API Gateway)
Write-Host "[2/3] Deleting CloudFormation stack '$StackName'..." -ForegroundColor Cyan
aws cloudformation delete-stack --stack-name $StackName --region $Region
aws cloudformation wait stack-delete-complete --stack-name $StackName --region $Region

# 3. Empty and delete deployment artifacts S3 bucket
Write-Host "[3/3] Removing deployment artifacts bucket s3://$ArtifactsBucket..." -ForegroundColor Cyan
aws s3 rb "s3://$ArtifactsBucket" --force --region $Region *> $null

$ErrorActionPreference = $prevPref

Write-Host "`nCleanup complete! All AWS resources have been deleted." -ForegroundColor Green

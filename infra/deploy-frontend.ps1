param(
    [string]$StackName = "lab-component-inventory",
    [string]$Region = "ap-southeast-2"
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot
$FrontendDir = Join-Path $RootDir "frontend"

Write-Host "=== LabComponentInventory Frontend S3 Deployment ===" -ForegroundColor Cyan

$ApiEndpoint = aws cloudformation describe-stacks --stack-name $StackName --region $Region --query "Stacks[0].Outputs[?OutputKey=='ApiEndpoint'].OutputValue | [0]" --output text
$FrontendBucket = aws cloudformation describe-stacks --stack-name $StackName --region $Region --query "Stacks[0].Outputs[?OutputKey=='FrontendBucketName'].OutputValue | [0]" --output text
$WebsiteUrl = aws cloudformation describe-stacks --stack-name $StackName --region $Region --query "Stacks[0].Outputs[?OutputKey=='FrontendWebsiteUrl'].OutputValue | [0]" --output text

if ([string]::IsNullOrWhiteSpace($ApiEndpoint) -or [string]::IsNullOrWhiteSpace($FrontendBucket)) {
    throw "Could not resolve ApiEndpoint or FrontendBucketName from stack '$StackName'. Deploy backend stack first."
}

Write-Host "[1/2] Building React SPA with VITE_API_BASE_URL=$ApiEndpoint..." -ForegroundColor Cyan
Push-Location $FrontendDir
try {
    $env:VITE_API_BASE_URL = $ApiEndpoint
    npm run build
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend build failed"
    }
}
finally {
    Remove-Item Env:VITE_API_BASE_URL -ErrorAction SilentlyContinue
    Pop-Location
}

Write-Host "[2/2] Syncing frontend/dist to s3://$FrontendBucket..." -ForegroundColor Cyan
aws s3 sync (Join-Path $FrontendDir "dist") "s3://$FrontendBucket" --delete --region $Region
if ($LASTEXITCODE -ne 0) {
    throw "S3 sync failed"
}

Write-Host "`nFrontend deployed successfully!" -ForegroundColor Green
Write-Host "Website URL: $WebsiteUrl" -ForegroundColor Cyan

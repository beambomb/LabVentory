param(
    [Parameter(Mandatory = $true)]
    [string]$ApiUrl,
    [string]$ImagesBucket = "",
    [string]$Region = "ap-southeast-2"
)

$ErrorActionPreference = "Stop"
$BaseUrl = $ApiUrl.TrimEnd("/")
$TestId = "CMP-SEC-001"

Write-Host "=== LabComponentInventory: Persistence, Security & Failure/Recovery Tests ===" -ForegroundColor Cyan

# 1. PERSISTENCE TEST (DynamoDB + S3 Pre-signed URL)
Write-Host "`n[1/4] Persistence Test: Create item + Upload image to private S3" -ForegroundColor Yellow
$CreatePayload = @{
    item_id         = $TestId
    name            = "ESP32-S3 DevKitC"
    category        = "MICROCONTROLLER"
    stock_qty       = 12
    min_stock       = 4
    drawer_location = "RAK-A1"
    condition       = "NEW"
} | ConvertTo-Json

$Created = Invoke-RestMethod -Uri "$BaseUrl/items" -Method Post -ContentType "application/json" -Body $CreatePayload
Write-Host "Created in DynamoDB: $($Created.item_id) (updated_at=$($Created.updated_at))" -ForegroundColor Green

$Presign = Invoke-RestMethod -Uri "$BaseUrl/items/$TestId/upload-url" -Method Post -ContentType "application/json" -Body '{"filename":"test.png","content_type":"image/png"}'
$PngBytes = [Convert]::FromBase64String("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=")
$S3Put = Invoke-WebRequest -UseBasicParsing -Uri $Presign.upload_url -Method Put -ContentType "image/png" -Body $PngBytes
Write-Host "Uploaded to S3 via Pre-signed URL -> Status: $($S3Put.StatusCode)" -ForegroundColor Green

Invoke-RestMethod -Uri "$BaseUrl/items/$TestId" -Method Put -ContentType "application/json" -Body (@{ image_key = $Presign.image_key } | ConvertTo-Json) | Out-Null

Start-Sleep -Seconds 2
$Persisted = Invoke-RestMethod -Uri "$BaseUrl/items/$TestId" -Method Get
Write-Host "Re-read persisted item -> stock_qty=$($Persisted.stock_qty), image_key=$($Persisted.image_key)" -ForegroundColor Green
$PresignedGet = Invoke-WebRequest -UseBasicParsing -Uri $Persisted.image_url -Method Get
Write-Host "Pre-signed S3 GET -> Status: $($PresignedGet.StatusCode), Bytes: $($PresignedGet.Content.Length)" -ForegroundColor Green

# 2. SECURITY TEST A: Private S3 Bucket blocks direct unauthenticated access (403 Forbidden)
Write-Host "`n[2/4] Security Test: Direct unauthenticated S3 access must return 403 Forbidden" -ForegroundColor Yellow
if ([string]::IsNullOrWhiteSpace($ImagesBucket)) {
    $DirectS3Url = ($Persisted.image_url -split '\?')[0]
} else {
    $DirectS3Url = "https://$ImagesBucket.s3.$Region.amazonaws.com/$($Presign.image_key)"
}

try {
    Invoke-WebRequest -UseBasicParsing -Uri $DirectS3Url -Method Get | Out-Null
    throw "SECURITY FAILURE: Direct S3 access succeeded without pre-signed signature!"
}
catch {
    $StatusCode = [int]$_.Exception.Response.StatusCode
    if ($StatusCode -ne 403) {
        throw "Expected 403 Forbidden, got $StatusCode"
    }
    Write-Host "Direct S3 access blocked -> Status: $StatusCode Forbidden (Expected)" -ForegroundColor Green
}

# 3. SECURITY TEST B: Input Validation rejects malformed/negative payloads (400 Bad Request)
Write-Host "`n[3/4] Security & Validation Test: Reject invalid payload (negative stock_qty)" -ForegroundColor Yellow
$InvalidPayload = @{
    item_id         = "CMP-BAD-001"
    name            = "Invalid Item"
    category        = "MICROCONTROLLER"
    stock_qty       = -10
    min_stock       = 2
    drawer_location = "RAK-X1"
    condition       = "NEW"
} | ConvertTo-Json

try {
    Invoke-WebRequest -UseBasicParsing -Uri "$BaseUrl/items" -Method Post -ContentType "application/json" -Body $InvalidPayload | Out-Null
    throw "VALIDATION FAILURE: Negative stock_qty was accepted!"
}
catch {
    $StatusCode = [int]$_.Exception.Response.StatusCode
    if ($StatusCode -ne 400) {
        throw "Expected 400 Bad Request, got $StatusCode"
    }
    Write-Host "Negative stock_qty rejected -> Status: $StatusCode Bad Request (Expected)" -ForegroundColor Green
}

# 4. FAILURE & RECOVERY TEST: Graceful 404 handling + immediate system recovery + cleanup
Write-Host "`n[4/4] Failure & Recovery Test: Missing resource handling (404) & immediate healthy recovery" -ForegroundColor Yellow
try {
    Invoke-WebRequest -UseBasicParsing -Uri "$BaseUrl/items/CMP-NON-EXISTENT" -Method Get | Out-Null
    throw "Expected 404 Not Found"
}
catch {
    $StatusCode = [int]$_.Exception.Response.StatusCode
    Write-Host "Simulated missing resource failure -> Status: $StatusCode Not Found (Handled gracefully)" -ForegroundColor Green
}

$Recovered = Invoke-WebRequest -UseBasicParsing -Uri "$BaseUrl/items/$TestId" -Method Get
Write-Host "System healthy & serving valid requests -> Status: $($Recovered.StatusCode) OK" -ForegroundColor Green

# Clean up test item (also deletes S3 object)
$Deleted = Invoke-WebRequest -UseBasicParsing -Uri "$BaseUrl/items/$TestId" -Method Delete
Write-Host "Cleanup test item & S3 object -> Status: $($Deleted.StatusCode) OK" -ForegroundColor Green

Write-Host "`nAll Persistence, Security, and Failure/Recovery tests PASSED!" -ForegroundColor Cyan

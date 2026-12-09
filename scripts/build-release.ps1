<#
.SYNOPSIS
  Builds the signed CampusOS release APK and verifies it.

.DESCRIPTION
  Runs flutter analyze and flutter test, builds the release APK with the
  production dart-defines, prints its SHA-256 and size, and verifies that the
  signing certificate matches the owner's fingerprint. Exits non-zero on any
  failure. Never prints or reads secret values from key.properties.

.EXAMPLE
  powershell -File scripts/build-release.ps1
#>
[CmdletBinding()]
param(
  [string]$ApiBaseUrl = "https://therealcampusos.vercel.app",
  [string]$OAuthClientId = "campusos-mobile"
)

$ErrorActionPreference = "Stop"

$ExpectedFingerprint = "A2:D0:FF:85:A9:6A:4B:EC:59:CF:84:DC:3A:93:71:2A:03:CC:4D:41:D4:78:54:00:31:2B:0E:AE:E2:FA:0A:2D"

$RepoRoot = Split-Path -Parent $PSScriptRoot
$AndroidDir = Join-Path $RepoRoot "android"
$KeyProperties = Join-Path $AndroidDir "android\key.properties"
$ApkPath = Join-Path $AndroidDir "build\app\outputs\flutter-apk\app-release.apk"

function Step([string]$Message) { Write-Host ""; Write-Host "==> $Message" }

function Invoke-Checked([string]$Description, [scriptblock]$Command) {
  & $Command
  if ($LASTEXITCODE -ne 0) { throw "$Description failed (exit code $LASTEXITCODE)." }
}

function Find-JavaHome {
  # A stale JAVA_HOME breaks apksigner; prefer a valid one, then java on PATH.
  if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME "bin\java.exe"))) { return $env:JAVA_HOME }
  $java = Get-Command java -ErrorAction SilentlyContinue
  if ($java) { return (Split-Path -Parent (Split-Path -Parent $java.Source)) }
  throw "No usable Java found. Set JAVA_HOME to a valid JDK."
}

function Find-ApkSigner {
  $sdk = $env:ANDROID_HOME
  if (-not $sdk) { $sdk = $env:ANDROID_SDK_ROOT }
  if (-not $sdk) {
    $local = Join-Path $AndroidDir "android\local.properties"
    if (Test-Path $local) {
      $line = Select-String -Path $local -Pattern "^sdk\.dir=" | Select-Object -First 1
      if ($line) { $sdk = ($line.Line -replace "^sdk\.dir=", "") -replace "\\\\", "\" -replace "\:", ":" }
    }
  }
  if (-not $sdk -or -not (Test-Path (Join-Path $sdk "build-tools"))) { throw "Android SDK not found. Set ANDROID_HOME." }
  $tool = Get-ChildItem (Join-Path $sdk "build-tools") -Directory |
    Sort-Object { [version]($_.Name -replace "[^0-9.]", "") } -Descending |
    ForEach-Object { Join-Path $_.FullName "apksigner.bat" } |
    Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $tool) { throw "apksigner not found in the Android SDK build-tools." }
  return $tool
}

if (-not (Test-Path $KeyProperties)) {
  throw "android\android\key.properties is missing. Release builds are never signed with the debug key."
}
if ($ApiBaseUrl -notmatch "^https://") { throw "ApiBaseUrl must be an https:// URL." }
if ([string]::IsNullOrWhiteSpace($OAuthClientId)) { throw "OAuthClientId is required." }

Push-Location $AndroidDir
try {
  Step "Dependencies"
  Invoke-Checked "flutter pub get" { flutter pub get --enforce-lockfile }

  Step "Analyze"
  Invoke-Checked "flutter analyze" { flutter analyze }

  Step "Test"
  Invoke-Checked "flutter test" { flutter test }

  Step "Build signed release APK"
  Invoke-Checked "flutter build apk" {
    flutter build apk --release "--dart-define=PROD_API_BASE_URL=$ApiBaseUrl" "--dart-define=OAUTH_CLIENT_ID=$OAuthClientId"
  }
}
finally {
  Pop-Location
}

if (-not (Test-Path $ApkPath)) { throw "APK not found at $ApkPath" }

Step "Verify APK"
$env:JAVA_HOME = Find-JavaHome
$apksigner = Find-ApkSigner
$output = & cmd /c "`"$apksigner`" verify --verbose --print-certs `"$ApkPath`" 2>&1"
if ($LASTEXITCODE -ne 0) { throw "apksigner verification failed." }

$match = $output | Select-String "certificate SHA-256 digest:\s*([0-9a-fA-F]+)" | Select-Object -First 1
if (-not $match) { throw "Could not read the signing certificate digest." }
$hex = $match.Matches[0].Groups[1].Value.ToUpper()
$actual = (($hex -split "(?<=\G..)(?!$)") -join ":")

$sha256 = (Get-FileHash -Algorithm SHA256 -Path $ApkPath).Hash.ToLower()
$size = (Get-Item $ApkPath).Length

Write-Host ""
Write-Host "APK:          $ApkPath"
Write-Host "Size (bytes): $size"
Write-Host "SHA-256:      $sha256"
Write-Host "Cert SHA-256: $actual"

if ($actual -ne $ExpectedFingerprint) {
  Write-Host "Expected:     $ExpectedFingerprint"
  throw "Signing certificate does not match the expected fingerprint."
}
Write-Host "Signing certificate matches the expected fingerprint."

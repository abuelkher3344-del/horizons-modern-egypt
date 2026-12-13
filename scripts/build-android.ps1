$ErrorActionPreference = 'Stop'

$requiredSigningVariables = @(
  'ANDROID_KEYSTORE_PATH',
  'ANDROID_KEYSTORE_PASSWORD',
  'ANDROID_KEY_ALIAS',
  'ANDROID_KEY_PASSWORD'
)
foreach ($name in $requiredSigningVariables) {
  if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name))) {
    throw "Missing required signing environment variable: $name"
  }
}

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$androidSource = Join-Path $projectRoot 'android'
do {
  $temporaryRoot = Join-Path $env:TEMP ('HBuild-' + [Guid]::NewGuid().ToString('N').Substring(0, 8))
} while (Test-Path -LiteralPath $temporaryRoot)
$temporaryAndroid = Join-Path $temporaryRoot 'android'
$temporaryModules = Join-Path $temporaryRoot 'node_modules'
$buildSucceeded = $false

$javaHome = $env:JAVA_HOME
$javaVersionMajor = 0
if ($javaHome -and (Test-Path -LiteralPath (Join-Path $javaHome 'release'))) {
  $javaRelease = Get-Content -LiteralPath (Join-Path $javaHome 'release') -Raw
  if ($javaRelease -match 'JAVA_VERSION="(?<major>\d+)\.') {
    $javaVersionMajor = [int]$Matches['major']
  }
}
if ($javaVersionMajor -lt 21) {
  $candidateJavaHome = Join-Path $env:LOCALAPPDATA 'Programs\dev-tools\jdk21'
  if (!(Test-Path -LiteralPath (Join-Path $candidateJavaHome 'release'))) {
    throw 'Android release builds require JDK 21 or newer. Set JAVA_HOME to a supported JDK.'
  }
  $candidateRelease = Get-Content -LiteralPath (Join-Path $candidateJavaHome 'release') -Raw
  if ($candidateRelease -notmatch 'JAVA_VERSION="(?<major>\d+)\.' -or [int]$Matches['major'] -lt 21) {
    throw 'Android release builds require JDK 21 or newer. Set JAVA_HOME to a supported JDK.'
  }
  $javaHome = $candidateJavaHome
}

if (!(Test-Path -LiteralPath $env:ANDROID_HOME)) {
  throw 'Set ANDROID_HOME to the installed Android SDK directory.'
}
$env:JAVA_HOME = $javaHome
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:PATH = (Join-Path $javaHome 'bin') + ';' + $env:PATH

try {
  New-Item -ItemType Directory -Path $temporaryAndroid -Force | Out-Null
  $androidExcluded = @(
    (Join-Path $androidSource 'build'),
    (Join-Path $androidSource 'app\build'),
    (Join-Path $androidSource '.gradle')
  )
  & robocopy.exe $androidSource $temporaryAndroid /E /R:1 /W:1 /XD $androidExcluded /NFL /NDL /NJH /NJS | Out-Null
  if ($LASTEXITCODE -ge 8) {
    throw "Failed to stage Android project files (robocopy exit code $LASTEXITCODE)."
  }

  $capacitorAndroidSource = Join-Path $projectRoot 'node_modules\@capacitor\android'
  $capacitorAndroidDestination = Join-Path $temporaryModules '@capacitor\android'
  New-Item -ItemType Directory -Path $capacitorAndroidDestination -Force | Out-Null
  $capacitorExcluded = @(
    (Join-Path $capacitorAndroidSource 'capacitor\build'),
    (Join-Path $capacitorAndroidSource 'capacitor-cordova-android-plugins\build')
  )
  & robocopy.exe $capacitorAndroidSource $capacitorAndroidDestination /E /R:1 /W:1 /XD $capacitorExcluded /NFL /NDL /NJH /NJS | Out-Null
  if ($LASTEXITCODE -ge 8) {
    throw "Failed to stage Capacitor Android files (robocopy exit code $LASTEXITCODE)."
  }

  $admobSource = Join-Path $projectRoot 'node_modules\@capacitor-community\admob\android'
  $admobDestination = Join-Path $temporaryModules '@capacitor-community\admob\android'
  New-Item -ItemType Directory -Path $admobDestination -Force | Out-Null
  & robocopy.exe $admobSource $admobDestination /E /R:1 /W:1 /XD (Join-Path $admobSource 'build') /NFL /NDL /NJH /NJS | Out-Null
  if ($LASTEXITCODE -ge 8) {
    throw "Failed to stage AdMob Android files (robocopy exit code $LASTEXITCODE)."
  }

  Push-Location $temporaryAndroid
  try {
    & .\gradlew.bat bundleRelease --no-daemon
    if ($LASTEXITCODE -ne 0) {
      throw "Gradle release build failed with exit code $LASTEXITCODE."
    }
  } finally {
    Pop-Location
  }

  $builtBundle = Join-Path $temporaryAndroid 'app\build\outputs\bundle\release\app-release.aab'
  if (!(Test-Path -LiteralPath $builtBundle)) {
    throw 'Gradle did not produce the release AAB.'
  }

  $releaseDirectories = @(
    Get-ChildItem -LiteralPath (Split-Path $projectRoot -Parent) -Directory |
      Where-Object { $_.Name -match 'Google Play$' }
  )
  if ($releaseDirectories.Count -ne 1) {
    throw 'Could not uniquely locate the Google Play release directory beside the source project.'
  }
  $releaseDirectory = $releaseDirectories[0].FullName
  $finalBundle = Join-Path $releaseDirectory 'app-release-signed.aab'
  Copy-Item -LiteralPath $builtBundle -Destination $finalBundle -Force
  $buildSucceeded = $true
  Get-Item -LiteralPath $finalBundle | Select-Object FullName, Length, LastWriteTime
} finally {
  if ($buildSucceeded -and (Test-Path -LiteralPath $temporaryRoot)) {
    & $env:ComSpec /c "rmdir /s /q `"$temporaryRoot`""
    if ($LASTEXITCODE -ne 0 -or (Test-Path -LiteralPath $temporaryRoot)) {
      throw "Could not remove temporary Android build directory: $temporaryRoot"
    }
  }
}

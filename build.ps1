# Packages the extension into dist/md-viewer-extension-<version>.zip for the Chrome Web Store.
# Usage:  pwsh ./build.ps1
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$version = (Get-Content manifest.json -Raw | ConvertFrom-Json).version
$include = @(
  "manifest.json", "background.js", "content.js", "probe.js",
  "popup.html", "popup.js", "options.html", "options.js",
  "viewer.html", "viewer.js", "viewer.css", "pages.css", "sample.md",
  "icons", "fonts", "lib", "src"
)

New-Item -ItemType Directory -Force dist | Out-Null
$zip = Join-Path $PSScriptRoot "dist/md-viewer-extension-$version.zip"
if (Test-Path $zip) { Remove-Item $zip }

Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$archive = [System.IO.Compression.ZipFile]::Open($zip, "Create")
try {
  foreach ($item in $include) {
    $files = if (Test-Path $item -PathType Container) { Get-ChildItem $item -Recurse -File } else { Get-Item $item }
    foreach ($f in $files) {
      # Store paths with forward slashes; the Web Store rejects backslash entries.
      $entry = [System.IO.Path]::GetRelativePath($PSScriptRoot, $f.FullName).Replace("\", "/")
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $f.FullName, $entry, "Optimal") | Out-Null
    }
  }
} finally { $archive.Dispose() }

"Built $zip ({0:N0} KB)" -f ((Get-Item $zip).Length / 1KB)

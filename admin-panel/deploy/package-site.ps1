# Builds miam-site.zip (the public website: index.html + frontend/) for upload to
# /home3/surja8og/miamcharitabletrust.com/ (see backend/CPANEL-HOSTING.md, step 4).
#
#   powershell -ExecutionPolicy Bypass -File admin-panel\deploy\package-site.ps1
#
# Leaves out files that must not or need not be public: .env, .DS_Store, Thumbs.db, *.py.
# Uses "/" in entry names so cPanel's Extract creates folders (Compress-Archive in Windows
# PowerShell 5.1 writes "\", which a Linux server turns into odd file names).

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$zip = Join-Path (Split-Path -Parent $PSScriptRoot) 'miam-site.zip'
$skip = '(^|[\\/])(\.env|\.DS_Store|Thumbs\.db)$|\.py$'

if (Test-Path $zip) { Remove-Item $zip }
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::Open($zip, [IO.Compression.ZipArchiveMode]::Create)
$count = 0
try {
    [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Join-Path $repo 'index.html'), 'index.html')
    Get-ChildItem -Path (Join-Path $repo 'frontend') -Recurse -File -Force | ForEach-Object {
        $entry = $_.FullName.Substring($repo.Length + 1).Replace('\', '/')
        if ($entry -notmatch $skip) {
            # Images and videos are already compressed; storing them is much faster.
            $level = if ($_.Extension -match '^\.(jpe?g|png|gif|webp|mp4|webm|pdf|woff2?)$') { 'NoCompression' } else { 'Optimal' }
            [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, $entry, [IO.Compression.CompressionLevel]::$level)
            $count++
        }
    }
}
finally {
    $archive.Dispose()
}
$size = [math]::Round((Get-Item $zip).Length / 1MB)
Write-Host "Created $zip ($count files, $size MB). Upload it to /home3/surja8og/miamcharitabletrust.com/ and Extract."

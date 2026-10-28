# Builds miam-admin.zip for upload to /home3/surja8og/miam-admin/ (see server-setup.md §3).
#
#   powershell -ExecutionPolicy Bypass -File admin-panel\deploy\package-admin.ps1
#
# Contains backend/ (PHP), frontend/ (admin UI) and database/. Leaves out everything that must
# not or need not go to the server: backend/.env, logs, lock files, tests.

$ErrorActionPreference = 'Stop'
$adminPanel = Split-Path -Parent $PSScriptRoot
$staging = Join-Path ([IO.Path]::GetTempPath()) ("miam-admin-" + [Guid]::NewGuid().ToString('N'))
$zip = Join-Path $adminPanel 'miam-admin.zip'

New-Item -ItemType Directory -Path $staging | Out-Null
try {
    robocopy (Join-Path $adminPanel 'backend') (Join-Path $staging 'backend') /E /XD tests /XF .env *.log *.lock schema-ok cleanup-last-run /NFL /NDL /NJH /NJS /NP | Out-Null
    robocopy (Join-Path $adminPanel 'frontend') (Join-Path $staging 'frontend') /E /NFL /NDL /NJH /NJS /NP | Out-Null
    robocopy (Join-Path $adminPanel 'database') (Join-Path $staging 'database') /E /NFL /NDL /NJH /NJS /NP | Out-Null

    if (Test-Path (Join-Path $staging 'backend\.env')) { throw 'backend\.env ended up in the package' }

    if (Test-Path $zip) { Remove-Item $zip }
    # Not Compress-Archive: Windows PowerShell 5.1 writes "\" in entry names, which a Linux server
    # extracts as file names like "backend\public\index.php" instead of folders.
    Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
    $archive = [IO.Compression.ZipFile]::Open($zip, [IO.Compression.ZipArchiveMode]::Create)
    try {
        Get-ChildItem -Path $staging -Recurse -File -Force | ForEach-Object {
            $entry = $_.FullName.Substring($staging.Length + 1).Replace('\', '/')
            [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, $entry, [IO.Compression.CompressionLevel]::Optimal)
        }
    }
    finally {
        $archive.Dispose()
    }
    $size = [math]::Round((Get-Item $zip).Length / 1KB)
    Write-Host "Created $zip ($size KB). Upload it to /home3/surja8og/miam-admin/ and Extract."
}
finally {
    Remove-Item -Recurse -Force $staging
}

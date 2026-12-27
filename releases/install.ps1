# Serverus 0.19.0. Run in PowerShell, optionally passing install arguments.
& {
    $ErrorActionPreference = 'Stop'
    $ProgressPreference = 'SilentlyContinue'
    $cpu = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
    if ($env:OS -ne 'Windows_NT' -or $cpu -ne 'AMD64') { throw 'Windows x64 is required.' }
    $base = 'https://raw.githubusercontent.com/iStark/Serverus/v0.19.0/releases'
    $sha = '14f6c5252d43d68b9d08399191ae9cf8e92b5ff807f4a0751bcb69a25b3ca3bc'
    $options = $args
    if (-not $options.Count -and [Environment]::UserInteractive) { $options = @('--shortcut') }
    $dir = [IO.Path]::Combine([IO.Path]::GetTempPath(), 'serverus-' + [guid]::NewGuid().ToString('N'))
    [void][IO.Directory]::CreateDirectory($dir)
    $archive = Join-Path $dir 'serverus.zip'
    $binary = Join-Path $dir 'serverus.exe'
    try {
        Invoke-WebRequest -UseBasicParsing -Uri "$base/Serverus-Windows-x64.zip" -OutFile $archive
        $hasher = [Security.Cryptography.SHA256]::Create()
        $stream = [IO.File]::OpenRead($archive)
        try {
            $actual = [BitConverter]::ToString($hasher.ComputeHash($stream)).Replace('-', '')
        } finally {
            $stream.Dispose()
            $hasher.Dispose()
        }
        if ($actual -ne $sha) {
            throw 'Serverus SHA-256 mismatch.'
        }
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        $zip = [IO.Compression.ZipFile]::OpenRead($archive)
        try {
            [IO.Compression.ZipFileExtensions]::ExtractToFile($zip.GetEntry('serverus.exe'), $binary)
        } finally {
            $zip.Dispose()
        }
        & $binary install @options
        if ($LASTEXITCODE) { throw "Serverus install failed ($LASTEXITCODE)." }
    } finally {
        foreach ($file in $binary, $archive) {
            if ([IO.File]::Exists($file)) { [IO.File]::Delete($file) }
        }
        [IO.Directory]::Delete($dir)
    }
} @args

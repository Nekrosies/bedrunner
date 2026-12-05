[CmdletBinding()]
param(
    [string]$Version,
    [string]$Arch = 'android-x86_64',
    [string]$Destination,
    [switch]$Force,
    [switch]$NoMirror
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
if (-not $Destination) { $Destination = Join-Path $root 'frida-server' }
$destDir = Split-Path -Parent $Destination
if ($destDir -and -not (Test-Path $destDir)) {
    New-Item -ItemType Directory -Force -Path $destDir | Out-Null
}

if (-not $Version) {
    if ($env:FRIDA_VERSION) {
        $Version = $env:FRIDA_VERSION
    } else {
        $pkg = Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json
        $spec = [string]$pkg.dependencies.frida
        if ($spec -notmatch '(\d+\.\d+\.\d+)') {
            throw "无法从 package.json 的 frida 依赖解析版本号: $spec"
        }
        $Version = $Matches[1]
    }
}

if ((Test-Path $Destination) -and -not $Force) {
    Write-Host "frida-server 已存在: $Destination" -ForegroundColor Yellow
    Write-Host "如需重新下载，请加 -Force 参数。"
    exit 0
}

$assetName = "frida-server-$Version-$Arch.xz"
$url = "https://github.com/frida/frida/releases/download/$Version/$assetName"
$tempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("frida-download-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tempDir | Out-Null
$archive = Join-Path $tempDir $assetName

try {
    $urls = @($url)
    if (-not $NoMirror) {
        foreach ($mirror in @('https://gh-proxy.com/', 'https://ghfast.top/', 'https://ghproxy.net/')) {
            $urls += $mirror + $url
        }
    }

    $curl = Get-Command curl.exe -ErrorAction SilentlyContinue
    $downloaded = $false
    foreach ($u in $urls) {
        Write-Host "下载 $u"
        if ($curl) {
            & $curl.Source -L --fail -C - --retry 2 --retry-all-errors --retry-delay 2 --connect-timeout 15 --progress-bar -o $archive $u
            if ($LASTEXITCODE -eq 0 -and (Test-Path $archive)) { $downloaded = $true; break }
            Write-Warning "下载失败 (curl exit $LASTEXITCODE)"
        } else {
            try {
                $oldProgress = $ProgressPreference
                $ProgressPreference = 'SilentlyContinue'
                Invoke-WebRequest -Uri $u -OutFile $archive -UseBasicParsing
                $ProgressPreference = $oldProgress
                if (Test-Path $archive) { $downloaded = $true; break }
            } catch {
                Write-Warning "下载失败: $($_.Exception.Message)"
            }
        }
        Remove-Item $archive -Force -ErrorAction SilentlyContinue
    }
    if (-not $downloaded) { throw "所有下载源均失败，请检查网络后重试。" }

    $expectedSha = $null
    try {
        $release = Invoke-RestMethod -Uri "https://api.github.com/repos/frida/frida/releases/tags/$Version" `
            -Headers @{ 'User-Agent' = 'bedrunner-setup' } -TimeoutSec 20
        $asset = $release.assets | Where-Object { $_.name -eq $assetName } | Select-Object -First 1
        if ($asset -and $asset.digest -match '^sha256:([0-9a-f]{64})$') {
            $expectedSha = $Matches[1]
        }
    } catch {
        Write-Warning "无法通过 GitHub API 获取校验值: $($_.Exception.Message)"
    }

    if (-not $expectedSha -and $Version -eq '17.9.1' -and $Arch -eq 'android-x86_64') {
        $expectedSha = 'fd677533f1215654308e06db3c34905ed6a456a39343696b2f38ead09415884d'
    }

    if ($expectedSha) {
        $actual = (Get-FileHash -Path $archive -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($actual -ne $expectedSha) {
            throw "SHA256 校验失败: 期望 $expectedSha, 实际 $actual"
        }
        Write-Host "SHA256 校验通过"
    } else {
        Write-Warning "未能获取官方 SHA256，已跳过文件校验。"
    }

    $extractDir = Join-Path $tempDir 'extract'
    New-Item -ItemType Directory -Path $extractDir | Out-Null
    $extractedName = $assetName.Substring(0, $assetName.Length - 3)
    $extractOk = $false

    $nativeEap = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        $sevenZip = Get-Command 7z, 7za -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($sevenZip) {
            & $sevenZip.Source x -y "-o$extractDir" $archive 2>$null | Out-Null
            if ($LASTEXITCODE -eq 0) { $extractOk = $true }
        }

        if (-not $extractOk) {
            $tar = Get-Command tar -ErrorAction SilentlyContinue
            if ($tar) {
                & $tar.Source -xf $archive -C $extractDir 2>$null | Out-Null
                if ($LASTEXITCODE -eq 0) { $extractOk = $true }
            }
        }

        if (-not $extractOk) {
            $python = Get-Command python, python3 -ErrorAction SilentlyContinue | Select-Object -First 1
            if ($python) {
                $outFile = Join-Path $extractDir $extractedName
                & $python.Source -c "import lzma,sys; open(sys.argv[1],'wb').write(lzma.open(sys.argv[2],'rb').read())" $outFile $archive 2>$null
                if ($LASTEXITCODE -eq 0 -and (Test-Path $outFile)) { $extractOk = $true }
            }
        }
    } finally {
        $ErrorActionPreference = $nativeEap
    }

    if (-not $extractOk) {
        throw "无法解压 .xz 文件，请安装 7-Zip 或 Python 3 后重试。"
    }

    $source = Join-Path $extractDir $extractedName
    if (-not (Test-Path $source)) {
        $source = (Get-ChildItem $extractDir -File | Select-Object -First 1).FullName
        if (-not $source) { throw "解压后未找到 frida-server 二进制文件。" }
    }

    Move-Item -Force -Path $source -Destination $Destination
    Write-Host "完成: $Destination (frida-server $Version $Arch)" -ForegroundColor Green
} finally {
    Remove-Item $tempDir -Recurse -Force -ErrorAction SilentlyContinue
}

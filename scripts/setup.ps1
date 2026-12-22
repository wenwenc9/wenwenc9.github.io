<#
.SYNOPSIS
    下载并校验本机预览用的 Hugo extended（Windows amd64）。
.EXAMPLE
    .\scripts\setup.ps1
    .\scripts\setup.ps1 -Version 0.172.4
#>
[CmdletBinding()]
param(
    [string]$Version = "0.172.4"
)

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$root = Split-Path -Parent $PSScriptRoot
$toolsDir = Join-Path $root ".tools"
$hugoDir = Join-Path $toolsDir "hugo"
$versionDir = Join-Path $hugoDir $Version
$hugoExe = Join-Path $versionDir "hugo.exe"

if (Test-Path -LiteralPath $hugoExe) {
    $existing = & $hugoExe version
    Write-Host "Hugo 已安装：$hugoExe"
    Write-Host $existing
    return
}

$zipName = "hugo_${Version}_windows-amd64.zip"
$base = "https://github.com/gohugoio/hugo/releases/download/v$Version"
$downloadDir = Join-Path $toolsDir "downloads"
New-Item -ItemType Directory -Path $downloadDir -Force | Out-Null
$tmpZip = Join-Path $downloadDir $zipName
$checksums = Join-Path $downloadDir "hugo_${Version}_checksums.txt"

Write-Host "下载 Hugo $Version ..."
try {
    Invoke-WebRequest -Uri "$base/hugo_${Version}_checksums.txt" -OutFile $checksums -UseBasicParsing
    Invoke-WebRequest -Uri "$base/$zipName" -OutFile $tmpZip -UseBasicParsing

    $expectedLine = Get-Content -LiteralPath $checksums | Where-Object { $_ -match "\s+$([regex]::Escape($zipName))$" } | Select-Object -First 1
    if (-not $expectedLine) {
        throw "校验文件中没有找到 $zipName，已停止。"
    }
    $expected = ($expectedLine -split "\s+")[0].ToLowerInvariant()
    $actual = (Get-FileHash -LiteralPath $tmpZip -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actual -ne $expected) {
        throw "SHA256 校验失败：expected=$expected actual=$actual"
    }

    New-Item -ItemType Directory -Path $versionDir -Force | Out-Null
    Expand-Archive -LiteralPath $tmpZip -DestinationPath $versionDir -Force
    if (-not (Test-Path -LiteralPath $hugoExe)) {
        throw "压缩包中未找到 hugo.exe。"
    }
} finally {
    Remove-Item -LiteralPath $tmpZip -Force -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath $checksums -Force -ErrorAction SilentlyContinue
}

& $hugoExe version
Write-Host ""
Write-Host "已安装到：$hugoExe"
Write-Host "下一步：.\preview.cmd"

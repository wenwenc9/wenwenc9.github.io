<#
.SYNOPSIS
    启动 Hugo 本地预览服务器（含草稿）。
.EXAMPLE
    .\scripts\preview.ps1
    .\scripts\preview.ps1 -Port 1314 -Bind 0.0.0.0
#>
[CmdletBinding()]
param(
    [int]$Port = 1313,
    [string]$Bind = "127.0.0.1"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

$hugo = $null
if ($env:HUGO_BIN) {
    $hugo = $env:HUGO_BIN
} else {
    $systemHugo = Get-Command hugo -ErrorAction SilentlyContinue
    if ($systemHugo) {
        $hugo = $systemHugo.Source
    } else {
        $localHugo = Get-ChildItem -Path (Join-Path $root ".tools/hugo") -Filter "hugo.exe" -Recurse -ErrorAction SilentlyContinue |
            Sort-Object FullName -Descending |
            Select-Object -First 1
        if ($localHugo) {
            $hugo = $localHugo.FullName
        }
    }
}

if (-not $hugo) {
    throw "未找到 Hugo。请安装 Hugo 0.158+ extended，运行 .\scripts\setup.ps1 自动下载，或把 hugo.exe 加入 PATH。"
}

Push-Location $root
try {
    # 把 Hugo 缓存放在工作区内，避免受限环境无法写入用户临时目录。
    $env:HUGO_CACHEDIR = Join-Path $root ".tools/hugo-cache"
    $arguments = @("server", "--bind", $Bind, "--port", "$Port", "--buildDrafts", "--disableFastRender")
    Write-Host "Hugo: $hugo"
    Write-Host "本地地址: http://${Bind}:$Port/"
    & $hugo @arguments
    exit $LASTEXITCODE
} finally {
    Pop-Location
}

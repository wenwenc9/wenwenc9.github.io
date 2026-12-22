<#
.SYNOPSIS
    新建一篇草稿文章，自动生成英文 slug 和 front matter。
.EXAMPLE
    .\scripts\new-post.ps1 -Title "第一次给开源项目提 PR"
    .\scripts\new-post.ps1 -Title "Git 常用命令" -Slug "git-cheatsheet" -Tags "Git,效率"
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateNotNullOrEmpty()]
    [string]$Title,

    [string]$Slug,

    [string[]]$Tags = @("随笔"),

    [datetime]$Date = (Get-Date),

    [switch]$Force
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

if (-not $Slug) {
    $Slug = $Title.ToLowerInvariant() -replace "[^a-z0-9]+", "-"
    $Slug = $Slug.Trim("-")
    if (-not $Slug) {
        $Slug = "post-" + $Date.ToString("yyyyMMdd-HHmm")
    }
}
$Slug = ($Slug.ToLowerInvariant() -replace "[^a-z0-9-]+", "-") -replace "-{2,}", "-"
$Slug = $Slug.Trim("-")
if (-not $Slug) {
    throw "Slug 无效：只能包含英文字母、数字和连字符。"
}

$postsDir = Join-Path $root "content/posts"
$target = Join-Path $postsDir "$Slug.md"
if ((Test-Path -LiteralPath $target) -and -not $Force) {
    throw "文章已存在：$target。如需覆盖请加 -Force。"
}
if (-not (Test-Path -LiteralPath $postsDir)) {
    New-Item -ItemType Directory -Path $postsDir -Force | Out-Null
}

$quotedTitle = $Title.Replace('"', '\"')
# 兼容 PowerShell 数组与命令行里用逗号分隔的写法（如 -Tags "Git,效率"）。
$tagList = @($Tags | ForEach-Object { $_ -split '[,，]' } | ForEach-Object { $_.Trim() } | Where-Object { $_ })
if ($tagList.Count -eq 0) {
    $tagList = @("随笔")
}
$tagLines = ($tagList | ForEach-Object { '  - "' + $_.Replace('"', '\"') + '"' }) -join "`n"
$timestamp = $Date.ToString("yyyy-MM-ddTHH:mm:sszzz")
$content = @"
---
title: "$quotedTitle"
date: $timestamp
lastmod: $timestamp
draft: true
slug: "$Slug"
summary: ""
description: ""
tags:
$tagLines
ShowToc: true
TocOpen: false
hideMeta: false
---

在这里开始写正文。

## 小标题

正文内容……
"@

# 使用 .NET 的 UTF8 无 BOM 写入，兼容 Windows PowerShell 5.1 与 PowerShell 7。
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($target, $content, $utf8NoBom)

Write-Host "已创建：$target"
Write-Host "当前为草稿（draft: true），本地预览可见，推送后不会发布；写完请改为 false。"

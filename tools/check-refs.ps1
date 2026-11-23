$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Output '=== References from index.html ==='
$html = Get-Content -Raw -Encoding UTF8 'index.html'
$refs = [regex]::Matches($html, '(?:src|href)="(?!#|https?:|tel:|mailto:)([^"]+)"') |
    ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
foreach ($r in $refs) {
    if (-not (Test-Path -LiteralPath $r)) { Write-Output "MISSING HTML REF: $r" }
}

Write-Output '=== References from css/style.css ==='
$css = Get-Content -Raw -Encoding UTF8 'css/style.css'
$crefs = [regex]::Matches($css, 'url\(([^)]+)\)') |
    ForEach-Object { $_.Groups[1].Value.Trim('"', "'") } |
    Where-Object { $_ -notmatch '^(data:|https?:)' } | Sort-Object -Unique
foreach ($r in $crefs) {
    if ($r.StartsWith('#')) { Write-Output "SVG FILTER/LOCAL REF: $r"; continue }
    $p = Join-Path 'css' $r
    if (-not (Test-Path -LiteralPath $p)) { Write-Output "MISSING CSS REF: $r" }
}

Write-Output '=== Placeholders in index.html ==='
$stubs = [regex]::Matches($html, '\u0421\u0421\u042B\u041B\u041A\u0410_\u041D\u0410_[^"]+')
Write-Output ("Count: " + $stubs.Count)
$stubs | ForEach-Object { Write-Output ("STUB: " + $_.Value) } | Sort-Object -Unique

Write-Output '=== Unused image files ==='
$imgFiles = Get-ChildItem -Path 'img' -Recurse -File | Where-Object { $_.Extension -match '\.(png|jpg|jpeg|webp|svg)$' }
$allText = $html + $css
foreach ($f in $imgFiles) {
    $rel = $f.FullName.Substring($root.Length + 1) -replace '\\', '/'
    if ($allText -notmatch [regex]::Escape($rel)) { Write-Output "UNUSED IMG: $rel" }
}

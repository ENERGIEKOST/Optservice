# Проверка: попадает ли маркер города внутрь контура своего региона
$ErrorActionPreference = 'Stop'
$html = Get-Content (Join-Path $PSScriptRoot '..\index.html') -Encoding UTF8

# (строка в файле, имя региона, x маркера, y маркера)
$tests = @(
    @(469, 'kher (Херсонская)', 463.2, 600.1),
    @(476, 'zap (Запорожская)', 493.2, 546.8),
    @(483, 'dpr (ДНР)',         621.1, 458.9),
    @(490, 'lpr (ЛНР)',         700.0, 411.9)
)

foreach ($t in $tests) {
    $line = $html[$t[0] - 1]
    if ($line -match 'd="([^"]+)"') { $d = $Matches[1] } else { Write-Output "REGION $($t[1]): path не найден"; continue }

    $ms = [regex]::Matches($d, '(-?\d+\.?\d*),(-?\d+\.?\d*)')
    $pts = @()
    foreach ($m in $ms) { $pts += , [double[]]@([double]$m.Groups[1].Value, [double]$m.Groups[2].Value) }

    $xs = $pts | ForEach-Object { $_[0] }
    $ys = $pts | ForEach-Object { $_[1] }
    $minX = ($xs | Measure-Object -Minimum).Minimum
    $maxX = ($xs | Measure-Object -Maximum).Maximum
    $minY = ($ys | Measure-Object -Minimum).Minimum
    $maxY = ($ys | Measure-Object -Maximum).Maximum
    Write-Output ("REGION {0}: точек={1}, bbox x[{2}..{3}] y[{4}..{5}]" -f $t[1], $pts.Count, $minX, $maxX, $minY, $maxY)

    $px = $t[2]; $py = $t[3]
    $inside = $false
    $j = $pts.Count - 1
    for ($i = 0; $i -lt $pts.Count; $i++) {
        $xi = $pts[$i][0]; $yi = $pts[$i][1]
        $xj = $pts[$j][0]; $yj = $pts[$j][1]
        if ((($yi -gt $py) -ne ($yj -gt $py)) -and
            ($px -lt ($xj - $xi) * ($py - $yi) / ($yj - $yi) + $xi)) { $inside = -not $inside }
        $j = $i
    }
    $inBox = ($px -ge $minX -and $px -le $maxX -and $py -ge $minY -and $py -le $maxY)
    Write-Output ("  маркер ({0}; {1}): внутри контура = {2}, внутри bbox = {3}" -f $px, $py, $inside, $inBox)
}

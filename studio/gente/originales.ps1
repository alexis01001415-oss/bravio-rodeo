# Desde PowerShell, descarga los siete modelos y sus texturas difusas.
$ErrorActionPreference = 'Stop'
$version = '0943055db6ec570bcef9f2c8b41c9e5467c808f9'
$source = "https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/$version/Assets/Avatars"
$figures = @{
    Male_Adult_07 = 'm013'
    Male_Adult_08 = 'm014'
    Female_Adult_17 = 'f006'
    Male_Adult_06 = 'm011'
    Female_Adult_01 = 'f001'
    Female_Adult_02 = 'f002'
    Male_Child_01 = 'cm001'
}
$work = Join-Path $PSScriptRoot '../../tmp/gente'
foreach ($figure in $figures.Keys) {
    $folder = Join-Path $work $figure
    New-Item -ItemType Directory -Path $folder -Force | Out-Null
    $texture = $figures[$figure]
    $files = @("Export/$figure.fbx", "Textures/${texture}_body_color.tga",
        "Textures/${texture}_head_color.tga")
    $group = 'Children'
    if ($figure -like '*_Adult_*') {
        $group = 'Adults'
        $files += "Textures/${texture}_opacity_color.tga"
    }
    foreach ($file in $files) {
        $local = Join-Path $folder (Split-Path $file -Leaf)
        if (-not (Test-Path -LiteralPath $local)) {
            Invoke-WebRequest -UseBasicParsing -Uri "$source/$group/$figure/$file" -OutFile $local
        }
    }
}

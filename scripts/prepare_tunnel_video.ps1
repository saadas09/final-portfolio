# Regenerate scroll-friendly derivatives; preserve the supplied source file.
param([string]$SourceVideo)
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
if (-not $SourceVideo) {
  $candidates = @(Get-ChildItem -LiteralPath $projectRoot -Filter 'Camera_gliding*.mp4' -File)
  if ($candidates.Count -ne 1) { throw 'Pass -SourceVideo with the path to the architectural tunnel source.' }
  $SourceVideo = $candidates[0].FullName
}
$sourcePath = (Resolve-Path -LiteralPath $SourceVideo).Path
$videoDirectory = Join-Path $projectRoot 'public/videos'
New-Item -ItemType Directory -Force -Path $videoDirectory | Out-Null
$desktopVideo = Join-Path $videoDirectory 'architectural-tunnel.mp4'
$mobileVideo = Join-Path $videoDirectory 'architectural-tunnel-mobile.mp4'
$posterImage = Join-Path $videoDirectory 'architectural-tunnel-poster.webp'
# The opening 2.75 seconds contain another laptop. Keep only the interior tunnel.
# All-intra H.264 allows frame-accurate seeking without decoding long GOPs.
& ffmpeg -hide_banner -loglevel warning -ss 2.75 -i $sourcePath -t 5.08 -an -vf 'scale=1280:-2,eq=saturation=0.12' -r 24 -c:v libx264 -preset medium -crf 25 -g 1 -pix_fmt yuv420p -movflags +faststart $desktopVideo -y
if ($LASTEXITCODE -ne 0) { throw 'Desktop tunnel encoding failed.' }
& ffmpeg -hide_banner -loglevel error -i $desktopVideo -an -vf 'scale=768:-2' -c:v libx264 -preset medium -crf 26 -g 1 -pix_fmt yuv420p -movflags +faststart $mobileVideo -y
if ($LASTEXITCODE -ne 0) { throw 'Mobile tunnel encoding failed.' }
& ffmpeg -hide_banner -loglevel error -ss 0 -i $desktopVideo -frames:v 1 -c:v libwebp -quality 85 $posterImage -y
if ($LASTEXITCODE -ne 0) { throw 'Tunnel poster encoding failed.' }
Get-ChildItem -LiteralPath $videoDirectory -Filter 'architectural*' | Select-Object Name,Length

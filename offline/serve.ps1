# The same as serve.mjs for a Windows PC without Node.js: a very small web server that only this computer can reach. Nothing gets installed.
param([switch]$Quiet)
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$open = @((Join-Path $root 'play'), (Join-Path $root 'public')) | ForEach-Object { $_ + '\' }
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json'; '.webp' = 'image/webp'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.svg' = 'image/svg+xml'; '.woff2' = 'font/woff2'; '.mp3' = 'audio/mpeg' }
if (-not (Test-Path (Join-Path $root 'play\index.html'))) { Write-Host 'The folder "play" is missing. Please download the whole project again.'; exit 1 }
$server = $null
foreach ($port in 8123..8142) {
  $try = New-Object System.Net.HttpListener; $try.Prefixes.Add("http://localhost:$port/")
  try { $try.Start(); $server = $try; break } catch { $try.Close() }
}
if (-not $server) { Write-Host 'No free port between 8123 and 8142.'; exit 1 }
$at = "http://localhost:$port/play/"
Write-Host "`n  Aetas Imperio is running at $at`n`n  Keep this window open while you play. Close it to stop.`n"
if (-not $Quiet) { Start-Process $at }
while ($server.IsListening) {
  $c = $server.GetContext(); $res = $c.Response
  try {
    $p = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath)
    if ($p -eq '/' -or $p -eq '/play') { $res.Redirect('/play/'); continue }
    if ($p.EndsWith('/')) { $p += 'index.html' }
    $f = [IO.Path]::GetFullPath((Join-Path $root $p.TrimStart('/').Replace('/', '\')))
    $ok = $false; foreach ($d in $open) { if ($f.StartsWith($d, [StringComparison]::OrdinalIgnoreCase)) { $ok = $true } }
    if (-not $ok -or -not [IO.File]::Exists($f)) { $res.StatusCode = 404; continue }
    $b = [IO.File]::ReadAllBytes($f); $t = $types[[IO.Path]::GetExtension($f).ToLower()]; if (-not $t) { $t = 'application/octet-stream' }
    $res.ContentType = $t; $res.Headers.Add('Cache-Control', 'no-cache'); $res.ContentLength64 = $b.Length
    if ($c.Request.HttpMethod -ne 'HEAD') { $res.OutputStream.Write($b, 0, $b.Length) }
  } catch { } finally { try { $res.Close() } catch { } }
}

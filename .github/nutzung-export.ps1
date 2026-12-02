# GFL Nutzerverhalten: läuft täglich auf GitHub (Workflow .github/workflows/nutzung.yml), nicht auf dem PC.
# Liest alle Spielstände aus Supabase und schreibt nutzung.dat, verschlüsselt mit AES-256 + HMAC (Schlüssel per PBKDF2).
# Geheimnisse kommen nur aus den GitHub-Secrets: SUPABASE_SECRET_KEY und NUTZUNG_KEY. Im Code steht keins.
# Die Verwaltung auf der Website entschlüsselt die Datei im Browser mit demselben NUTZUNG_KEY.
$ErrorActionPreference = 'Stop'
$web = Split-Path -Parent $PSScriptRoot
$key = "$env:SUPABASE_SECRET_KEY".Trim(); $pass = "$env:NUTZUNG_KEY".Trim()
if ($key -notlike 'sb_secret_*') { throw 'Secret SUPABASE_SECRET_KEY fehlt oder ist ungültig.' }
if ($pass.Length -lt 16) { throw 'Secret NUTZUNG_KEY fehlt.' }

$H = @{ apikey = $key }; $base = 'https://vrcofsvkwnauopitufbi.supabase.co/rest/v1/'
$rows = @(Invoke-RestMethod -UserAgent 'gfl-nutzung/1.0' -Uri ($base + 'players?select=name,state,updated_at') -Headers $H | ForEach-Object { $_ })
$trs = @(Invoke-RestMethod -UserAgent 'gfl-nutzung/1.0' -Uri ($base + 'transfers?select=from_name,to_name,amount,created_at&order=created_at.desc&limit=40') -Headers $H | ForEach-Object { $_ })
function Iso($v) { if ($v -is [datetime]) { $v.ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ss.fffZ') } else { $v } }

# Namen der Shop-Artikel aus bereich.js (id -> Name)
$NM = @{}; $js = [IO.File]::ReadAllText((Join-Path $web 'bereich.js'))
foreach ($m in [regex]::Matches($js, "\{id:'([^']+)',n:'([^']+)'")) { if (-not $NM.ContainsKey($m.Groups[1].Value)) { $NM[$m.Groups[1].Value] = $m.Groups[2].Value } }
function Nm($ids) { @($ids | Where-Object { $_ } | ForEach-Object { if ($NM.ContainsKey("$_")) { $NM["$_"] } else { "$_" } }) }

# Alle Fahrer der Liga (aus daten.json), damit man sieht, wer sich nie angemeldet hat
$dat = [IO.File]::ReadAllText((Join-Path $web 'daten.json')) | ConvertFrom-Json
$liga = @(); foreach ($s in $dat.seasons) { foreach ($d in $s.drivers) { if ($d.name -and $liga -notcontains $d.name) { $liga += $d.name } } }

$drv = @(); $feed = @(); $seen = @{}
foreach ($r in $rows) {
  $s = $r.state; $seen[$r.name] = 1
  $o = [ordered]@{ n = $r.name; login = $true; upd = (Iso $r.updated_at) }
  if ($s) {
    $o.cash = [math]::Round([double]$s.cash)
    # Immer echte Listen speichern (eine Liste mit nur einem Eintrag würde sonst zu Text)
    $o.houses = @(); $o.cars = @(); $o.watches = @(); $o.extras = @(); $o.house = $null
    if ($s.life) { $o.houses = @(Nm $s.life.houses); $o.cars = @(Nm $s.life.cars); $o.watches = @(Nm $s.life.watches); $o.extras = @(Nm $s.life.extras); if ($s.life.house) { $o.house = @(Nm $s.life.house)[0] } }
    $o.hold = @(); if ($s.hold) { foreach ($p in $s.hold.PSObject.Properties) { if ($p.Value.n -gt 0) { $o.hold += [ordered]@{ tk = $p.Name; n = $p.Value.n } } } }
    $o.gold = if ($s.gold) { [int]$s.gold.n } else { 0 }
    $bl = @($s.bets | Where-Object { $_ }); $o.bets = $bl.Count; $o.betsOpen = @($bl | Where-Object { -not $_.st }).Count
    if ($s.use) { $o.use = $s.use }
    $o.led = @($s.ledger | Where-Object { $_ } | Select-Object -First 10 | ForEach-Object { [ordered]@{ l = $_.l; v = [math]::Round([double]$_.v); at = $_.at } })
    foreach ($l in @($s.ledger | Where-Object { $_ } | Select-Object -First 25)) { if ($l.at) { $feed += [ordered]@{ n = $r.name; l = $l.l; v = [math]::Round([double]$l.v); at = [int64]$l.at } } }
  }
  $drv += $o
}
foreach ($n in $liga) { if (-not $seen.ContainsKey($n)) { $drv += [ordered]@{ n = $n; login = $false } } }
$feed = @($feed | Sort-Object { $_.at } -Descending | Select-Object -First 60)
$data = [ordered]@{ drivers = $drv; feed = $feed; transfers = @($trs | ForEach-Object { [ordered]@{ f = $_.from_name; t = $_.to_name; v = [double]$_.amount; at = (Iso $_.created_at) } }) }
$json = $data | ConvertTo-Json -Depth 8 -Compress

# Nur neu schreiben, wenn sich etwas geändert hat (Prüfsumme mit Schlüssel, verrät nichts über die Daten)
$hash = (([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($json + $pass))) | ForEach-Object { $_.ToString('x2') }) -join ''
$df = Join-Path $web 'nutzung.dat'
if (Test-Path $df) { try { $old = [IO.File]::ReadAllText($df) | ConvertFrom-Json; if ($old.h -eq $hash) { Write-Host 'Keine Änderung.'; exit 0 } } catch {} }
$data.t = [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ'); $json = $data | ConvertTo-Json -Depth 8 -Compress

# Verschlüsseln: PBKDF2-SHA256 -> AES-256-CBC + HMAC-SHA256
$rng = [Security.Cryptography.RandomNumberGenerator]::Create(); $salt = New-Object byte[] 16; $iv = New-Object byte[] 16; $rng.GetBytes($salt); $rng.GetBytes($iv)
$it = 150000; $kdf = New-Object Security.Cryptography.Rfc2898DeriveBytes($pass, $salt, $it, [Security.Cryptography.HashAlgorithmName]::SHA256)
$k = $kdf.GetBytes(64); $ek = [byte[]]$k[0..31]; $mk = [byte[]]$k[32..63]
$aes = [Security.Cryptography.Aes]::Create(); $aes.Mode = 'CBC'; $aes.Padding = 'PKCS7'; $aes.Key = $ek; $aes.IV = $iv
$pt = [Text.Encoding]::UTF8.GetBytes($json); $ct = $aes.CreateEncryptor().TransformFinalBlock($pt, 0, $pt.Length)
$hm = New-Object Security.Cryptography.HMACSHA256 -ArgumentList (, $mk); $mac = $hm.ComputeHash([byte[]]($iv + $ct))
$out = [ordered]@{ v = 1; n = $it; s = [Convert]::ToBase64String($salt); i = [Convert]::ToBase64String($iv); c = [Convert]::ToBase64String($ct); m = [Convert]::ToBase64String($mac); h = $hash }
[IO.File]::WriteAllText($df, ($out | ConvertTo-Json -Compress), (New-Object Text.UTF8Encoding($false)))
Write-Host "nutzung.dat aktualisiert ($($drv.Count) Fahrer)."

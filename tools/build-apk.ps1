# Gera o APK Android do Vencerpg (pacote com.vencerpg.app, instala ao lado do Dojo) a partir dos arquivos web.
# Uso:  powershell -ExecutionPolicy Bypass -File tools\build-apk.ps1
# Requer: JDK 17 (%LOCALAPPDATA%\jdk-17) e Android SDK (build-tools 34.0.0, android-34).
$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$sdk  = "$env:LOCALAPPDATA\Android\Sdk"
$bt   = "$sdk\build-tools\34.0.0"
$androidJar = "$sdk\platforms\android-34\android.jar"
$jdk  = "$env:LOCALAPPDATA\jdk-17"
$env:JAVA_HOME = $jdk
$env:PATH = "$jdk\bin;$env:PATH"

$proj = "$root\android-project"
$bld  = "$proj\build"
$tmp  = "$bld\tmp"
$out  = "$root\downloads\Vencerpg-Android.apk"

if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
New-Item -ItemType Directory -Force "$tmp\gen", "$tmp\classes", "$tmp\assets\www", "$tmp\dex" | Out-Null

# 1) Arquivos web -> assets/www (sem a pasta downloads, ferramentas ou projeto Android)
Copy-Item "$root\index.html", "$root\dojo.html", "$root\manifest.json", "$root\sw.js", "$root\CREDITOS.md", "$root\CREDITOS-LPC.md" "$tmp\assets\www\"
foreach ($d in "css", "js", "vendor", "assets") { Copy-Item -Recurse "$root\$d" "$tmp\assets\www\$d" }

# 2) Recursos + manifesto
& "$bt\aapt2.exe" compile --dir "$proj\src\main\res" -o "$tmp\compiled_res.zip"
if ($LASTEXITCODE) { throw "aapt2 compile falhou" }
& "$bt\aapt2.exe" link -o "$tmp\unaligned.apk" -I $androidJar --manifest "$proj\src\main\AndroidManifest.xml" `
  --java "$tmp\gen" "$tmp\compiled_res.zip" --auto-add-overlay --rename-manifest-package com.vencerpg.app
if ($LASTEXITCODE) { throw "aapt2 link falhou" }

# 3) Java -> .class -> classes.dex
$java = Get-ChildItem "$proj\src\main\java" -Recurse -Filter *.java | ForEach-Object FullName
$rjava = Get-ChildItem "$tmp\gen" -Recurse -Filter *.java | ForEach-Object FullName
& "$jdk\bin\javac.exe" -source 8 -target 8 -nowarn -classpath $androidJar -d "$tmp\classes" @($java + $rjava)
if ($LASTEXITCODE) { throw "javac falhou" }
$classes = Get-ChildItem "$tmp\classes" -Recurse -Filter *.class | ForEach-Object FullName
& "$bt\d8.bat" --release --lib $androidJar --min-api 24 --output "$tmp\dex" @classes
if ($LASTEXITCODE) { throw "d8 falhou" }

# 4) Junta classes.dex e os assets no APK (caminhos com "/" — o aapt2 no Windows grava "\")
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open("$tmp\unaligned.apk", "Update")
[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, "$tmp\dex\classes.dex", "classes.dex") | Out-Null
$base = (Resolve-Path "$tmp\assets").Path
Get-ChildItem "$tmp\assets" -Recurse -File | ForEach-Object {
  $rel = "assets/" + $_.FullName.Substring($base.Length + 1).Replace("\", "/")
  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $rel) | Out-Null
}
$zip.Dispose()

# 5) Alinha e assina (mesma keystore das versões anteriores, para atualizar por cima)
& "$bt\zipalign.exe" -f -p 4 "$tmp\unaligned.apk" "$tmp\aligned.apk"
if ($LASTEXITCODE) { throw "zipalign falhou" }
New-Item -ItemType Directory -Force "$root\downloads" | Out-Null
& "$bt\apksigner.bat" sign --ks "$bld\dojo-release.keystore" --ks-pass pass:dojomemoria --key-pass pass:dojomemoria --out $out "$tmp\aligned.apk"
if ($LASTEXITCODE) { throw "apksigner falhou" }
& "$bt\apksigner.bat" verify $out
if ($LASTEXITCODE) { throw "verificação da assinatura falhou" }

Remove-Item -Recurse -Force $tmp
Remove-Item -Force "$out.idsig" -ErrorAction SilentlyContinue
"APK gerado: $out ({0:N0} KB)" -f ((Get-Item $out).Length / 1KB)

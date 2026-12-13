$ErrorActionPreference="Stop"
Set-Location (Split-Path $PSScriptRoot)
$env:Path=(Split-Path (Get-Command jpackage).Source)+';'+$env:Path
function Invoke-StudioBuild([string]$Tool,[string[]]$Parameters) {
 & $Tool @Parameters
 if ($LASTEXITCODE -ne 0){throw "$Tool failed"}
}
Invoke-StudioBuild node @('scripts/build.mjs')
$base="build/win-"+[guid]::NewGuid().ToString("N")
New-Item -Type Directory "$base/input","$base/classes" | Out-Null
Copy-Item dist/Symphonix-Studio.html "$base/input/"
Invoke-StudioBuild javac @('-d',"$base/classes",'windows/Studio.java')
Invoke-StudioBuild jar @('--create','--file',"$base/input/studio.jar",'--main-class','Studio','-C',"$base/classes",'.')
$tempOutput=Join-Path ([IO.Path]::GetTempPath()) ('symphonix-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tempOutput | Out-Null
Invoke-StudioBuild jpackage @('--type','app-image','--dest',$tempOutput,'--name','Symphonix','--input',"$base/input",'--main-jar','studio.jar','--main-class','Studio','--icon','dist/app.ico','--add-modules','java.base')
Copy-Item -LiteralPath "$tempOutput/Symphonix" -Destination "$base/Symphonix" -Recurse
Copy-Item windows/Install.ps1 "$base/Symphonix/"
Copy-Item windows/README.txt "$base/Symphonix/"
Write-Output "$base/Symphonix"

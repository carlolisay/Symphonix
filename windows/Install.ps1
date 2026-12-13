# Optional per-user install. File paths remain fixed between updates.
$ErrorActionPreference='Stop'
$dest=Join-Path $env:LOCALAPPDATA 'Programs/Symphonix-Portable'
if(Test-Path $dest){throw "Existing install found. Export your projects before replacing it."}
New-Item -Type Directory -Path $dest | Out-Null
Copy-Item "$PSScriptRoot/*" -Destination $dest -Recurse
$shell=New-Object -ComObject WScript.Shell
$link=$shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Programs')) 'Symphonix Studio.lnk'))
$link.TargetPath=Join-Path $dest 'Symphonix.exe'
$link.WorkingDirectory=$dest
$link.Save()

/** Escape a string for use inside a PowerShell single-quoted literal. */
export function psSingleQuote(value: string): string {
	return `'${value.replace(/'/g, "''")}'`;
}

export const LIST_PROFILES_FROM_SCRIPTING_DLL = (dllPath: string): string => `
$ErrorActionPreference = 'Stop'
$dll = ${psSingleQuote(dllPath)}
if (-not (Test-Path -LiteralPath $dll)) { exit 3 }
Add-Type -LiteralPath $dll
$asm = [AppDomain]::CurrentDomain.GetAssemblies() | Where-Object { $_.GetName().Name -eq 'DisplayFusionScripting' } | Select-Object -First 1
if (-not $asm) { exit 4 }
$type = $asm.GetType('BFS.DisplayFusion')
if (-not $type) { exit 5 }
$method = $type.GetMethod('GetMonitorProfiles')
if (-not $method) { exit 6 }
$target = $null
if (-not $method.IsStatic) {
  $target = [Activator]::CreateInstance($type)
}
$profiles = $method.Invoke($target, @())
@($profiles) | ConvertTo-Json -Compress
`.trim();

export const DISCOVER_INSTALL_DIRS = `
$ErrorActionPreference = 'SilentlyContinue'
$dirs = New-Object System.Collections.Generic.List[string]
$roots = @(
  'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
  'HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall'
)
foreach ($root in $roots) {
  if (-not (Test-Path $root)) { continue }
  Get-ChildItem $root | ForEach-Object {
    $item = Get-ItemProperty $_.PSPath
    if ($item.DisplayName -like 'DisplayFusion*' -and $item.InstallLocation) {
      $dirs.Add([string]$item.InstallLocation)
    }
  }
}
if ($env:ProgramFiles) { $dirs.Add((Join-Path $env:ProgramFiles 'DisplayFusion')) }
$programFilesX86 = \${env:ProgramFiles(x86)}
if ($programFilesX86) { $dirs.Add((Join-Path $programFilesX86 'DisplayFusion')) }
$dirs | Where-Object { $_ } | Select-Object -Unique | ConvertTo-Json -Compress
`.trim();

export const LIST_PROFILES_FROM_REGISTRY = `
$ErrorActionPreference = 'SilentlyContinue'
$names = New-Object System.Collections.Generic.List[string]
$roots = @(
  'HKCU:\\Software\\Binary Fortress Software\\DisplayFusion\\MonitorConfig',
  'HKCU:\\Software\\Binary Fortress Software\\DisplayFusion\\MonitorProfiles'
)
foreach ($root in $roots) {
  if (-not (Test-Path $root)) { continue }
  Get-ChildItem $root | ForEach-Object {
    $item = Get-ItemProperty $_.PSPath
    foreach ($field in @('Name', 'ProfileName')) {
      $value = $item.$field
      if ($value) { $names.Add([string]$value) }
    }
  }
}
@($names) | ConvertTo-Json -Compress
`.trim();

export const IS_DISPLAYFUSION_RUNNING = `
$running = Get-Process -Name 'DisplayFusion' -ErrorAction SilentlyContinue
if ($running) { 'true' } else { 'false' }
`.trim();

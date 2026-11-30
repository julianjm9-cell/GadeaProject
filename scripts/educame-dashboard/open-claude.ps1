param([switch]$CheckOnly, [switch]$InitialHandoff)

$ErrorActionPreference = 'Stop'
$command = Get-Command claude.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
$candidates = @(
    $command.Source
    (Join-Path $env:USERPROFILE '.local\bin\claude.exe')
    (Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\claude.exe')
    (Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Packages\Anthropic.ClaudeCode_Microsoft.Winget.Source_8wekyb3d8bbwe\claude.exe')
)
$binary = $candidates | Where-Object { $_ -and (Test-Path -LiteralPath $_ -PathType Leaf) } | Select-Object -First 1
if (-not $binary) { exit 2 }
if (-not (Get-Command git.exe -ErrorAction SilentlyContinue)) { exit 3 }
if ($CheckOnly) { & $binary --version; exit $LASTEXITCODE }

# The official client receives its own interactive console and login.
$arguments = @('--worktree')
if ($InitialHandoff) {
    $arguments += 'educame-alta'
    $arguments += '"Recoge el relevo alta-claude de Educame. Ejecuta git fetch origin y lee git show origin/main:docs/relevos/alta-claude.md. Sigue ese encargo y publica la respuesta en su rama de GitHub para que LA TERRAZA pueda recogerla."'
}
Start-Process -FilePath $binary -ArgumentList $arguments -WorkingDirectory (Get-Location).Path -WindowStyle Normal

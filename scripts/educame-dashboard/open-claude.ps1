param([switch]$CheckOnly, [switch]$InitialHandoff, [switch]$RunHere, [switch]$LoginOnly)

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

# Prefer the system Git for Windows when the panel inherited Codex's bundled Git.
$gitDirectory = Join-Path $env:ProgramFiles 'Git\cmd'
$gitBash = Join-Path $env:ProgramFiles 'Git\bin\bash.exe'
if (Test-Path -LiteralPath (Join-Path $gitDirectory 'git.exe') -PathType Leaf) {
    $env:PATH = $gitDirectory + ';' + $env:PATH
    if (-not $env:CLAUDE_CODE_GIT_BASH_PATH -and (Test-Path -LiteralPath $gitBash -PathType Leaf)) {
        $env:CLAUDE_CODE_GIT_BASH_PATH = $gitBash
    }
}
if (-not (Get-Command git.exe -ErrorAction SilentlyContinue)) { exit 3 }
if ($CheckOnly) { & $binary --version; exit $LASTEXITCODE }

$terminalArguments = @('-NoProfile', '-NoExit', '-ExecutionPolicy', 'RemoteSigned', '-File', ('"' + $PSCommandPath + '"'), '-RunHere')
if ($InitialHandoff) { $terminalArguments += '-InitialHandoff' }
if ($LoginOnly) { $terminalArguments += '-LoginOnly' }
if (-not $RunHere) {
    Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList $terminalArguments -WorkingDirectory (Get-Location).Path -WindowStyle Normal
    return
}

# Authentication runs inside Anthropic's client in the visible terminal.
$status = & $binary auth status --json | ConvertFrom-Json
if (-not $status.loggedIn) {
    & $binary auth login --claudeai
    if ($LASTEXITCODE -ne 0) {
        Write-Host 'Vuelve a abrir Claude Code desde LA TERRAZA para continuar cuando tengas la sesion lista.'
        return
    }
}

if ($LoginOnly) {
    Write-Host 'Vuelve a LA TERRAZA y pulsa Comprobar sesion. Puedes cerrar esta ventana.'
    return
}

$arguments = @('--worktree')
$settingsDirectory = Join-Path (Get-Location).Path '.educame-agents'
New-Item -ItemType Directory -Force -Path $settingsDirectory | Out-Null
$collector = Join-Path $PSScriptRoot 'claude-statusline.mjs'
$usageFile = Join-Path $settingsDirectory 'claude-rate-limits.json'
$settingsFile = Join-Path $settingsDirectory 'claude-session-settings.json'
$nodePath = (Get-Command node.exe -CommandType Application | Select-Object -First 1).Source
$commandLine = '"' + $nodePath.Replace('\', '/') + '" "' + $collector.Replace('\', '/') + '" "' + $usageFile.Replace('\', '/') + '"'
@{statusLine=@{type='command';command=$commandLine}} | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $settingsFile -Encoding UTF8
$arguments += @('--settings', $settingsFile)
if ($InitialHandoff) {
    $arguments += 'educame-alta'
    $arguments += 'Recoge el relevo alta-claude de Educame. Ejecuta git fetch origin y lee git show origin/main:docs/relevos/alta-claude.md. Sigue ese encargo y publica la respuesta en su rama de GitHub para que LA TERRAZA pueda recogerla.'
}
& $binary @arguments

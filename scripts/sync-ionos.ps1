#!/usr/bin/env pwsh

$ErrorActionPreference = 'Stop'

$workspace = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$winScpCom = 'D:\PortableApps\PortableApps\WinSCPPortable\App\winscp\WinSCP.com'
$winScpIni = 'D:\PortableApps\PortableApps\WinSCPPortable\Data\settings\winscp.ini'
$sessionName = 'cicd CA'

if ($env:USERNAME -ne 'sunil') {
	throw 'Only the sunil Windows account can run this publish script.'
}

if (-not (Test-Path -LiteralPath $winScpCom -PathType Leaf)) {
	throw "WinSCP console executable not found: $winScpCom"
}

$commandsFile = Join-Path ([System.IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString() + '.txt')
$originalLocation = Get-Location

try {
	Set-Location -LiteralPath $workspace

	$commands = @(
		"open `"$sessionName`""
		"synchronize remote `"$(Join-Path $workspace 'CA\css')`" `"CA/css`""
		"synchronize remote `"$(Join-Path $workspace 'CA\js')`" `"CA/js`""
		"put -nopreservetime `"$(Join-Path $workspace 'CA\index.html')`" `"CA/`""
		"put -nopreservetime `"$(Join-Path $workspace 'CA\editor.html')`" `"CA/`""
		"synchronize remote `"$(Join-Path $workspace 'jsinc\ck-inc')`" `"jsinc/ck-inc`""
		'exit'
	)
	Set-Content -LiteralPath $commandsFile -Value $commands -Encoding UTF8

	& $winScpCom "/ini=$winScpIni" "/script=$commandsFile"
	if ($LASTEXITCODE -ne 0) {
		throw "WinSCP publish failed with exit code $LASTEXITCODE"
	}
}
finally {
	try {
		if (Test-Path -LiteralPath $commandsFile) {
			Remove-Item -LiteralPath $commandsFile -Force
		}
	}
	finally {
		Set-Location -LiteralPath $originalLocation.Path
	}
}

$browse = Read-Host 'Publish complete. Browse to https://www.chickenkatsu.co.uk/apps/CA/? (y/n)'
if ($browse -match '^(y|yes)$') {
	Start-Process 'https://www.chickenkatsu.co.uk/apps/CA/'
}

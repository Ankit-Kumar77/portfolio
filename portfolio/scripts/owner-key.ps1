# Run from PowerShell under the Windows account that manages the site.
param([ValidateSet('Copy','Provision')][string]$Action='Copy')
$ErrorActionPreference='Stop'
$folder=Join-Path $env:LOCALAPPDATA 'helloankit-portfolio'
$file=Join-Path $folder 'owner.dpapi'
if (!(Test-Path -LiteralPath $file)) {
    if ($Action -ne 'Provision') { throw 'This Windows account has no saved owner key.' }
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    $bytes=New-Object byte[] 32
    $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    $secret=ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force
    [Array]::Clear($bytes,0,$bytes.Length)
    $secret | ConvertFrom-SecureString | Out-File -FilePath $file -NoClobber -Encoding ascii
}
$secret=Get-Content -LiteralPath $file | ConvertTo-SecureString
$credential=New-Object System.Management.Automation.PSCredential('owner',$secret)
if ($Action -eq 'Copy') {
    Set-Clipboard -Value $credential.GetNetworkCredential().Password
    Write-Output 'Owner key copied. Save it in your password manager, then clear the clipboard.'
} else {
    Push-Location (Join-Path $PSScriptRoot '..')
    try {
        $credential.GetNetworkCredential().Password | & .\node_modules\node\bin\node.exe .\node_modules\wrangler\bin\wrangler.js secret put ADMIN_KEY --name helloankit-portfolio
        if ($LASTEXITCODE -ne 0) { throw 'Wrangler could not upload the owner key.' }
    } finally { Pop-Location }
}

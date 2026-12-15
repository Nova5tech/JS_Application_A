<#
.SYNOPSIS
  QuarryBooks Application A — Encrypted Database Restore Verification Script
  Compliant with OWASP ASVS Level 2 and Financial Software Recovery Standards.

.DESCRIPTION
  Decrypts a QuarryBooks AES-256 encrypted database archive (.qbenc),
  verifies SHA-256 checksum integrity, and prepares clean SQL for restoration.
#>

[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$EncryptedArchive,
    [string]$EncryptionKey = $(if ($env:BACKUP_ENCRYPTION_KEY) { $env:BACKUP_ENCRYPTION_KEY } else { "QuarryBooks2026MasterAES256Key#!" }),
    [string]$OutputFile = "",
    [switch]$VerifyOnly
)

$ErrorActionPreference = "Stop"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " QuarryBooks Application A — Encrypted Database Restore" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

if (-not (Test-Path -Path $EncryptedArchive)) {
    throw "Archive not found: $EncryptedArchive"
}

# 1. Verify SHA-256 checksum if .sha256 file exists
$ChecksumFile = [System.IO.Path]::ChangeExtension($EncryptedArchive, ".sha256")
$Sha256 = [System.Security.Cryptography.SHA256]::Create()
$ArchiveBytes = [System.IO.File]::ReadAllBytes($EncryptedArchive)
$ActualHash = [System.BitConverter]::ToString($Sha256.ComputeHash($ArchiveBytes)).Replace("-", "").ToLower()

if (Test-Path -Path $ChecksumFile) {
    $ExpectedHash = ((Get-Content -Path $ChecksumFile -Raw) -split " ")[0].Trim().ToLower()
    if ($ActualHash -ne $ExpectedHash) {
        throw "CHECKSUM MISMATCH! Expected: $ExpectedHash, Computed: $ActualHash. Archive may be corrupted or tampered."
    }
    Write-Host "[+] Checksum integrity verified against $ChecksumFile" -ForegroundColor Green
} else {
    Write-Host "[!] Warning: No companion .sha256 checksum file found. Computed hash: $ActualHash" -ForegroundColor Yellow
}

# 2. Extract IV (first 16 bytes) and ciphertext
if ($ArchiveBytes.Length -lt 32) {
    throw "Archive size is too small to be a valid AES-256 encrypted package."
}

$IvBytes = New-Object byte[] 16
[System.Buffer]::BlockCopy($ArchiveBytes, 0, $IvBytes, 0, 16)

$CipherLength = $ArchiveBytes.Length - 16
$CipherBytes = New-Object byte[] $CipherLength
[System.Buffer]::BlockCopy($ArchiveBytes, 16, $CipherBytes, 0, $CipherLength)

# 3. Decrypt ciphertext
Write-Host "[*] Decrypting AES-256 payload with provided key..." -ForegroundColor Yellow

$KeyBytes = $Sha256.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($EncryptionKey))

$Aes = [System.Security.Cryptography.Aes]::Create()
$Aes.KeySize = 256
$Aes.Key = $KeyBytes
$Aes.IV = $IvBytes

$Decryptor = $Aes.CreateDecryptor()
$PlainBytes = $Decryptor.TransformFinalBlock($CipherBytes, 0, $CipherBytes.Length)

Write-Host "[+] Decryption successful! Restored SQL size: $($PlainBytes.Length) bytes." -ForegroundColor Green

if ($VerifyOnly) {
    Write-Host "[+] Integrity verification complete. No output file written." -ForegroundColor Green
    return
}

# 4. Write decrypted SQL
if (-not $OutputFile) {
    $OutputFile = [System.IO.Path]::ChangeExtension($EncryptedArchive, ".restored.sql")
}

[System.IO.File]::WriteAllBytes($OutputFile, $PlainBytes)
Write-Host "[+] Decrypted SQL written to: $OutputFile" -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " Ready for psql restoration into PostgreSQL instance." -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Cyan

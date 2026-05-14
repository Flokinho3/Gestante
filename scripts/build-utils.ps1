param(
    [string]$SourcePng,
    [string]$OutputIco,
    [string]$TargetExe,
    [string]$ShortcutName = "GestanteSaude",
    [string]$IconPath
)

function Convert-PngToIco {
    param([string]$png, [string]$ico)

    Add-Type -AssemblyName System.Drawing

    $img = [System.Drawing.Image]::FromFile($png)
    $sizes = @(16, 32, 48, 64, 128, 256)

    $stream = [System.IO.File]::Open($ico, [System.IO.FileMode]::Create)
    $writer = [System.IO.BinaryWriter]::new($stream)

    # ICO header
    $writer.Write([UInt16]0)      # reserved
    $writer.Write([UInt16]1)      # ICO type
    $writer.Write([UInt16]$sizes.Length)  # image count

    $offsets = @()
    $imageData = @()

    foreach ($s in $sizes) {
        $bmp = New-Object System.Drawing.Bitmap $s $s
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        $g.InterpolationMode = 'HighQualityBicubic'
        $g.DrawImage($img, 0, 0, $s, $s)
        $g.Dispose()

        $ms = [System.IO.MemoryStream]::new()
        $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
        $data = $ms.ToArray()
        $ms.Dispose()
        $bmp.Dispose()

        $imageData += $data
    }

    $img.Dispose()

    $offset = 6 + $sizes.Length * 16
    for ($i = 0; $i -lt $sizes.Length; $i++) {
        $s = $sizes[$i]
        $w = if ($s -ge 256) { 0 } else { $s }
        $h = if ($s -ge 256) { 0 } else { $s }
        $writer.Write([Byte]$w)
        $writer.Write([Byte]$h)
        $writer.Write([Byte]0)  # colors
        $writer.Write([Byte]0)  # reserved
        $writer.Write([UInt16]1)  # planes
        $writer.Write([UInt16]8)  # bpp
        $writer.Write([UInt32]$imageData[$i].Length)
        $writer.Write([UInt32]$offset)
        $offset += $imageData[$i].Length
    }

    foreach ($data in $imageData) {
        $writer.Write($data)
    }

    $writer.Dispose()
    $stream.Dispose()

    Write-Output "Icon generated: $ico"
}

function Create-DesktopShortcut {
    param([string]$exe, [string]$name, [string]$iconPath)

    $shell = New-Object -ComObject WScript.Shell
    $desktop = [System.IO.Path]::Combine([Environment]::GetFolderPath('Desktop'), "$name.lnk")
    $link = $shell.CreateShortcut($desktop)
    $link.TargetPath = $exe
    $link.Description = "GestanteSaude - Painel Clinico para Gestantes"
    $link.WorkingDirectory = [System.IO.Path]::GetDirectoryName($exe)
    if ($iconPath -and (Test-Path $iconPath)) {
        $link.IconLocation = $iconPath
    }
    $link.Save()

    Write-Output "Shortcut created: $desktop"
}

# Main
if ($SourcePng -and $OutputIco) {
    Convert-PngToIco $SourcePng $OutputIco
}

if ($TargetExe -and $ShortcutName) {
    Create-DesktopShortcut $TargetExe $ShortcutName $IconPath
}

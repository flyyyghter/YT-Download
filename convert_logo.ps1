Add-Type -AssemblyName System.Drawing

$sourceImgPath = "D:\projects\YT Downloader\OmniClip.jpeg"
$srcImg = [System.Drawing.Image]::FromFile($sourceImgPath)

$buildDir = "D:\projects\YT Downloader\build"
$assetsDir = "D:\projects\YT Downloader\src\assets"
if (-not (Test-Path $buildDir)) { New-Item -ItemType Directory -Path $buildDir -Force }
if (-not (Test-Path $assetsDir)) { New-Item -ItemType Directory -Path $assetsDir -Force }

# 1. Save 512x512 PNG
$bmp512 = New-Object System.Drawing.Bitmap(512, 512)
$g512 = [System.Drawing.Graphics]::FromImage($bmp512)
$g512.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g512.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g512.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g512.DrawImage($srcImg, 0, 0, 512, 512)
$g512.Dispose()

$png512Path = Join-Path $buildDir "icon.png"
$bmp512.Save($png512Path, [System.Drawing.Imaging.ImageFormat]::Png)

$logoAssetPath = Join-Path $assetsDir "logo.png"
$bmp512.Save($logoAssetPath, [System.Drawing.Imaging.ImageFormat]::Png)

# 2. Save 256x256 PNG
$bmp256 = New-Object System.Drawing.Bitmap(256, 256)
$g256 = [System.Drawing.Graphics]::FromImage($bmp256)
$g256.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g256.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g256.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g256.DrawImage($srcImg, 0, 0, 256, 256)
$g256.Dispose()

# 3. Create ICO file
$icoStream = New-Object System.IO.MemoryStream
$pngStream = New-Object System.IO.MemoryStream
$bmp256.Save($pngStream, [System.Drawing.Imaging.ImageFormat]::Png)
$pngBytes = $pngStream.ToArray()

$writer = New-Object System.IO.BinaryWriter($icoStream)
# ICONDIR Header
$writer.Write([UInt16]0) # Reserved
$writer.Write([UInt16]1) # Type: 1 = ICO
$writer.Write([UInt16]1) # Count: 1 image

# ICONDIRENTRY
$writer.Write([Byte]0)   # Width: 0 = 256
$writer.Write([Byte]0)   # Height: 0 = 256
$writer.Write([Byte]0)   # Colors
$writer.Write([Byte]0)   # Reserved
$writer.Write([UInt16]1) # Planes
$writer.Write([UInt16]32)# BitCount
$writer.Write([UInt32]$pngBytes.Length) # BytesInRes
$writer.Write([UInt32]22) # ImageOffset: 6 + 16 = 22

$writer.Write($pngBytes)
$writer.Flush()

$icoPath = Join-Path $buildDir "icon.ico"
[System.IO.File]::WriteAllBytes($icoPath, $icoStream.ToArray())

$srcImg.Dispose()
$bmp512.Dispose()
$bmp256.Dispose()
Write-Host "Icons generated successfully from OmniClip.jpeg"

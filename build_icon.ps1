Add-Type -AssemblyName System.Drawing

$buildDir = "c:\Users\fly\Documents\YT Downloader\build"
if (-not (Test-Path $buildDir)) {
    New-Item -ItemType Directory -Path $buildDir -Force
}

$size = 256
$bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.Clear([System.Drawing.Color]::Transparent)

# Rounded rectangle background
$rect = New-Object System.Drawing.Rectangle(4, 4, ($size - 8), ($size - 8))
$radius = 54
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$path.AddArc($rect.X, $rect.Y, ($radius * 2), ($radius * 2), 180, 90)
$path.AddArc(($rect.Right - $radius * 2), $rect.Y, ($radius * 2), ($radius * 2), 270, 90)
$path.AddArc(($rect.Right - $radius * 2), ($rect.Bottom - $radius * 2), ($radius * 2), ($radius * 2), 0, 90)
$path.AddArc($rect.X, ($rect.Bottom - $radius * 2), ($radius * 2), ($radius * 2), 90, 90)
$path.CloseFigure()

$brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    $rect,
    [System.Drawing.Color]::FromArgb(255, 255, 42, 84),
    [System.Drawing.Color]::FromArgb(255, 179, 0, 43),
    45.0
)
$g.FillPath($brush, $path)

# Subtle white border glow
$pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(90, 255, 255, 255), 4.0)
$g.DrawPath($pen, $path)

# Film / Play triangle in white
$playBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$p1 = New-Object System.Drawing.PointF(98, 76)
$p2 = New-Object System.Drawing.PointF(182, 128)
$p3 = New-Object System.Drawing.PointF(98, 180)

$triPath = New-Object System.Drawing.Drawing2D.GraphicsPath
$triPath.AddPolygon(@($p1, $p2, $p3))
$g.FillPath($playBrush, $triPath)

# Top & Bottom Film strip accent lines
$filmPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(180, 255, 255, 255), 6.0)
$g.DrawLine($filmPen, 50, 48, 206, 48)
$g.DrawLine($filmPen, 50, 208, 206, 208)

$g.Dispose()

# Save PNG
$pngPath = "$buildDir\icon.png"
$bmp.Save($pngPath, [System.Drawing.Imaging.ImageFormat]::Png)

# Save ICO
$icoPath = "$buildDir\icon.ico"
$hIcon = $bmp.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($hIcon)
$fs = New-Object System.IO.FileStream($icoPath, [System.IO.FileMode]::Create)
$icon.Save($fs)
$fs.Close()

Write-Host "Icon generation completed: $icoPath and $pngPath"

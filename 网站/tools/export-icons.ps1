param([Parameter(Mandatory=$true)][string]$Master,[Parameter(Mandatory=$true)][string]$Output)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -AssemblyName System.Drawing
$null = [Windows.Graphics.Imaging.BitmapDecoder,Windows.Foundation,ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.InMemoryRandomAccessStream,Windows.Storage.Streams,ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.DataWriter,Windows.Storage.Streams,ContentType=WindowsRuntime]
$taskMethod = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethodDefinition -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Await-Operation($Operation,$ResultType) { $taskMethod.MakeGenericMethod($ResultType).Invoke($null,@($Operation)).GetAwaiter().GetResult() }
$stream = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
$writer = New-Object Windows.Storage.Streams.DataWriter($stream.GetOutputStreamAt(0))
$writer.WriteBytes([IO.File]::ReadAllBytes($Master))
$stored = Await-Operation ($writer.StoreAsync()) ([UInt32])
$null = $writer.DetachStream(); $writer.Dispose(); $stream.Seek(0)
$decoder = Await-Operation ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$transform = New-Object Windows.Graphics.Imaging.BitmapTransform
$provider = Await-Operation ($decoder.GetPixelDataAsync([Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8,[Windows.Graphics.Imaging.BitmapAlphaMode]::Straight,$transform,[Windows.Graphics.Imaging.ExifOrientationMode]::IgnoreExifOrientation,[Windows.Graphics.Imaging.ColorManagementMode]::DoNotColorManage)) ([Windows.Graphics.Imaging.PixelDataProvider])
$pixels = $provider.DetachPixelData(); $width = [int]$decoder.PixelWidth; $height = [int]$decoder.PixelHeight
$bitmap = New-Object System.Drawing.Bitmap($width,$height,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$lock = $bitmap.LockBits((New-Object System.Drawing.Rectangle(0,0,$width,$height)),[System.Drawing.Imaging.ImageLockMode]::WriteOnly,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
[Runtime.InteropServices.Marshal]::Copy($pixels,0,$lock.Scan0,$pixels.Length); $bitmap.UnlockBits($lock)
$left=$width; $top=$height; $right=0; $bottom=0
for($y=0;$y -lt $height;$y++){for($x=0;$x -lt $width;$x++){if($pixels[($y*$width+$x)*4+3] -gt 8){if($x -lt $left){$left=$x};if($y -lt $top){$top=$y};if($x+1 -gt $right){$right=$x+1};if($y+1 -gt $bottom){$bottom=$y+1}}}}
if($right -le $left -or $bottom -le $top){throw 'Empty icon artwork.'}
$sourceRect = New-Object System.Drawing.Rectangle($left,$top,($right-$left),($bottom-$top))
$null = [IO.Directory]::CreateDirectory($Output)
$frames = @()
foreach($size in @(16,32,48,64,128,180,192,512)){
 $target = New-Object System.Drawing.Bitmap($size,$size,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
 $graphics = [System.Drawing.Graphics]::FromImage($target)
 $graphics.Clear([System.Drawing.Color]::Transparent)
 $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
 $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
 $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
 $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
 $scale=$size*.9/[Math]::Max($sourceRect.Width,$sourceRect.Height)
 $dw=[int][Math]::Round($sourceRect.Width*$scale); $dh=[int][Math]::Round($sourceRect.Height*$scale)
 $destination = New-Object System.Drawing.Rectangle(([int][Math]::Floor(($size-$dw)/2)),([int][Math]::Floor(($size-$dh)/2)),$dw,$dh)
 $graphics.DrawImage($bitmap,$destination,$sourceRect,[System.Drawing.GraphicsUnit]::Pixel); $graphics.Dispose()
 $target.Save((Join-Path $Output ('icon-'+$size+'.png')),[System.Drawing.Imaging.ImageFormat]::Png)
 if($size -le 48){
  $rgba = New-Object byte[] ($size*$size*4)
  for($y=0;$y -lt $size;$y++){for($x=0;$x -lt $size;$x++){$color=$target.GetPixel($x,$y);$at=($y*$size+$x)*4;$rgba[$at]=$color.R;$rgba[$at+1]=$color.G;$rgba[$at+2]=$color.B;$rgba[$at+3]=$color.A}}
  $frames += @{size=$size;pixels=@($rgba)}
 }
 $target.Dispose()
}
$bitmap.Dispose(); $stream.Dispose()
ConvertTo-Json -InputObject @($frames) -Depth 4 -Compress

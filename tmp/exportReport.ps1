$ErrorActionPreference='Stop'
$word=New-Object -ComObject Word.Application
try {
 $word.Visible=$false
 $word.DisplayAlerts=0
 $word.AutomationSecurity=3
 $report=(Resolve-Path -LiteralPath '2310900113_NguyenAnhTuan_BaoCaoDATN_DOI_CHIEU_PL05.docx').Path
 $doc=$word.Documents.Open($report,$false,$true,$false)
 try {
 $doc.Repaginate()
 Write-Output $doc.ComputeStatistics(2)
 $doc.ExportAsFixedFormat([IO.Path]::ChangeExtension($report,'.pdf'),17)
 } finally {$doc.Close(0)}
} finally {$word.Quit()}

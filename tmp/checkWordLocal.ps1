$ErrorActionPreference='Stop'
$word=New-Object -ComObject Word.Application
try {
 $word.Visible=$false
 $word.DisplayAlerts=0
 $word.AutomationSecurity=3
 $previousLinks=$word.Options.UpdateLinksAtOpen
 $word.Options.UpdateLinksAtOpen=$false
 foreach($name in @('docs\HUONG_DAN_HE_THONG_PEOPLEINSIGHT_AI.docx','2310900113_NguyenAnhTuan_BaoCaoDATN_DOI_CHIEU_PL05.docx')){
 $pathDoc=(Resolve-Path -LiteralPath $name).Path
 $doc=$word.Documents.Open($pathDoc,$false,$false,$false)
 try {
 $doc.Repaginate()
 foreach ($toc in $doc.TablesOfContents) {$toc.Update()}
 foreach ($tof in $doc.TablesOfFigures) {$tof.Update()}
 $doc.Repaginate()
 foreach ($toc in $doc.TablesOfContents) {$toc.UpdatePageNumbers()}
 foreach ($tof in $doc.TablesOfFigures) {$tof.UpdatePageNumbers()}
 $doc.Repaginate()
 Write-Output "$name pages=$($doc.ComputeStatistics(2)) tables=$($doc.Tables.Count) shapes=$($doc.InlineShapes.Count)"
 $doc.Save()
 $doc.ExportAsFixedFormat([IO.Path]::ChangeExtension($pathDoc,'.pdf'),17)
 } finally {$doc.Close(0)}
 }
} finally {$word.Options.UpdateLinksAtOpen=$previousLinks
$word.Quit()}

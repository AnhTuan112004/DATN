import fs from 'fs';

const mdContent = fs.readFileSync('Bao_Cao_He_Thong_PeopleInsight_AI.md', 'utf8');

const lines = mdContent.split('\n');
let inTable = false;
let tableHtml = '';
let processedLines = [];
let inCode = false;

for (let i = 0; i < lines.length; i++) {
  let line = lines[i].trim();

  if (line.startsWith('```')) {
    if (!inCode) {
      inCode = true;
      processedLines.push('<pre><code>');
    } else {
      inCode = false;
      processedLines.push('</code></pre>');
    }
    continue;
  }

  if (inCode) {
    processedLines.push(line.replace(/</g, '&lt;').replace(/>/g, '&gt;'));
    continue;
  }

  if (line.startsWith('|') && line.endsWith('|')) {
    if (line.includes('---')) continue;
    const cells = line.split('|').slice(1, -1).map(c => c.trim());
    if (!inTable) {
      inTable = true;
      tableHtml = '<table border="1" cellspacing="0" cellpadding="8">\n<thead>\n<tr>' +
        cells.map(c => '<th>' + c + '</th>').join('') + '</tr>\n</thead>\n<tbody>\n';
    } else {
      tableHtml += '<tr>' + cells.map(c => '<td>' + c + '</td>').join('') + '</tr>\n';
    }
  } else {
    if (inTable) {
      inTable = false;
      tableHtml += '</tbody>\n</table>\n';
      processedLines.push(tableHtml);
      tableHtml = '';
    }

    // Headers
    if (line.startsWith('# ')) {
      processedLines.push('<h1>' + line.substring(2) + '</h1>');
    } else if (line.startsWith('## ')) {
      processedLines.push('<h2>' + line.substring(3) + '</h2>');
    } else if (line.startsWith('### ')) {
      processedLines.push('<h3>' + line.substring(4) + '</h3>');
    } else if (line.startsWith('- ')) {
      processedLines.push('<li>' + line.substring(2) + '</li>');
    } else if (line.length > 0) {
      let formatted = line
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/`([^`]+)`/g, '<code>$1</code>');
      processedLines.push('<p>' + formatted + '</p>');
    } else {
      processedLines.push('<br/>');
    }
  }
}

if (inTable) {
  tableHtml += '</tbody>\n</table>\n';
  processedLines.push(tableHtml);
}

const fullHtml = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Báo Cáo Toàn Diện Hệ Thống PeopleInsight AI</title>
  <style>
    body { font-family: "Segoe UI", Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 1000px; margin: 30px auto; padding: 0 24px; background: #fafafa; }
    .container { background: #ffffff; padding: 40px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
    h1 { color: #0f172a; border-bottom: 3px solid #0284c7; padding-bottom: 12px; font-size: 26px; }
    h2 { color: #0369a1; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; margin-top: 32px; font-size: 20px; }
    h3 { color: #0f766e; margin-top: 24px; font-size: 16px; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 13px; }
    th { background: #f1f5f9; color: #0f172a; font-weight: bold; text-align: left; padding: 10px; border: 1px solid #cbd5e1; }
    td { padding: 8px 10px; border: 1px solid #cbd5e1; vertical-align: top; }
    tr:nth-child(even) { background: #f8fafc; }
    code { background: #f1f5f9; color: #0f766e; padding: 2px 6px; border-radius: 4px; font-family: Consolas, monospace; font-size: 12px; }
    pre { background: #0f172a; color: #f8fafc; padding: 16px; border-radius: 8px; overflow-x: auto; font-family: Consolas, monospace; font-size: 12px; }
    pre code { background: none; color: inherit; padding: 0; }
    li { margin-bottom: 6px; margin-left: 20px; }
    .print-btn { position: fixed; top: 20px; right: 20px; background: #0284c7; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-weight: bold; cursor: pointer; box-shadow: 0 4px 8px rgba(0,0,0,0.15); z-index: 100; font-size: 14px; }
    .print-btn:hover { background: #0369a1; }
    @media print { .print-btn { display: none; } body { max-width: 100%; margin: 0; padding: 10mm; background: white; } .container { box-shadow: none; border: none; padding: 0; } }
  </style>
</head>
<body>
  <button class="print-btn" onclick="window.print()">🖨️ In hoặc Lưu file PDF (Ctrl + P)</button>
  <div class="container">
    ${processedLines.join('\n')}
  </div>
</body>
</html>`;

fs.writeFileSync('Bao_Cao_He_Thong_PeopleInsight_AI.html', fullHtml, 'utf8');
fs.writeFileSync('docs/report/Bao_Cao_He_Thong_PeopleInsight_AI.html', fullHtml, 'utf8');
console.log('HTML files created successfully!');

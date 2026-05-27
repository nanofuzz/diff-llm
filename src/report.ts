import fs from 'node:fs';
import { exec } from 'node:child_process';
import os from 'node:os';

function formatRect(rect: any) {
  return `x: ${rect.x}, y: ${rect.y}, w: ${rect.width}, h: ${rect.height}`;
}

function escapeHtml(unsafe: string) {
    return unsafe
         .replace(/&/g, "&amp;")
         .replace(/</g, "&lt;")
         .replace(/>/g, "&gt;")
         .replace(/"/g, "&quot;")
         .replace(/'/g, "&#039;");
}

function main() {
  const dataPath = './specification_discovery_report.json';
  
  if (!fs.existsSync(dataPath)) {
    console.error("❌ Could not find report JSON. Run the test pipeline first.");
    process.exit(1);
  }

  const report = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

  let html = `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8">
    <title>Specification Discovery Report</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #0d1117; color: #c9d1d9; padding: 2rem; }
      h1 { border-bottom: 1px solid #30363d; padding-bottom: 10px; }
      .metrics { display: flex; gap: 2rem; margin-bottom: 2rem; background: #161b22; padding: 1rem; border-radius: 6px; border: 1px solid #30363d; }
      .metrics div { font-size: 1.1rem; }
      .metrics span { font-weight: bold; color: #58a6ff; }
      .class-container { margin-bottom: 3rem; background: #161b22; border: 1px solid #30363d; border-radius: 6px; padding: 1.5rem; }
      .code-block { background: #0d1117; padding: 1rem; border-radius: 6px; overflow-x: auto; font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", Menlo, monospace; font-size: 0.9em; border: 1px solid #30363d; margin-bottom: 1rem;}
      table { width: 100%; border-collapse: collapse; margin-top: 1rem; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 0.9em; }
      th, td { border: 1px solid #30363d; padding: 8px 12px; text-align: left; }
      th { background-color: #21262d; position: sticky; top: 0; }
      tr:nth-child(even) { background-color: #0d1117; }
      .returns { font-weight: bold; color: #3fb950; }
    </style>
  </head>
  <body>
    <h1>📊 Specification Discovery Report</h1>
    <div class="metrics">
      <div>Total Runs: <span>${report.totalInputsTested}</span></div>
      <div>Consensus: <span>${report.consensusCount}</span></div>
      <div>Divergences: <span style="color: #f85149;">${report.divergenceCount}</span></div>
    </div>
  `;

  let classIndex = 1;
  for (const [className, classData] of Object.entries(report.ambiguityClasses)) {
    const behaviors = Object.entries((classData as any).behaviors) as any[];
    
    html += `<div class="class-container">
      <h2>🛑 Ambiguity Class ${classIndex}: ${className}</h2>
      <div style="display: flex; gap: 2rem; margin-bottom: 2rem; flex-wrap: wrap;">`;

    behaviors.forEach(([resultStr, details]) => {
      html += `
        <div style="flex: 1; min-width: 300px;">
          <h3>Impls [${details.implementations.join(', ')}] <span class="returns">Returns: ${escapeHtml(resultStr)}</span></h3>
          <div class="code-block"><pre><code>${escapeHtml(details.representativeCode)}</code></pre></div>
        </div>`;
    });

    html += `</div>
      <h3>📋 Triggering Inputs (${(classData as any).triggeringInputs.length} found)</h3>
      <div style="overflow-x: auto;">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Rectangle A</th>
            <th>Rectangle B</th>`;

    // 🌟 DYNAMIC HEADERS: Generate a column for EVERY behavior group
    behaviors.forEach(([_, details]) => {
      html += `<th>Result (Impls ${details.implementations.join(', ')})</th>`;
    });

    html += `
          </tr>
        </thead>
        <tbody>`;

    (classData as any).triggeringInputs.forEach((inputPair: any[], index: number) => {
      html += `
          <tr>
            <td>${index + 1}</td>
            <td>${formatRect(inputPair[0])}</td>
            <td>${formatRect(inputPair[1])}</td>`;

      // 🌟 DYNAMIC ROWS: Populate the results for EVERY behavior group
      behaviors.forEach(([resultStr, _]) => {
        html += `<td>${escapeHtml(resultStr)}</td>`;
      });

      html += `</tr>`;
    });

    html += `</tbody></table></div></div>`;
    classIndex++;
  }

  html += `</body></html>`;

  // Save the HTML file
  fs.writeFileSync('./report.html', html, 'utf-8');
  
  console.log(`✅ Report generated successfully! Opening in your default browser...`);

  // Detect the operating system and run the native open command
  const platform = os.platform();
  let command = '';

  if (platform === 'darwin') {
    command = `open ./report.html`; // macOS
  } else if (platform === 'win32') {
    command = `start "" "./report.html"`; // Windows
  } else {
    command = `xdg-open ./report.html`; // Linux / DevContainers
  }

  // Execute the command in the background
  exec(command, (err) => {
    if (err) {
      console.log(`⚠️ Could not auto-open the browser. You can manually open 'report.html' (e.g., Right-Click > Download).`);
    }
  });
}

main();
function buildMatrixTableHTML(m, rowIds, colIds, h, H, alpha, beta, chosen) {
  let html = '<div class="table-scroll"><table class="mat"><thead><tr><th>i \\ j</th>';
  colIds.forEach(c => { html += `<th>${c + 1}</th>`; });
  if (h) html += "<th>h<sub>i</sub></th>";
  if (alpha) html += "<th>&alpha;<sub>i</sub></th>";
  html += "</tr></thead><tbody>";

  rowIds.forEach((r, ri) => {
    html += `<tr><th>${r + 1}</th>`;
    colIds.forEach(c => {
      const val = m[r][c];
      const isChosen = chosen && chosen.i === r && chosen.j === c;
      const cls = isChosen ? "chosen-cell" : (val === 0 ? "zero-cell" : "");
      html += `<td class="${cls}">${val >= INF / 2 ? "&minus;" : val}</td>`;
    });
    if (h) html += `<td class="aux-h">${h[ri]}</td>`;
    if (alpha) html += `<td class="aux-ab">${alpha[ri]}</td>`;
    html += "</tr>";
  });

  if (H) {
    html += "<tr><th>H<sub>j</sub></th>";
    H.forEach(v => { html += `<td class="aux-h">${v}</td>`; });
    if (h) html += "<td></td>";
    if (alpha) html += "<td></td>";
    html += "</tr>";
  }
  if (beta) {
    html += "<tr><th>&beta;<sub>j</sub></th>";
    beta.forEach(v => { html += `<td class="aux-ab">${v}</td>`; });
    if (h) html += "<td></td>";
    if (alpha) html += "<td></td>";
    html += "</tr>";
  }
  html += "</tbody></table></div>";
  return html;
}

function buildThetaColumnHTML(candidates, maxTheta, chosen) {
  if (!candidates || candidates.length === 0) {
    return '<div class="theta-box"><div class="theta-heading">Штрафы &Theta;</div><div class="hint">Нет нулевых клеток</div></div>';
  }
  const rows = candidates.map(c => {
    const isMax = c.theta === maxTheta;
    const mark = (chosen && chosen.i === c.i && chosen.j === c.j) ? " ✓" : "";
    return `<div class="theta-item ${isMax ? "max" : ""}">&Theta;(${c.i + 1},${c.j + 1}) = ${c.alpha}+${c.beta} = ${c.theta}${mark}</div>`;
  }).join("");
  return `<div class="theta-box"><div class="theta-heading">Штрафы &Theta; (в столбик)</div><div class="theta-list">${rows}</div></div>`;
}


// Показывает итог решения и таблицы шагов на странице.
function displayResult(result) {
  document.getElementById("outputCard").style.display = "block";

  document.getElementById("summary").innerHTML =
    `<strong>Оптимальный маршрут:</strong> ${result.routeStr}<br>` +
    `<strong>Минимальная длина:</strong> <em>l*</em> = ${result.bestCost}`;

  const stepsElement = document.getElementById("steps");
  stepsElement.innerHTML = result.steps
    .map(step => `
      <div class="step-card">
        <div class="step-header">
          <div class="step-title">${step.title}</div>
          <div class="step-metrics">
            ${step.metrics.map(metric =>
              `<span class="metric-pill ${metric.isBound ? "bound" : ""}">${metric.label}</span>`
            ).join("")}
          </div>
        </div>
        <div class="step-layout">
          ${step.tableHTML}
          ${step.thetaHTML}
        </div>
        <div class="step-footer">${step.footer}</div>
      </div>
    `)
    .join("");
}

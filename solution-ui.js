function renderSolution(node, q) {
  const solution = SOLUTIONS[q.n];
  node.querySelector(".solution-title").textContent = solution.title;
  const figure = node.querySelector(".visual-example");
  const headings = solution.headings.map(title => `<th scope="col">${esc(title)}</th>`).join("");
  const rows = solution.rows.map((row, rowIndex) => {
    const focusedCells = solution.focus?.find(([index]) => index === rowIndex);
    const rowClass = focusedCells?.length === 1 ? ' class="solution-highlight"' : "";
    const cells = row.map((value, column) => {
      const tag = column === 0 ? "th" : "td";
      const scope = column === 0 ? ' scope="row"' : "";
      const highlight = focusedCells?.slice(1).includes(column) ? ' class="solution-highlight"' : "";
      return `<${tag}${scope}${highlight}>${esc(value)}</${tag}>`;
    }).join("");
    return `<tr${rowClass}>${cells}</tr>`;
  }).join("");
  figure.innerHTML = `${renderSolutionGraphic(q.n, solution.flow)}
    <div class="solution-table-scroll" tabindex="0" role="region" aria-label="問${q.n}の比較・計算表">
      <table aria-label="${esc(solution.title)}"><thead><tr>${headings}</tr></thead><tbody>${rows}</tbody></table>
    </div>`;
  node.querySelector(".solution-steps").innerHTML = solution.steps.map(step => `<li>${esc(step)}</li>`).join("");
  node.querySelector(".solution-caution").textContent = solution.caution;
  const sources = node.querySelector(".solution-sources");
  sources.hidden = !solution.references;
  sources.innerHTML = solution.references?.map(([label, url]) =>
    `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`
  ).join(" ") ?? "";
}

function renderSolutionGraphic(n, flow) {
  const diagram=ExamDiagrams.render(n);
  if (diagram) return diagram;
  if (!flow) return "";
  return `<ol class="solution-flow" aria-label="処理・計算の流れ">${flow.map(([label, value]) =>
    `<li><b>${esc(label)}</b><span>${esc(value)}</span></li>`
  ).join("")}</ol>`;
}

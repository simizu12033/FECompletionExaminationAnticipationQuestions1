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
  if (n === 2) {
    return `<div class="deviation-graphic" role="img" aria-label="平均50.0gを中心に、標準偏差1.5gの2個分ずつを取ると、左端が47.0g、右端が53.0gになる。">
      <div class="deviation-range" aria-hidden="true">対象範囲（平均 ±2σ）</div>
      <div class="deviation-ticks" aria-hidden="true">
        <span><b>47.0g</b>−2σ</span><span><b>48.5g</b>−1σ</span><span><b>50.0g</b>平均</span><span><b>51.5g</b>＋1σ</span><span><b>53.0g</b>＋2σ</span>
      </div></div>`;
  }
  if (n === 41) {
    const rows = [
      ["A → C", [[0, 3, "A"], [3, 4, "C"]]],
      ["B → D", [[0, 2, "B"], [2, 6, "D"]]],
      ["A・B → E", [[0, 3, "待ち"], [3, 5, "E"]]]
    ];
    return `<div class="schedule-graphic" role="img" aria-label="0日目にAとBを並行して開始。Aは3日目、Bは2日目に終了。Cは3日目から7日目、Dは2日目から8日目、Eは3日目から8日目。">
      <div class="schedule-row" aria-hidden="true"><b>日</b><div class="schedule-axis"><span>0</span><span>2</span><span>4</span><span>6</span><span>8</span></div></div>
      ${rows.map(([label, segments]) => `<div class="schedule-row" aria-hidden="true">
        <b>${label}</b><div class="schedule-track">${segments.map(([start, duration, task], i) =>
          `<span class="schedule-bar ${task === "待ち" ? "schedule-wait" : i === 1 ? "schedule-after" : ""}" style="--start:${start + 1};--duration:${duration}">${task} ${duration}日</span>`
        ).join("")}</div></div>`).join("")}
      </div>`;
  }
  if (!flow) return "";
  return `<ol class="solution-flow" aria-label="処理・計算の流れ">${flow.map(([label, value]) =>
    `<li><b>${esc(label)}</b><span>${esc(value)}</span></li>`
  ).join("")}</ol>`;
}

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
}

function renderNodeLabel(svg, node) {
  const text = createSvgEl("text", {
    x: node.x,
    y: node.y,
    class: `node-text ${node.isBest ? "best" : "green"}`,
    "font-size": "18"
  });

  const gSpan = createSvgEl("tspan");
  gSpan.textContent = "G";
  text.appendChild(gSpan);

  if (node.sub) {
    const subSpan = createSvgEl("tspan", { dy: "5", class: "sub" });
    subSpan.textContent = node.sub;
    text.appendChild(subSpan);
  }

  const supSpan = createSvgEl("tspan", { dy: node.sub ? "-11" : "-6", class: "sup" });
  supSpan.textContent = node.sup;
  text.appendChild(supSpan);

  svg.appendChild(text);
}

function renderEdgeLabel(svg, x, y, i, j, barred, isBest) {
  const color = isBest ? "#3b2878" : "#1e293b";
  const text = createSvgEl("text", {
    x, y,
    class: "edge-label",
    fill: color,
    "text-anchor": "middle"
  });
  text.textContent = `(${i},${j})`;
  svg.appendChild(text);

  if (barred) {
    svg.appendChild(createSvgEl("line", {
      x1: x - 18, y1: y - 13, x2: x + 18, y2: y - 13,
      stroke: color, "stroke-width": "1.7"
    }));
  }
}

function renderTree(nodes, edgesTree, bestEdgeSet, bestCost, bestNodeId) {
  const svg = document.getElementById("treeSvg");
  svg.innerHTML = "";

  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  const spacingX = 106;
  const levelY = 104;
  const radius = 27;

  function subtreeWidth(id) {
    const n = nodeMap.get(id);
    if (!n || (!n.leftId && !n.rightId)) return 1;
    const lw = n.leftId ? subtreeWidth(n.leftId) : 0;
    const rw = n.rightId ? subtreeWidth(n.rightId) : 0;
    n._w = Math.max(1, lw + rw * 0.72);
    return n._w;
  }

  const root = nodes[0];
  subtreeWidth(root.id);

  function layout(id, leftUnits, depth) {
    const n = nodeMap.get(id);
    if (!n) return;
    const w = n._w || 1;
    n.x = 56 + (leftUnits + w / 2) * spacingX;
    n.y = 54 + depth * levelY;
    if (n.leftId) layout(n.leftId, leftUnits, depth + 1);
    if (n.rightId) {
      const lw = n.leftId ? (nodeMap.get(n.leftId)._w || 1) : 0;
      layout(n.rightId, leftUnits + lw * 0.85, depth + 1);
    }
  }
  layout(root.id, 0, 0);

  const maxX = Math.max(...nodes.map(n => n.x)) + 120;
  const maxY = Math.max(...nodes.map(n => n.y)) + 110;
  const width = Math.max(640, maxX);
  const height = Math.max(340, maxY);

  svg.setAttribute("width", width);
  svg.setAttribute("height", height);
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

  const defs = createSvgEl("defs");
  [
    { id: "arrowGreen", color: "#2da44e" },
    { id: "arrowPurple", color: "#6d4aff" }
  ].forEach(m => {
    const marker = createSvgEl("marker", {
      id: m.id, viewBox: "0 0 10 10", refX: "8", refY: "5",
      markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse"
    });
    marker.appendChild(createSvgEl("path", { d: "M 0 1 L 10 5 L 0 9 z", fill: m.color }));
    defs.appendChild(marker);
  });
  svg.appendChild(defs);

  edgesTree.forEach(e => {
    const p = nodeMap.get(e.from);
    const c = nodeMap.get(e.to);
    const isBest = bestEdgeSet.has(`${e.from}->${e.to}`);
    const dx = c.x - p.x, dy = c.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;

    const x1 = p.x + ux * (radius + 2);
    const y1 = p.y + uy * (radius + 2);
    const x2 = c.x - ux * (radius + 6);
    const y2 = c.y - uy * (radius + 6);

    svg.appendChild(createSvgEl("line", {
      x1, y1, x2, y2,
      class: isBest ? "edge-line best-edge" : "edge-line",
      "marker-end": isBest ? "url(#arrowPurple)" : "url(#arrowGreen)"
    }));

    const mx = (x1 + x2) / 2 + (e.barred ? 20 : -28);
    const my = (y1 + y2) / 2;
    renderEdgeLabel(svg, mx, my, e.i, e.j, e.barred, isBest);
  });

  nodes.forEach(n => {
    svg.appendChild(createSvgEl("circle", {
      cx: n.x, cy: n.y, r: radius,
      class: n.isBest ? "node-circle best" : "node-circle"
    }));
    renderNodeLabel(svg, n);

    const boundStr = n.bound >= INF / 2 ? "∞" : String(n.bound);
    const pillW = Math.max(26, boundStr.length * 8.5 + 12);
    const pillX = n.x + radius + 7;
    const pillY = n.y - 12;

    svg.appendChild(createSvgEl("rect", {
      x: pillX, y: pillY, width: pillW, height: 24,
      class: n.isBest ? "bound-pill best" : "bound-pill"
    }));

    const boundText = createSvgEl("text", {
      x: pillX + pillW / 2,
      y: pillY + 12.5,
      "text-anchor": "middle",
      fill: n.isBest ? "#3b2878" : "#165b33",
      class: "bound-text"
    });
    boundText.textContent = boundStr;
    svg.appendChild(boundText);
  });

  if (bestNodeId !== null) {
    const bn = nodeMap.get(bestNodeId);
    if (bn) {
      svg.appendChild(createSvgEl("line", {
        x1: bn.x, y1: bn.y + radius + 2,
        x2: bn.x, y2: bn.y + radius + 40,
        class: "edge-line best-edge",
        "marker-end": "url(#arrowPurple)"
      }));
      const ans = createSvgEl("text", {
        x: bn.x, y: bn.y + radius + 62,
        class: "answer-text",
        fill: "#2b1d5e",
        "text-anchor": "middle"
      });
      const pairs = bn.leafPairsText ? `${bn.leafPairsText}, ` : "";
      ans.textContent = `${pairs}l* = ${bestCost}`;
      svg.appendChild(ans);
    }
  }
}

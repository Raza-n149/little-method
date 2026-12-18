const INF = 1e9;

const SAMPLE_MATRIX = [
  [INF, 6, 14, 14, 14, 10],
  [10, INF, 19, 29, 38, 14],
  [10, 28, INF, 18, 29, 12],
  [14, 27, 28, INF, 18, 39],
  [18, 20, 36, 36, INF, 29],
  [14, 33, 37, 38, 34, INF]
];


function parseMatrix(text) {
  const lines = text.trim().split(/\n+/).map(l => l.trim()).filter(Boolean);
  const n = lines.length;
  if (n < 3) throw new Error("Введите квадратную матрицу размером минимум 3×3.");
  return lines.map(line => {
    const parts = line.split(/[\s,;]+/).filter(Boolean);
    if (parts.length !== n) throw new Error("Матрица должна быть квадратной.");
    return parts.map(p => {
      if (p === "-" || p.toLowerCase() === "inf" || p === "∞") return INF;
      const val = Number(p);
      if (Number.isNaN(val)) throw new Error("Некорректное значение: " + p);
      return val;
    });
  });
}

function cloneMat(m) { return m.map(r => r.slice()); }

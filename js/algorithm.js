/*
  АЛГОРИТМ ЛИТТЛА (метод ветвей и границ)

  Задача: найти маршрут минимальной стоимости, который проходит через
  каждый город ровно один раз и возвращается в исходный город.

  В матрице:
  - строка i — город, из которого выезжаем;
  - столбец j — город, в который приезжаем;
  - число в клетке — стоимость перехода i -> j;
  - INF — запрещённый переход (в том числе переход из города в себя).

  Важно: города внутри программы нумеруются с нуля (0, 1, 2...),
  а на странице пользователю показываются номера с единицы (1, 2, 3...).

  Основные идеи метода:
  1. Привести матрицу: вычесть минимумы из строк и столбцов.
  2. Для каждого нуля вычислить штраф Theta.
  3. Выбрать ноль с наибольшим штрафом и разделить задачу на две ветви:
     включить дугу или запретить дугу.
  4. Продолжать ветвление, всегда сначала рассматривая узел
     с наименьшей нижней оценкой.
  5. Сравнить найденные полные маршруты и оставить самый дешёвый.
*/


/* ============================================================
   1. ПРИВЕДЕНИЕ МАТРИЦЫ
   ============================================================ */

/*
  Уменьшает матрицу по активным строкам и столбцам.

  mat     — текущая матрица стоимостей;
  rowIds  — номера строк, которые ещё участвуют в задаче;
  colIds  — номера столбцов, которые ещё участвуют в задаче.

  Сначала из каждой активной строки вычитается её минимум.
  Затем то же самое выполняется для каждого активного столбца.

  h  — минимумы строк;
  H  — минимумы столбцов;
  reductionCost — сумма всех вычтенных минимумов.

  Эта сумма добавляется к нижней оценке решения.
*/
function reduceActive(mat, rowIds, colIds) {
  const m = cloneMat(mat);
  const h = rowIds.map(() => 0);
  const H = colIds.map(() => 0);

  rowIds.forEach((r, ri) => {
    let minVal = INF;
    colIds.forEach(c => { if (m[r][c] < minVal) minVal = m[r][c]; });
    if (minVal < INF / 2 && minVal > 0) {
      h[ri] = minVal;
      colIds.forEach(c => { if (m[r][c] < INF / 2) m[r][c] -= minVal; });
    }
  });

  colIds.forEach((c, ci) => {
    let minVal = INF;
    rowIds.forEach(r => { if (m[r][c] < minVal) minVal = m[r][c]; });
    if (minVal < INF / 2 && minVal > 0) {
      H[ci] = minVal;
      rowIds.forEach(r => { if (m[r][c] < INF / 2) m[r][c] -= minVal; });
    }
  });

  const sumH = h.reduce((a, b) => a + b, 0);
  const sumHJ = H.reduce((a, b) => a + b, 0);
  return { matrix: m, h, H, sumH, sumHJ, reductionCost: sumH + sumHJ };
}

/*
  2. ПОИСК НУЛЕЙ И ВЫЧИСЛЕНИЕ ШТРАФОВ

  Для каждого нуля (i, j) вычисляется штраф:
      Theta(i, j) = alpha(i) + beta(j)

  alpha(i) — минимальный элемент в строке i, если не учитывать выбранный ноль;
  beta(j)  — минимальный элемент в столбце j, если не учитывать выбранный ноль.

  Чем больше штраф, тем дороже может обойтись запрет этой дуги.
  Поэтому для ветвления выбирается ноль с максимальным Theta.
*/
function analyzeZeros(m, rowIds, colIds) {
  const alpha = rowIds.map(r => {
    let zeros = 0, minPos = INF;
    colIds.forEach(c => {
      if (m[r][c] === 0) zeros++;
      else if (m[r][c] < minPos) minPos = m[r][c];
    });
    return zeros >= 2 || minPos >= INF / 2 ? 0 : minPos;
  });

  const beta = colIds.map(c => {
    let zeros = 0, minPos = INF;
    rowIds.forEach(r => {
      if (m[r][c] === 0) zeros++;
      else if (m[r][c] < minPos) minPos = m[r][c];
    });
    return zeros >= 2 || minPos >= INF / 2 ? 0 : minPos;
  });

  const candidates = [];
  let best = null;
  rowIds.forEach((r, ri) => {
    colIds.forEach((c, ci) => {
      if (m[r][c] === 0) {
        const theta = alpha[ri] + beta[ci];
        const item = { i: r, j: c, alpha: alpha[ri], beta: beta[ci], theta };
        candidates.push(item);
        if (!best || theta > best.theta) best = item;
      }
    });
  });

  return { alpha, beta, candidates, best };
}

/*
  3. ЗАПРЕТ ПРЕЖДЕВРЕМЕННОГО ПОДЦИКЛА

  Когда дуга i -> j включается в маршрут, нельзя допустить, чтобы
  выбранные дуги замкнулись в маленький цикл раньше, чем будут включены
  все города.

  По уже включённым дугам находим начало и конец образующейся цепочки
  и запрещаем обратную дугу end -> start, записывая туда INF.
*/
function blockSubcycle(mat, edges, i, j) {
  const nextMap = new Map(edges.map(([a, b]) => [a, b]));
  const prevMap = new Map(edges.map(([a, b]) => [b, a]));
  let start = i;
  while (prevMap.has(start)) start = prevMap.get(start);
  let end = j;
  while (nextMap.has(end)) end = nextMap.get(end);
  if (mat[end] && mat[end][start] !== undefined) mat[end][start] = INF;
}

/*
  4. ОСНОВНАЯ ФУНКЦИЯ МЕТОДА ЛИТТЛА

  origMat — исходная матрица стоимостей.

  Функция строит дерево решений и возвращает:
  - nodes и edgesTree — узлы и связи дерева;
  - steps — данные для пошаговых таблиц;
  - bestCost — стоимость лучшего найденного маршрута;
  - routeStr — маршрут в понятном пользователю виде;
  - bestEdgeSet и bestNodeId — данные для подсветки лучшей ветви.
*/
function solveLittle(origMat) {
  const n = origMat.length;
  const allIds = Array.from({ length: n }, (_, idx) => idx);
  // Корень дерева: сначала приводим исходную матрицу.
  const rootRed = reduceActive(origMat, allIds, allIds);
  let nodeCounter = 0;

  const nodes = [];
  const edgesTree = [];
  const steps = [];

  const root = {
    id: nodeCounter++,
    sub: "",
    sup: "0",
    depth: 0,
    bound: rootRed.reductionCost,
    matrix: rootRed.matrix,
    rowIds: allIds.slice(),
    colIds: allIds.slice(),
    redInfo: rootRed,
    included: [],
    leftId: null,
    rightId: null,
    isBest: false,
    leafPairsText: ""
  };
  nodes.push(root);

  let bestCost = INF;
  let bestEdges = null;
  let bestNodeId = null;

  // Очередь содержит ещё не рассмотренные варианты (узлы дерева).
  // Ниже она каждый раз сортируется по нижней оценке bound.
  const queue = [root];
  let safety = 0;

  // Пока есть узлы для проверки, выбираем узел с минимальной оценкой.
  // Ограничитель safety защищает страницу от бесконечного цикла.
  while (queue.length > 0 && safety++ < 60) {
    queue.sort((a, b) => a.bound - b.bound);
    const current = queue.shift();
    // Если нижняя оценка уже не меньше лучшего маршрута,
    // этот вариант не сможет улучшить ответ — отсекаем его.
    if (current.bound >= bestCost) continue;

    // Базовый случай: осталось не более двух строк/городов.
    // Достраиваем оставшиеся дуги и проверяем полный маршрут.
    if (current.rowIds.length <= 2) {
      const cand = current.included.slice();
      const remI = current.rowIds, remJ = current.colIds;
      let addedPairs = [];
      if (remI.length === 2 && remJ.length === 2) {
        const c1 = current.matrix[remI[0]][remJ[0]] + current.matrix[remI[1]][remJ[1]];
        const c2 = current.matrix[remI[0]][remJ[1]] + current.matrix[remI[1]][remJ[0]];
        addedPairs = c1 <= c2
          ? [[remI[0], remJ[0]], [remI[1], remJ[1]]]
          : [[remI[0], remJ[1]], [remI[1], remJ[0]]];
        cand.push(...addedPairs);
      }
      const total = cand.reduce((acc, [a, b]) => acc + origMat[a][b], 0);
      if (total < bestCost) {
        bestCost = total;
        bestEdges = cand;
        bestNodeId = current.id;
      }
      const pairsText = addedPairs.map(([a, b]) => `(${a + 1},${b + 1})`).join(" ∪ ");
      current.leafPairsText = pairsText;

      steps.push({
        title: `Шаг ${current.depth}: матрица 2×2`,
        metrics: [
          { label: "∑hᵢ = 0", isBound: false },
          { label: "∑Hⱼ = 0", isBound: false },
          { label: `ξ = ${current.bound}`, isBound: true }
        ],
        tableHTML: buildMatrixTableHTML(current.matrix, current.rowIds, current.colIds, current.redInfo.h, current.redInfo.H, null, null, null),
        thetaHTML: `<div class="theta-box"><div class="theta-heading">Остаток</div><div class="theta-list"><div class="theta-item max">${pairsText}</div><div class="theta-item">l* = ${total}</div></div></div>`,
        footer: `Добираем дуги <strong>${pairsText}</strong>. Длина маршрута: <strong>${total}</strong>.`
      });
      continue;
    }

    // Находим все нули, их штрафы и ноль с максимальным штрафом.
    const { alpha, beta, candidates, best } = analyzeZeros(current.matrix, current.rowIds, current.colIds);
    if (!best) continue;

    const { i, j, theta } = best;
    const nextDepth = current.depth + 1;

    // ПРАВАЯ ВЕТВЬ: дугу i -> j запрещаем.
    // Для этого ставим INF в клетку и снова приводим матрицу.
    const rightMat = cloneMat(current.matrix);
    rightMat[i][j] = INF;
    const rightRed = reduceActive(rightMat, current.rowIds, current.colIds);
    const rightBound = current.bound + (theta >= INF / 2 ? INF : theta) + rightRed.reductionCost;

    const rightNode = {
      id: nodeCounter++,
      sub: "2",
      sup: String(nextDepth),
      depth: nextDepth,
      bound: rightBound,
      matrix: rightRed.matrix,
      rowIds: current.rowIds.slice(),
      colIds: current.colIds.slice(),
      redInfo: rightRed,
      included: current.included.slice(),
      leftId: null,
      rightId: null,
      isBest: false,
      leafPairsText: ""
    };

    // ЛЕВАЯ ВЕТВЬ: дугу i -> j включаем в маршрут.
    // Удаляем соответствующую строку и столбец: из i уже выехали,
    // в j уже приехали. Также блокируем возможный преждевременный цикл.
    const leftInc = current.included.concat([[i, j]]);
    const leftMat = cloneMat(current.matrix);
    blockSubcycle(leftMat, leftInc, i, j);
    const nextRows = current.rowIds.filter(r => r !== i);
    const nextCols = current.colIds.filter(c => c !== j);
    const leftRed = reduceActive(leftMat, nextRows, nextCols);
    const leftBound = current.bound + leftRed.reductionCost;

    const leftNode = {
      id: nodeCounter++,
      sub: "1",
      sup: String(nextDepth),
      depth: nextDepth,
      bound: leftBound,
      matrix: leftRed.matrix,
      rowIds: nextRows,
      colIds: nextCols,
      redInfo: leftRed,
      included: leftInc,
      leftId: null,
      rightId: null,
      isBest: false,
      leafPairsText: ""
    };

    current.leftId = leftNode.id;
    current.rightId = rightNode.id;

    nodes.push(leftNode, rightNode);
    edgesTree.push({ from: current.id, to: leftNode.id, i: i + 1, j: j + 1, barred: false });
    edgesTree.push({ from: current.id, to: rightNode.id, i: i + 1, j: j + 1, barred: true });

    steps.push({
      title: `Шаг ${current.depth}: приведение`,
      metrics: [
        { label: `∑hᵢ = ${current.redInfo.sumH}`, isBound: false },
        { label: `∑Hⱼ = ${current.redInfo.sumHJ}`, isBound: false },
        { label: `ξ = ${current.bound}`, isBound: true }
      ],
      tableHTML: buildMatrixTableHTML(current.matrix, current.rowIds, current.colIds, current.redInfo.h, current.redInfo.H, alpha, beta, best),
      thetaHTML: buildThetaColumnHTML(candidates, theta, best),
      footer: `Выбрана дуга <strong>(${i + 1},${j + 1})</strong> с Θ = ${theta}. Оценки потомков: ξ(левая) = <strong>${leftBound}</strong>, ξ(правая) = <strong>${rightBound}</strong>.`
    });

    // Добавляем оба новых варианта в очередь для дальнейшей проверки.
    queue.push(leftNode, rightNode);
  }

  // Восстанавливаем путь от лучшего конечного узла к корню,
  // чтобы выделить найденную оптимальную ветвь на дереве.
  const bestEdgeSet = new Set();
  if (bestNodeId !== null) {
    const parentMap = new Map();
    edgesTree.forEach(e => parentMap.set(e.to, e));
    let cur = bestNodeId;
    const pathNodes = new Set([cur]);
    while (parentMap.has(cur)) {
      const ed = parentMap.get(cur);
      bestEdgeSet.add(`${ed.from}->${ed.to}`);
      cur = ed.from;
      pathNodes.add(cur);
    }
    nodes.forEach(n => { if (pathNodes.has(n.id)) n.isBest = true; });
  }

  // По выбранным дугам собираем маршрут, начиная с первого города.
  let routeStr = "—";
  if (bestEdges) {
    const map = new Map(bestEdges.map(([a, b]) => [a, b]));
    const route = [0];
    let cur = 0;
    for (let s = 0; s < n; s++) {
      cur = map.get(cur);
      if (cur === undefined) break;
      route.push(cur);
    }
    routeStr = route.map(x => x + 1).join(" → ");
  }

  return { nodes, edgesTree, bestEdgeSet, steps, bestCost, routeStr, bestNodeId };
}

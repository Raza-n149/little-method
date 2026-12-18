// Управление кнопками и запуск решения.

function showError(message) {
  const errorBox = document.getElementById("errorBox");
  errorBox.textContent = message;
  errorBox.style.display = "block";
}

function clearError() {
  const errorBox = document.getElementById("errorBox");
  errorBox.textContent = "";
  errorBox.style.display = "none";
}

window.addEventListener("error", event => {
  showError("Ошибка скрипта: " + event.message + " (строка " + event.lineno + ")");
});

function loadSample() {
  clearError();
  document.getElementById("matrixInput").value = SAMPLE_MATRIX
    .map(row => row.map(value => value >= INF / 2 ? "-" : value).join(" "))
    .join("\\n");
}

function focusCustomInput() {
  clearError();
  document.getElementById("outputCard").style.display = "none";
  const input = document.getElementById("matrixInput");
  input.value = "";
  input.focus();
}

function clearInput() {
  clearError();
  document.getElementById("matrixInput").value = "";
  document.getElementById("outputCard").style.display = "none";
}

function solveAndRender() {
  clearError();

  try {
    const matrix = parseMatrix(document.getElementById("matrixInput").value);
    const result = solveLittle(matrix);

    displayResult(result);
    renderTree(
      result.nodes,
      result.edgesTree,
      result.bestEdgeSet,
      result.bestCost,
      result.bestNodeId
    );
  } catch (error) {
    showError(error.message);
  }
}

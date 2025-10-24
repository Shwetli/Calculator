(() => {
  const displayEl = document.getElementById('display');
  const themeSelect = document.getElementById('themeSelect');
  const toggleSci = document.getElementById('toggleSci');
  const sciPanel = document.getElementById('sciPanel');
  const historyList = document.getElementById('historyList');
  const angleModeBtn = document.getElementById('angleModeBtn');
  const modeNote = document.getElementById('modeNote');

  let displayExpr = "";
  let history = loadHistory();
  let angleMode = localStorage.getItem('calc-angle-mode') || 'rad'; // rad или deg

  const savedTheme = localStorage.getItem('calc-theme') || 'theme-light';
  setTheme(savedTheme);
  themeSelect.value = savedTheme;

  updateAngleModeUI();
  renderHistory();

  document.querySelectorAll('.buttons-grid .btn').forEach(b => b.addEventListener('click', onButtonClick));
  document.querySelectorAll('#sciPanel .btn').forEach(b => b.addEventListener('click', onSciClick));
  document.querySelectorAll('.btn.func-eq').forEach(b => b.addEventListener('click', doEquals));

  themeSelect.addEventListener('change', (e) => {
    setTheme(e.target.value);
    localStorage.setItem('calc-theme', e.target.value);
  });

  toggleSci.addEventListener('click', () => sciPanel.classList.toggle('hidden'));

  angleModeBtn.addEventListener('click', () => {
    angleMode = angleMode === 'rad' ? 'deg' : 'rad';
    localStorage.setItem('calc-angle-mode', angleMode);
    updateAngleModeUI();
  });

  historyList.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    const idx = li.dataset.index;
    const item = history[idx];
    if (!item) return;
    displayExpr = item.exprOnly;
    updateDisplay();
  });

  function onButtonClick(e) {
    const btn = e.currentTarget;
    const action = btn.dataset.action;
    const val = btn.dataset.value;
    if (action === 'clear') return (displayExpr = "", updateDisplay());
    if (action === 'clear-entry') return (displayExpr = displayExpr.slice(0, -1), updateDisplay());
    if (action === 'history-clear') return (history = [], saveHistory(), renderHistory());
    if (val) insertToDisplay(val);
  }

  function onSciClick(e) {
    const btn = e.currentTarget;
    const val = btn.dataset.value;
    const action = btn.dataset.action;
    if (action === 'fact') {
      try {
        const v = evaluateExpression(displayExpr);
        const n = Math.round(v);
        if (n < 0) return showTemp("Грешка: отрицателно!");
        const res = factorial(n);
        pushHistory(displayExpr, res);
        displayExpr = String(res);
        updateDisplay();
      } catch { showTemp("Грешка"); }
      return;
    }
    if (val) insertToDisplay(val);
  }

  function insertToDisplay(token) {
    if (token === 'pi') displayExpr += 'π';
    else if (token === 'e') displayExpr += 'e';
    else if (token === '^2') displayExpr += '²';
    else if (token === '^3') displayExpr += '³';
    else displayExpr += token;
    updateDisplay();
  }

  function updateDisplay() { displayEl.textContent = displayExpr || "0"; }

  function doEquals() {
    if (!displayExpr) return;
    try {
      const result = evaluateExpression(displayExpr);
      pushHistory(displayExpr, result);
      displayExpr = formatResult(result);
      updateDisplay();
    } catch { showTemp("Грешка"); }
  }

  function evaluateExpression(display) {
    if (!display) return 0;
    let s = display.replace(/²/g, '**2')
                   .replace(/³/g, '**3')
                   .replace(/×/g, '*')
                   .replace(/÷/g, '/')
                   .replace(/−/g, '-')
                   .replace(/π/g, 'Math.PI')
                   .replace(/\be\b/g, 'Math.E')
                   .replace(/\^/g, '**');

    // триг функции: sin, cos, tan (зависи от режим)
    if (angleMode === 'deg') {
      s = s.replace(/sin\(/g, 'Math.sin((Math.PI/180)*')
           .replace(/cos\(/g, 'Math.cos((Math.PI/180)*')
           .replace(/tan\(/g, 'Math.tan((Math.PI/180)*');
    } else {
      s = s.replace(/sin\(/g, 'Math.sin(')
           .replace(/cos\(/g, 'Math.cos(')
           .replace(/tan\(/g, 'Math.tan(');
    }

    s = s.replace(/log\(/g, 'Math.log10(')
         .replace(/ln\(/g, 'Math.log(')
         .replace(/sqrt\(/g, 'Math.sqrt(');

    const fn = new Function(`return (${s});`);
    const res = fn();
    if (!isFinite(res)) throw new Error("Invalid");
    return res;
  }

  function formatResult(num) {
    if (Math.abs(num) < 1e-12) return "0";
    if (Math.abs(num) > 1e12) return num.toExponential(8);
    return String(Number.isInteger(num) ? num : parseFloat(num.toFixed(10)));
  }

  function factorial(n) {
    if (n < 0) throw new Error('neg');
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  }

  function pushHistory(expr, result) {
    const item = { exprOnly: expr, result: formatResult(result) };
    history.unshift(item);
    if (history.length > 100) history.pop();
    saveHistory();
    renderHistory();
  }

  function renderHistory() {
    historyList.innerHTML = "";
    history.forEach((h, idx) => {
      const li = document.createElement('li');
      li.dataset.index = idx;
      li.innerHTML = `<strong>${escapeHtml(h.exprOnly)}</strong> = <span>${escapeHtml(h.result)}</span>`;
      historyList.appendChild(li);
    });
  }

  function saveHistory() { localStorage.setItem('calc-history', JSON.stringify(history)); }
  function loadHistory() {
    try { return JSON.parse(localStorage.getItem('calc-history')) || []; }
    catch { return []; }
  }

  function setTheme(cls) {
    document.body.classList.remove('theme-light','theme-dark','theme-blue','theme-green');
    document.body.classList.add(cls);
  }

  function updateAngleModeUI() {
    if (angleMode === 'rad') {
      angleModeBtn.textContent = 'Радиани';
      modeNote.textContent = "Триг функциите използват радиани.";
    } else {
      angleModeBtn.textContent = 'Градуси';
      modeNote.textContent = "Триг функциите използват градуси.";
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[c]));
  }

  function showTemp(msg) {
    const old = displayEl.textContent;
    displayEl.textContent = msg;
    setTimeout(() => updateDisplay(), 1000);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key >= '0' && e.key <= '9') insertToDisplay(e.key);
    else if (['.', '+', '-', '*', '/'].includes(e.key)) insertToDisplay(e.key === '*' ? '×' : e.key === '/' ? '÷' : e.key);
    else if (e.key === 'Enter' || e.key === '=') doEquals();
    else if (e.key === 'Backspace') displayExpr = displayExpr.slice(0, -1), updateDisplay();
  });

  updateDisplay();
})();

(function () {
  'use strict';

  var STORAGE_KEYS = {
    transactions: 'ebv-transactions',
    limit: 'ebv-limit',
    sort: 'ebv-sort',
    theme: 'ebv-theme'
  };

  var CATEGORIES = {
    Food: { color: '#ff8a3d', emoji: '🍜' },
    Transport: { color: '#3d8bff', emoji: '🚌' },
    Fun: { color: '#b25cff', emoji: '🎮' }
  };
  var CATEGORY_NAMES = Object.keys(CATEGORIES);

  var TRASH_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg>';

  var currency = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 });
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var state = {
    transactions: loadTransactions(),
    limit: Number(localStorage.getItem(STORAGE_KEYS.limit)) || 0,
    sort: localStorage.getItem(STORAGE_KEYS.sort) || 'newest',
    displayedTotal: 0,
    lastAddedId: null,
    lastDeleted: null
  };

  var chart = null;
  var toastTimer = null;

  var els = {
    form: document.getElementById('transaction-form'),
    name: document.getElementById('item-name'),
    amount: document.getElementById('amount'),
    chips: document.getElementById('category-chips'),
    list: document.getElementById('transaction-list'),
    listEmpty: document.getElementById('list-empty'),
    listCount: document.getElementById('list-count'),
    total: document.getElementById('total-balance'),
    hero: document.getElementById('balance-card'),
    badge: document.getElementById('limit-badge'),
    statCount: document.getElementById('stat-count'),
    statTop: document.getElementById('stat-top'),
    statMax: document.getElementById('stat-max'),
    limitForm: document.getElementById('limit-form'),
    limitInput: document.getElementById('limit-input'),
    limitFill: document.getElementById('limit-fill'),
    limitText: document.getElementById('limit-text'),
    sort: document.getElementById('sort-select'),
    canvas: document.getElementById('category-chart'),
    chartWrap: document.getElementById('chart-wrap'),
    legend: document.getElementById('chart-legend'),
    chartEmpty: document.getElementById('chart-empty'),
    chartEmptyText: document.getElementById('chart-empty-text'),
    themeToggle: document.getElementById('theme-toggle'),
    greeting: document.getElementById('greeting'),
    toast: document.getElementById('toast'),
    toastText: document.getElementById('toast-text'),
    toastUndo: document.getElementById('toast-undo')
  };

  function loadTransactions() {
    try {
      var parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.transactions) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveTransactions() {
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(state.transactions));
  }

  function getTotal() {
    return state.transactions.reduce(function (sum, t) { return sum + t.amount; }, 0);
  }

  function getTotalsByCategory() {
    var totals = {};
    CATEGORY_NAMES.forEach(function (c) { totals[c] = 0; });
    state.transactions.forEach(function (t) {
      totals[t.category] = (totals[t.category] || 0) + t.amount;
    });
    return totals;
  }

  function getSortedTransactions() {
    var list = state.transactions.slice();
    var byNewest = function (a, b) { return b.createdAt - a.createdAt; };

    switch (state.sort) {
      case 'oldest':
        return list.sort(function (a, b) { return a.createdAt - b.createdAt; });
      case 'amount-desc':
        return list.sort(function (a, b) { return b.amount - a.amount; });
      case 'amount-asc':
        return list.sort(function (a, b) { return a.amount - b.amount; });
      case 'category':
        return list.sort(function (a, b) { return a.category.localeCompare(b.category) || byNewest(a, b); });
      default:
        return list.sort(byNewest);
    }
  }

  function formatDate(timestamp) {
    var date = new Date(timestamp);
    var today = new Date();
    var yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    var time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    if (date.toDateString() === today.toDateString()) return 'Today, ' + time;
    if (date.toDateString() === yesterday.toDateString()) return 'Yesterday, ' + time;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function setGreeting() {
    var hour = new Date().getHours();
    var part = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    var day = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    els.greeting.textContent = part + ' · ' + day;
  }

  function animateTotal(to) {
    var from = state.displayedTotal;
    state.displayedTotal = to;

    if (reduceMotion || from === to) {
      els.total.textContent = currency.format(to);
      return;
    }

    var start = null;
    var duration = 600;
    function step(now) {
      if (start === null) start = now;
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      els.total.textContent = currency.format(from + (to - from) * eased);
      if (progress < 1 && state.displayedTotal === to) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);

    setTimeout(function () {
      if (state.displayedTotal === to) els.total.textContent = currency.format(to);
    }, duration + 50);
  }

  function render() {
    renderBalance();
    renderList();
    renderChart();
  }

  function renderBalance() {
    var total = getTotal();
    animateTotal(total);

    var totals = getTotalsByCategory();
    var top = CATEGORY_NAMES.reduce(function (best, c) { return totals[c] > totals[best] ? c : best; }, CATEGORY_NAMES[0]);
    var biggest = state.transactions.reduce(function (max, t) { return t.amount > max ? t.amount : max; }, 0);

    els.statCount.textContent = state.transactions.length;
    els.statTop.textContent = total > 0 ? CATEGORIES[top].emoji + ' ' + top : '—';
    els.statMax.textContent = biggest > 0 ? currency.format(biggest) : '—';

    if (state.limit > 0) {
      var ratio = total / state.limit;
      var over = total > state.limit;

      els.limitFill.style.width = Math.min(ratio, 1) * 100 + '%';
      els.limitFill.classList.toggle('warn', !over && ratio >= 0.8);
      els.limitFill.classList.toggle('over', over);
      els.hero.classList.toggle('over-limit', over);
      els.badge.hidden = !over;

      els.limitText.textContent = over
        ? 'Over your ' + currency.format(state.limit) + ' limit by ' + currency.format(total - state.limit)
        : currency.format(state.limit - total) + ' left of ' + currency.format(state.limit) +
          ' (' + Math.round(ratio * 100) + '% used)';
    } else {
      els.limitFill.style.width = '0';
      els.limitFill.classList.remove('warn', 'over');
      els.hero.classList.remove('over-limit');
      els.badge.hidden = true;
      els.limitText.textContent = 'No spending limit set';
    }
  }

  function renderList() {
    var items = getSortedTransactions();
    els.list.innerHTML = '';
    els.listCount.textContent = items.length;
    els.listEmpty.classList.toggle('hidden', items.length > 0);

    var fragment = document.createDocumentFragment();
    items.forEach(function (t) { fragment.appendChild(createTransactionItem(t)); });
    els.list.appendChild(fragment);
    state.lastAddedId = null;
  }

  function createTransactionItem(t) {
    var meta = CATEGORIES[t.category] || { color: '#999', emoji: '💸' };

    var li = document.createElement('li');
    li.className = 'tx' + (t.id === state.lastAddedId ? ' is-new' : '');
    li.dataset.id = t.id;
    li.style.setProperty('--c', meta.color);

    var icon = document.createElement('span');
    icon.className = 'tx-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = meta.emoji;

    var info = document.createElement('div');
    info.className = 'tx-info';

    var name = document.createElement('p');
    name.className = 'tx-name';
    name.textContent = t.name;
    name.title = t.name;

    var details = document.createElement('p');
    details.className = 'tx-meta';
    var cat = document.createElement('span');
    cat.className = 'tx-cat';
    cat.textContent = t.category;
    details.appendChild(cat);
    details.appendChild(document.createTextNode(' · ' + formatDate(t.createdAt)));

    info.appendChild(name);
    info.appendChild(details);

    var amount = document.createElement('span');
    amount.className = 'tx-amount';
    amount.textContent = '−' + currency.format(t.amount);

    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn-delete';
    del.innerHTML = TRASH_ICON;
    del.setAttribute('aria-label', 'Delete ' + t.name);
    del.title = 'Delete';

    li.appendChild(icon);
    li.appendChild(info);
    li.appendChild(amount);
    li.appendChild(del);
    return li;
  }

  function renderLegend(totals, total) {
    els.legend.innerHTML = '';

    CATEGORY_NAMES.forEach(function (c) {
      var pct = total ? Math.round((totals[c] / total) * 100) : 0;

      var li = document.createElement('li');
      li.className = 'legend-item';
      li.style.setProperty('--c', CATEGORIES[c].color);
      li.innerHTML =
        '<span class="legend-dot"></span>' +
        '<span class="legend-name">' + CATEGORIES[c].emoji + ' ' + c + '</span>' +
        '<span class="legend-value">' + currency.format(totals[c]) +
        '<span class="legend-pct">' + pct + '%</span></span>' +
        '<span class="legend-bar"><span style="width:' + pct + '%"></span></span>';
      els.legend.appendChild(li);
    });
  }

  function renderChart() {
    var totals = getTotalsByCategory();
    var total = getTotal();
    var hasData = state.transactions.length > 0;

    els.chartEmpty.classList.toggle('hidden', hasData);
    els.chartWrap.classList.toggle('hidden', !hasData);
    els.legend.classList.toggle('hidden', !hasData);
    if (hasData) renderLegend(totals, total);

    if (typeof Chart === 'undefined') {
      els.chartWrap.classList.add('hidden');
      if (hasData) {
        els.chartEmptyText.textContent = 'Chart could not be loaded (check your internet connection).';
        els.chartEmpty.classList.remove('hidden');
      }
      return;
    }

    var data = CATEGORY_NAMES.map(function (c) { return totals[c]; });
    var colors = CATEGORY_NAMES.map(function (c) { return CATEGORIES[c].color; });
    var surface = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim();

    if (!chart) {
      chart = new Chart(els.canvas, {
        type: 'pie',
        data: {
          labels: CATEGORY_NAMES,
          datasets: [{
            data: data,
            backgroundColor: colors,
            borderColor: surface,
            borderWidth: 3,
            hoverOffset: 12
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          layout: { padding: 8 },
          animation: { animateRotate: true, animateScale: true, duration: reduceMotion ? 0 : 700 },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#17171c',
              padding: 10,
              cornerRadius: 10,
              titleFont: { family: 'Plus Jakarta Sans', weight: '700' },
              bodyFont: { family: 'Plus Jakarta Sans' },
              callbacks: {
                label: function (ctx) {
                  var sum = ctx.dataset.data.reduce(function (a, b) { return a + b; }, 0);
                  var pct = sum ? Math.round((ctx.parsed / sum) * 100) : 0;
                  return ' ' + currency.format(ctx.parsed) + ' (' + pct + '%)';
                }
              }
            }
          }
        }
      });
      return;
    }

    chart.data.datasets[0].data = data;
    chart.data.datasets[0].borderColor = surface;
    chart.update();
  }

  function showToast(message, withUndo) {
    els.toastText.textContent = message;
    els.toastUndo.hidden = !withUndo;
    els.toast.classList.add('show');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, withUndo ? 5000 : 2500);
  }

  function hideToast() {
    els.toast.classList.remove('show');
    state.lastDeleted = null;
  }

    function parseRupiah(text) {
    var digits = String(text).split(',')[0].replace(/\D/g, '');
    return digits ? Number(digits) : NaN;
  }

    function formatRupiahInput(input) {
    var caret = input.selectionStart || 0;
    var digitsBeforeCaret = input.value.slice(0, caret).replace(/\D/g, '').length;
    var digits = input.value.split(',')[0].replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15);

    input.value = digits ? Number(digits).toLocaleString('id-ID') : '';

    var pos = 0;
    var seen = 0;
    while (pos < input.value.length && seen < digitsBeforeCaret) {
      if (/\d/.test(input.value.charAt(pos))) seen++;
      pos++;
    }
    input.setSelectionRange(pos, pos);
  }

  function setError(field, errorId, message) {
    document.getElementById(errorId).textContent = message;
    field.classList.toggle('invalid', Boolean(message));
  }

  function getSelectedCategory() {
    var checked = els.form.querySelector('input[name="category"]:checked');
    return checked ? checked.value : '';
  }

  function validateForm() {
    var name = els.name.value.trim();
    var amountRaw = els.amount.value.trim();
    var amount = Number(amountRaw);
    var category = getSelectedCategory();
    var valid = true;

    if (!name) {
      setError(els.name, 'item-name-error', 'Please enter an item name.');
      valid = false;
    } else {
      setError(els.name, 'item-name-error', '');
    }

    if (!amountRaw) {
      setError(els.amount, 'amount-error', 'Please enter an amount.');
      valid = false;
    } else if (!isFinite(amount) || amount <= 0) {
      setError(els.amount, 'amount-error', 'Amount must be a number greater than 0.');
      valid = false;
    } else {
      setError(els.amount, 'amount-error', '');
    }

    if (!CATEGORIES[category]) {
      setError(els.chips, 'category-error', 'Please choose a category.');
      valid = false;
    } else {
      setError(els.chips, 'category-error', '');
    }

    return valid ? { name: name, amount: Math.round(amount * 100) / 100, category: category } : null;
  }

  function shake(el) {
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }

  function addTransaction(data) {
    var transaction = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      name: data.name,
      amount: data.amount,
      category: data.category,
      createdAt: Date.now()
    };
    state.transactions.push(transaction);
    state.lastAddedId = transaction.id;
    saveTransactions();
    render();
    showToast(CATEGORIES[data.category].emoji + ' Added "' + data.name + '"', false);
  }

  function deleteTransaction(id) {
    var item = state.transactions.find(function (t) { return t.id === id; });
    if (!item) return;

    state.transactions = state.transactions.filter(function (t) { return t.id !== id; });
    saveTransactions();
    render();

    showToast('Deleted "' + item.name + '"', true);
    state.lastDeleted = item;
  }

  function undoDelete() {
    if (!state.lastDeleted) return;
    state.transactions.push(state.lastDeleted);
    state.lastAddedId = state.lastDeleted.id;
    saveTransactions();
    render();
    hideToast();
  }

  function setLimit(value) {
    state.limit = value > 0 ? Math.round(value * 100) / 100 : 0;
    if (state.limit) {
      localStorage.setItem(STORAGE_KEYS.limit, String(state.limit));
      showToast('Spending limit set to ' + currency.format(state.limit), false);
    } else {
      localStorage.removeItem(STORAGE_KEYS.limit);
      els.limitInput.value = '';
      showToast('Spending limit removed', false);
    }
    renderBalance();
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);

    var isDark = theme === 'dark';
    els.themeToggle.querySelector('.theme-icon').textContent = isDark ? '🌙' : '☀️';
    els.themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');

    if (chart) renderChart(); // refresh slice borders for the new background
  }

  els.form.addEventListener('submit', function (e) {
    e.preventDefault();
    var data = validateForm();
    if (!data) {
      shake(els.form);
      return;
    }

    addTransaction(data);
    els.form.reset();
    els.name.focus();
  });

  els.form.addEventListener('animationend', function () {
    els.form.classList.remove('shake');
  });

  els.name.addEventListener('input', function () {
    if (els.name.value.trim()) setError(els.name, 'item-name-error', '');
  });
  els.amount.addEventListener('input', function () {
    if (Number(els.amount.value) > 0) setError(els.amount, 'amount-error', '');
  });
  els.chips.addEventListener('change', function () {
    setError(els.chips, 'category-error', '');
  });

  els.list.addEventListener('click', function (e) {
    var btn = e.target.closest('.btn-delete');
    if (!btn) return;

    var li = btn.closest('.tx');
    var id = li.dataset.id;
    btn.disabled = true;

    if (reduceMotion) {
      deleteTransaction(id);
    } else {
      li.classList.add('removing');
      setTimeout(function () { deleteTransaction(id); }, 200);
    }
  });

  els.toastUndo.addEventListener('click', undoDelete);

  els.sort.addEventListener('change', function () {
    state.sort = els.sort.value;
    localStorage.setItem(STORAGE_KEYS.sort, state.sort);
    renderList();
  });

  els.limitForm.addEventListener('submit', function (e) {
    e.preventDefault();
    setLimit(Number(els.limitInput.value));
  });

  els.themeToggle.addEventListener('click', function () {
    var current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  els.sort.value = state.sort;
  if (!els.sort.value) els.sort.value = state.sort = 'newest';
  if (state.limit) els.limitInput.value = state.limit;

  setGreeting();
  applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
  render();
})();

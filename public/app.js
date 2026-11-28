let currencies = [];
let debounceTimer;
let activeController = null;

// Fetch currency codes from backend and populate all dropdowns
async function loadCurrencies() {
    try {
        const response = await fetch('/codes');
        if (!response.ok) return;

        currencies = await response.json();

        populateSelect(document.getElementById('from'));

        const toSelect = document.getElementById('to');
        populateSelect(toSelect);
        if (toSelect.options.length > 1) {
            toSelect.selectedIndex = 1; // Default to second currency so 'from' and 'to' differ
        }

        document.querySelectorAll('.fav-from, .fav-to').forEach(populateSelect);
        loadFavoritesIntoDropdowns();
    } catch (err) {
        console.error('Failed to load currencies:', err);
    }
}

// Fill a <select> element with currency options
function populateSelect(select) {
    if (!select) return;
    select.innerHTML = '';

    for (const currency of currencies) {
        const code = currency.Code || currency.code;
        const name = currency.Name || currency.name;
        if (!code) continue;

        const option = document.createElement('option');
        option.value = code;
        option.textContent = name ? `${code} - ${name}` : code;
        select.appendChild(option);
    }
}

// Wait 400ms after typing stops before calling the API
function scheduleConvert() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(convert, 400);
}

// Validate inputs and fetch converted amount
async function convert() {
    const amountRaw = document.getElementById('amount').value.trim();
    const amount = parseFloat(amountRaw);
    const from = document.getElementById('from').value;
    const to = document.getElementById('to').value;
    const resultDiv = document.getElementById('result');

    // Block empty, invalid, zero, or negative inputs
    if (!amountRaw || Number.isNaN(amount) || amount <= 0 || !from || !to) {
        resultDiv.textContent = '';
        return;
    }

    // Handle identical currencies locally to save an API call
    if (from === to) {
        const formatted = amount.toFixed(2);
        resultDiv.textContent = `${amountRaw} ${from} = ${formatted} ${to}`;
        return;
    }

    // Cancel any previous in-flight request to prevent race conditions
    if (activeController) {
        activeController.abort();
    }
    activeController = new AbortController();

    try {
        const params = new URLSearchParams({
            amount: amountRaw,
            from,
            to,
        });

        const response = await fetch(`/convert?${params.toString()}`, {
            signal: activeController.signal,
        });

        if (!response.ok) {
            resultDiv.textContent = 'Conversion failed';
            return;
        }

        const data = await response.json();
        const result = Number(data.Result).toFixed(2);
        resultDiv.textContent = `${amountRaw} ${from} = ${result} ${to}`;

        saveToHistory({ amount: amountRaw, from, to, result });
    } catch (err) {
        if (err.name !== 'AbortError') {
            resultDiv.textContent = 'Conversion failed';
        }
    }
}

// Read conversion history from localStorage safely
function loadHistory() {
    try {
        const raw = localStorage.getItem('history');
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        localStorage.removeItem('history');
        return [];
    }
}

// Save conversion to history (skip consecutive duplicates, cap at 5)
function saveToHistory(entry) {
    const history = loadHistory();
    const latest = history[0];

    if (
        latest &&
        latest.amount === entry.amount &&
        latest.from === entry.from &&
        latest.to === entry.to
    ) {
        return;
    }

    history.unshift(entry);
    if (history.length > 5) {
        history.pop();
    }

    localStorage.setItem('history', JSON.stringify(history));
    renderHistory();
}

// Render history items in the DOM
function renderHistory() {
    const history = loadHistory();
    const historyList = document.getElementById('history-list');
    if (!historyList) return;

    historyList.innerHTML = '';

    for (const entry of history) {
        const item = document.createElement('div');
        item.textContent = `${entry.amount} ${entry.from} = ${entry.result} ${entry.to}`;
        historyList.appendChild(item);
    }
}

// Read saved favorite pairs from localStorage safely
function loadFavorites() {
    try {
        const raw = localStorage.getItem('favorites');
        const parsed = raw ? JSON.parse(raw) : [null, null, null];
        return Array.isArray(parsed) ? parsed :
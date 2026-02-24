let lastPrice = 0;
let priceOneMinuteAgo = 0;
let priceHistory = [];
let labels = [];
let binanceSocket = null;

// 1. Configuración del Gráfico
const ctx = document.getElementById('cryptoChart').getContext('2d');
const chart = new Chart(ctx, {
    type: 'line',
    data: {
        labels: labels,
        datasets: [{
            data: priceHistory,
            borderColor: '#06b6d4',
            borderWidth: 3,
            pointRadius: 0,
            fill: true,
            backgroundColor: 'rgba(6, 182, 212, 0.1)',
            tension: 0.4
        }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            x: { display: false },
            y: { 
                grid: { color: 'rgba(255, 255, 255, 0.05)' },
                ticks: { color: 'rgba(255, 255, 255, 0.2)', font: { size: 10 } }
            }
        }
    }
});

// 2. Función de Conexión y Lógica de Precio
function connectToCrypto(symbol) {
    if (binanceSocket) {
        binanceSocket.close();
        priceHistory.length = 0;
        labels.length = 0;
        priceOneMinuteAgo = 0;
        chart.update();
    }

    binanceSocket = new WebSocket(`wss://stream.binance.com:9443/ws/${symbol}@trade`);

    binanceSocket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        const currentPrice = parseFloat(data.p);
        const now = new Date().toLocaleTimeString();

        // Actualizar precio principal
        const priceDisplay = document.getElementById('btc-price');
        priceDisplay.innerText = `$ ${currentPrice.toLocaleString(undefined, {minimumFractionDigits: 2})}`;

        // Actualizar gráfico cada 5 segundos
        if (labels.length === 0 || labels[labels.length - 1] !== now) {
            priceHistory.push(currentPrice);
            labels.push(now);
            if (priceHistory.length > 20) { priceHistory.shift(); labels.shift(); }
            chart.update('none');

            // --- Lógica de Registro (Log) ---
            // Solo logueamos cada vez que se actualiza el gráfico (cada 5 seg aprox)
            const logContainer = document.getElementById('price-log');
            const newLog = document.createElement('div');
            newLog.className = "flex justify-between border-b border-white/5 pb-1";
            newLog.innerHTML = `<span>${now}</span> <span class="text-emerald-400 italic font-bold">$${currentPrice.toFixed(2)}</span>`;
            
            logContainer.prepend(newLog);
            if (logContainer.children.length > 5) logContainer.lastChild.remove();
        }

        // --- Lógica de Stop Loss ---
        const stopLoss = parseFloat(document.getElementById('stop-loss').value);
        if (stopLoss > 0 && currentPrice <= stopLoss) {
            document.body.style.backgroundColor = "#450a0a"; // Rojo oscuro (red-950)
        } else {
            document.body.style.backgroundColor = "#021518"; // Tu verde oscuro original
        }

        // Calculadora P&L
        calculatePNL(currentPrice);

        if (priceOneMinuteAgo === 0) priceOneMinuteAgo = currentPrice;
    };
}

// 3. Calculadora de Ganancias (Sin cambios, está perfecta)
function calculatePNL(currentPrice) {
    const invested = parseFloat(document.getElementById('invested-amount').value);
    const buyPrice = parseFloat(document.getElementById('buy-price').value);
    const pnlContainer = document.getElementById('pnl-container');
    const pnlValue = document.getElementById('pnl-value');

    if (invested > 0 && buyPrice > 0) {
        pnlContainer.classList.remove('hidden');
        const currentPNL = ((currentPrice / buyPrice) * invested) - invested;
        const pnlPercentage = ((currentPrice - buyPrice) / buyPrice) * 100;

        pnlValue.innerText = `${currentPNL >= 0 ? '+' : ''}$${currentPNL.toFixed(2)} (${pnlPercentage.toFixed(2)}%)`;
        pnlValue.className = `text-2xl font-black italic tracking-tighter ${currentPNL >= 0 ? 'text-emerald-400' : 'text-red-400'}`;
    } else {
        pnlContainer.classList.add('hidden');
    }
}

// 4. Intervalo de Señal cada 1 minuto
setInterval(() => {
    const priceDisplay = document.getElementById('btc-price');
    const currentPrice = parseFloat(priceDisplay.innerText.replace(/[$,]/g, ''));
    if (isNaN(currentPrice) || priceOneMinuteAgo === 0) return;

    const text = document.getElementById('signal-text');
    const card = document.getElementById('signal-card');

    if (currentPrice < priceOneMinuteAgo) {
        text.innerText = "¡COMPRA!";
        text.className = "text-2xl font-black italic uppercase text-emerald-400";
        card.style.borderColor = "rgba(16, 185, 129, 0.5)";
    } else {
        text.innerText = "¡VENDE!";
        text.className = "text-2xl font-black italic uppercase text-red-400";
        card.style.borderColor = "rgba(239, 68, 68, 0.5)";
    }
    priceOneMinuteAgo = currentPrice;
}, 60000);

document.getElementById('crypto-select').addEventListener('change', (e) => connectToCrypto(e.target.value));
connectToCrypto('btcusdt');
const $ = (id) => document.getElementById(id);
const state = {
  symbol: 'BTCUSDT',
  interval: '1d',
  candles: [],
  ticker: null,
  demo: true,
  requestId: 0
};
const names = { BTCUSDT: 'Bitcoin', ETHUSDT: 'Ethereum', SOLUSDT: 'Solana', BNBUSDT: 'BNB' };
const intervalConfig = { '1h': { api: '1m', count: 60, label: '1 hour' }, '4h': { api: '5m', count: 48, label: '4 hours' }, '1d': { api: '15m', count: 96, label: '1 day' }, '1w': { api: '1h', count: 168, label: '1 week' } };
const seedPrices = { BTCUSDT: 67428.15, ETHUSDT: 3521.42, SOLUSDT: 178.36, BNBUSDT: 592.81 };

function makeDemo() {
  const base = seedPrices[state.symbol];
  let previous = base * .86;
  state.candles = Array.from({ length: 100 }, (_, i) => {
    const drift = .0012 + Math.sin(i / 8) * .0018;
    const close = previous * (1 + drift + (Math.random() - .5) * .018);
    const candle = { time: Date.now() - (99 - i) * 3600000, open: previous, high: Math.max(previous, close) * (1 + Math.random() * .008), low: Math.min(previous, close) * (1 - Math.random() * .008), close, volume: 250000 + Math.random() * 1800000 };
    previous = close;
    return candle;
  });
  const last = state.candles.at(-1).close;
  state.ticker = { lastPrice: last, priceChangePercent: (last / state.candles[76].close - 1) * 100, highPrice: Math.max(...state.candles.slice(-24).map(x => x.high)), quoteVolume: state.candles.slice(-24).reduce((s, x) => s + x.volume, 0) };
  state.demo = true;
  render();
}

async function loadMarket() {
  const requestId = ++state.requestId;
  $('market-state').textContent = 'LOADING';
  try {
    const config = intervalConfig[state.interval];
    const [tickerResponse, candlesResponse] = await Promise.all([
      fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${state.symbol}`),
      fetch(`https://api.binance.com/api/v3/klines?symbol=${state.symbol}&interval=${config.api}&limit=${config.count}`)
    ]);
    if (!tickerResponse.ok || !candlesResponse.ok) throw new Error('Market data unavailable');
    const [ticker, rows] = await Promise.all([tickerResponse.json(), candlesResponse.json()]);
    if (requestId !== state.requestId) return;
    state.ticker = ticker;
    state.candles = rows.map(row => ({ time: row[0], open: +row[1], high: +row[2], low: +row[3], close: +row[4], volume: +row[7] }));
    state.demo = false;
    render();
  } catch (error) {
    if (requestId !== state.requestId) return;
    makeDemo();
    $('market-state').textContent = 'DEMO MODE';
    $('connection-label').textContent = 'DEMO DATA';
  }
}

function sma(values, length) { if (values.length < length) return values.at(-1) || 0; return values.slice(-length).reduce((sum, value) => sum + value, 0) / length; }
function ema(values, length) {
  if (!values.length) return 0;
  const alpha = 2 / (length + 1);
  return values.slice(1).reduce((current, value) => current + alpha * (value - current), values[0]);
}
function rsi(values, length = 14) {
  const changes = values.slice(1).map((v, i) => v - values[i]);
  const recent = changes.slice(-length);
  const gains = recent.reduce((sum, x) => sum + Math.max(0, x), 0) / length;
  const losses = recent.reduce((sum, x) => sum + Math.max(0, -x), 0) / length;
  if (!losses) return 100;
  return 100 - 100 / (1 + gains / losses);
}
function money(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n < 10 ? 3 : 2, maximumFractionDigits: n < 10 ? 3 : 2 });
}
function shortMoney(value) { const n = Number(value); return '$' + (n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n.toLocaleString('en-US', { maximumFractionDigits: 0 })); }
function render() {
  const values = state.candles.map(x => x.close);
  const ticker = state.ticker || {};
  const change = Number(ticker.priceChangePercent);
  const ema20 = ema(values, 20), sma50 = sma(values, 50), current = values.at(-1);
  const strength = rsi(values);
  $('price').textContent = money(ticker.lastPrice);
  $('price-note').textContent = state.demo ? 'Illustrative sample data' : 'Live market quote';
  $('change').textContent = (change >= 0 ? '+' : '') + (Number.isFinite(change) ? change.toFixed(2) : '—') + '%';
  $('change').className = change >= 0 ? 'positive' : 'negative';
  $('high').textContent = money(ticker.highPrice);
  $('volume').textContent = shortMoney(ticker.quoteVolume);
  $('chart-title').innerHTML = `${names[state.symbol]} <span>·</span> ${intervalConfig[state.interval].label}`;
  $('updated-at').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  $('market-state').textContent = state.demo ? 'DEMO MODE' : 'LIVE MARKET';
  $('connection-label').textContent = state.demo ? 'DEMO DATA' : 'BINANCE CONNECTED';
  $('rsi-value').textContent = strength.toFixed(1);
  $('rsi-marker').style.left = `${Math.min(100, Math.max(0, strength))}%`;
  const rsiBadge = $('rsi-badge');
  rsiBadge.textContent = strength >= 70 ? 'OVERBOUGHT' : strength <= 30 ? 'OVERSOLD' : 'NEUTRAL';
  rsiBadge.className = 'badge ' + (strength >= 70 ? 'warn' : strength <= 30 ? 'good' : 'neutral');
  $('ema20').textContent = money(ema20);
  $('sma50').textContent = money(sma50);
  const bullish = current >= ema20 && ema20 >= sma50;
  $('trend-badge').textContent = bullish ? 'BULLISH' : current < ema20 && ema20 < sma50 ? 'BEARISH' : 'MIXED';
  $('trend-badge').className = 'badge ' + (bullish ? 'good' : current < ema20 && ema20 < sma50 ? 'warn' : 'neutral');
  $('trend-summary').textContent = bullish ? 'Price is above the 20-period EMA, which is above the 50-period SMA.' : current < ema20 && ema20 < sma50 ? 'Price is below both moving averages, with short-term trend below the 50-period average.' : 'Moving averages show a mixed trend. Watch for confirmation across multiple timeframes.';
  drawChart();
}

function drawChart() {
  const canvas = $('price-chart'), ctx = canvas.getContext('2d'), box = canvas.getBoundingClientRect(), ratio = window.devicePixelRatio || 1;
  if (!box.width || !box.height || state.candles.length < 2) return;
  canvas.width = box.width * ratio; canvas.height = box.height * ratio; ctx.scale(ratio, ratio);
  const W = box.width, H = box.height, pad = { l: 8, r: 66, t: 12, b: 24 };
  const count = intervalConfig[state.interval].count;
  const candles = state.candles.slice(-count);
  if (candles.length < 2) candles.push(...state.candles.slice(-2));
  const min = Math.min(...candles.map(c => c.low)), max = Math.max(...candles.map(c => c.high)), range = max - min || 1;
  const x = i => pad.l + i * (W - pad.l - pad.r) / (candles.length - 1);
  const y = val => pad.t + (max - val) * (H - pad.t - pad.b) / range;
  ctx.font = '9px DM Mono, monospace'; ctx.textAlign = 'left';
  for (let i = 0; i <= 4; i++) { const yy = pad.t + i * (H - pad.t - pad.b) / 4, val = max - i * range / 4; ctx.strokeStyle = '#27313c'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(pad.l, yy); ctx.lineTo(W - pad.r + 5, yy); ctx.stroke(); ctx.fillStyle = '#788592'; ctx.fillText(money(val), W - pad.r + 12, yy + 3); }
  const line = (vals, color, width) => { ctx.beginPath(); vals.forEach((v, i) => i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v))); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); };
  const closes = candles.map(c => c.close), emaLine = [];
  closes.forEach((v, i) => emaLine.push(ema(closes.slice(0, i + 1), 20)));
  const gradient = ctx.createLinearGradient(0, pad.t, 0, H - pad.b); gradient.addColorStop(0, 'rgba(57,214,160,.17)'); gradient.addColorStop(1, 'rgba(57,214,160,0)');
  ctx.beginPath(); closes.forEach((v, i) => i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v))); ctx.lineTo(x(closes.length - 1), H - pad.b); ctx.lineTo(x(0), H - pad.b); ctx.closePath(); ctx.fillStyle = gradient; ctx.fill();
  line(emaLine, '#81a9ff', 1.3); line(closes, '#39d6a0', 2);
  const lastX = x(closes.length - 1), lastY = y(closes.at(-1)); ctx.beginPath(); ctx.arc(lastX, lastY, 3, 0, Math.PI * 2); ctx.fillStyle = '#39d6a0'; ctx.fill();
  $('chart-range').textContent = `${money(min)} — ${money(max)}`;
  canvas.onmousemove = event => {
    const rect = canvas.getBoundingClientRect(), mouseX = event.clientX - rect.left;
    const index = Math.max(0, Math.min(candles.length - 1, Math.round((mouseX - pad.l) / (W - pad.l - pad.r) * (candles.length - 1))));
    const candle = candles[index], tooltip = $('chart-tooltip');
    tooltip.innerHTML = `${new Date(candle.time).toLocaleString()}<br>Close ${money(candle.close)}`;
    tooltip.style.display = 'block'; tooltip.style.left = `${Math.min(W - 170, Math.max(5, x(index) + 10))}px`; tooltip.style.top = `${Math.max(3, y(candle.close) - 42)}px`;
  };
  canvas.onmouseleave = () => $('chart-tooltip').style.display = 'none';
}

$('asset').addEventListener('change', event => { state.symbol = event.target.value; loadMarket(); });
document.querySelectorAll('[data-interval]').forEach(button => button.addEventListener('click', () => {
  document.querySelector('.range-picker .selected')?.classList.remove('selected'); button.classList.add('selected'); state.interval = button.dataset.interval; loadMarket();
}));
$('refresh').addEventListener('click', loadMarket);
window.addEventListener('resize', drawChart);
makeDemo(); loadMarket();

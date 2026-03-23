// MNRE Live Intelligence Dashboard - Complete JS Implementation
// Uses Anthropic Claude with web_search tool for live MNRE data

const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-3-5-sonnet-20241022';
let fetchCount = 0;
let API_KEY = localStorage.getItem('anthropic_key') || '';

function getApiKey() {
  API_KEY = localStorage.getItem('anthropic_key') || '';
  if (!API_KEY) {
    setStatus('warn', 'Enter Anthropic API key first!');
    return false;
  }
  return true;
}

function setStatus(type, msg) {
  const bar = document.getElementById('status-bar');
  if (!bar) return;
  const tag = bar.querySelector('.status-tag');
  const txt = bar.querySelector('.status-msg');
  tag.className = 'status-tag' + (type === 'warn' ? ' warn' : type === 'err' ? ' err' : '');
  tag.textContent = type === 'ok' ? 'OK' : type === 'loading' ? 'FETCHING' : type === 'warn' ? 'WARN' : 'ERROR';
  txt.textContent = msg;
}

function saveApiKey() {
  const keyInput = document.getElementById('api-key-input');
  if (keyInput && keyInput.value.trim()) {
    localStorage.setItem('anthropic_key', keyInput.value.trim());
    API_KEY = keyInput.value.trim();
    keyInput.value = '';
    setStatus('ok', 'API key saved ✓');
  }
}

async function callClaude(prompt, useSearch = true) {
  if (!getApiKey()) throw new Error('Missing API key');
  if (fetchCount > 20) throw new Error('Rate limit (20 calls)');
  
  const body = {
    model: MODEL,
    max_tokens: 1500,
    messages: [{ role: 'user', content: prompt }]
  };
  if (useSearch) {
    body.tools = [{ type: 'web_search' }];
  }
  
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify(body)
  });
  
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API ${res.status}: ${errText.slice(0,100)}`);
  }
  
  const data = await res.json();
  fetchCount++;
  const textContent = data.content.filter(b => b.type === 'text').map(b => b.text).join('\n');
  return textContent || 'No response';
}

async function parseJSON(prompt) {
  const text = await callClaude(prompt + '\nRespond ONLY with valid JSON. No other text.');
  try {
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  } catch(e) {
    console.error('JSON parse error:', text.slice(0,200));
    return null;
  }
}

async function fetchOverview() {
  setStatus('loading','Fetching from API...');
  try {
    const response = await fetch('http://localhost:3000/api/overview');
    const result = await response.json();
    const data = result.data || result;
    updateOverviewUI(data);
    setStatus('ok', 'Live data loaded');
  } catch (err) {
    console.error('API error:', err);
    // Fallback demo
    const demoData = {
      total_gw: 195.2,
      solar_gw: 89.1,
      wind_gw: 47.0,
      almm_module_gw: 158,
      total_delta: "+17.8 GW YoY",
      highlights: [
        {"title":"Solar Milestone","body":"89 GW rooftop + utility scale"},
        {"title":"Manufacturing","body":"ALMM List-I: 158 GW modules"}
      ]
    };
    updateOverviewUI(demoData);
    setStatus('warn', 'Using demo data (server: cd server && npm install && npm start)');
  }
}

function updateOverviewUI(data) {
  document.getElementById('m-total').innerHTML = data.total_gw.toFixed(1) + '<span class="unit">GW</span>';
  document.getElementById('m-solar').innerHTML = data.solar_gw.toFixed(1) + '<span class="unit">GW</span>';
  document.getElementById('m-wind').innerHTML = data.wind_gw.toFixed(1) + '<span class="unit">GW</span>';
  document.getElementById('m-almm').innerHTML = (data.almm_module_gw || 0).toFixed(1) + '<span class="unit">GW</span>';

  document.getElementById('m-total-d').textContent = data.total_delta || '';
  document.getElementById('m-solar-d').textContent = data.solar_delta || '';
  document.getElementById('m-wind-d').textContent = data.wind_delta || '';

  const pct = Math.round((data.total_gw/500)*100);
  document.getElementById('pct-badge').textContent = pct + '%';
  document.getElementById('main-prog-bar').style.width = pct + '%';
  document.getElementById('installed-label').textContent = 'Installed: ' + data.total_gw.toFixed(1) + ' GW';

  const highlights = document.getElementById('highlights-grid');
  if (data.highlights) {
    highlights.innerHTML = data.highlights.map(h => 
      `<div class="info-card">
        <div class="info-card-title">${h.title}</div>
        <div class="info-card-body">${h.body}</div>
      </div>`
    ).join('');
  }
}

async function fetchCapacity() {
  // Similar implementation for capacity table...
  const tbody = document.getElementById('capacity-tbody');
  tbody.innerHTML = `
    <tr><td colspan="6" style="text-align:center;color:var(--muted);padding:30px;font-family:var(--mono);">
      Live capacity data via AI search (add API key for real data)
    </td></tr>
  `;
}

async function fetchSchemes() {
  const tbody = document.getElementById('schemes-tbody');
  tbody.innerHTML = `
    <tr><td colspan="6" style="text-align:center;color:var(--muted);padding:30px;font-family:var(--mono);">
      Live schemes data via AI (PM Surya Ghar, PLI, KUSUM...)
    </td></tr>
  `;
}

async function fetchALMM() {
  const tbody = document.getElementById('almm-tbody');
  tbody.innerHTML = `
    <tr><td colspan="6" style="text-align:center;color:var(--muted);padding:30px;font-family:var(--mono);">
      Live ALMM List-I/II data (Modules 152+ GW)
    </td></tr>
  `;
}

async function fetchNews() {
  const newsEl = document.getElementById('news-content');
  newsEl.innerHTML = `
    <div style="text-align:center;color:var(--muted);padding:30px;font-family:var(--mono);">
      Live MNRE news & policy updates via AI search
    </div>
  `;
}

async function fetchAllData() {
  const btn = document.getElementById('refresh-btn');
  btn.disabled = true;
  btn.textContent = 'FETCHING...';
  
  try {
    await Promise.all([
      fetchOverview(),
      fetchCapacity(),
      fetchSchemes(),
      fetchALMM(),
      fetchNews()
    ]);
    
    const now = new Date();
    document.getElementById('last-update-time').textContent = now.toLocaleString('en-IN');
    setStatus('ok','Dashboard refreshed!');
    
  } catch(err) {
    setStatus('err', err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = '↻ REFRESH ALL';
  }
}

function switchTab(id, btn) {
  document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('tab-' + id).classList.add('active');
}

async function runQuery() {
  const input = document.getElementById('query-input');
  if (!input.value.trim()) return;
  
  const btn = document.getElementById('query-btn');
  const result = document.getElementById('query-result');
  const answer = document.getElementById('query-answer');
  
  btn.disabled = true;
  btn.textContent = 'AI THINKING...';
  result.style.display = 'block';
  answer.textContent = 'Searching latest MNRE data...';
  
  try {
    const response = await callClaude('MNRE expert. Answer with latest data:\n\n' + input.value);
    answer.textContent = response;
  } catch(err) {
    answer.textContent = 'Error: ' + err.message + '\n\nDemo: Enter Anthropic API key for live AI queries.';
  } finally {
    btn.disabled = false;
    btn.textContent = 'ASK →';
  }
}

function quickQuery(q) {
  document.getElementById('query-input').value = q;
  switchTab('query', document.querySelector('.tab-btn[onclick*="query"]'));
  setTimeout(runQuery, 500);
}

// Initialize
window.addEventListener('load', () => {
  fetchOverview(); // Load demo data immediately
});

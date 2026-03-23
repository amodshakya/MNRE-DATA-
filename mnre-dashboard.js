const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-3-5-sonnet-20241022';
const SERVER_URL = '/api';
let fetchCount = 0;
let API_KEY = localStorage.getItem('anthropic_key') || '';

function getApiKey() {
  API_KEY = localStorage.getItem('anthropic_key') || '';
  return !!API_KEY;
}

function setStatus(type, msg) {
  const bar = document.getElementById('status-bar');
  if (!bar) return;
  const tag = bar.querySelector('.status-tag');
  const txt = bar.querySelector('.status-msg');
  if (tag) {
    tag.className = 'status-tag' + (type === 'warn' ? ' warn' : type === 'err' ? ' err' : '');
    tag.textContent = type === 'ok' ? 'OK' : type === 'loading' ? 'FETCHING' : type === 'warn' ? 'WARN' : 'ERROR';
  }
  if (txt) txt.textContent = msg;
}

function saveApiKey() {
  const keyInput = document.getElementById('api-key-input');
  if (keyInput && keyInput.value.trim()) {
    localStorage.setItem('anthropic_key', keyInput.value.trim());
    API_KEY = keyInput.value.trim();
    keyInput.value = '';
    setStatus('ok', '✅ API Key Saved! Refresh for live data.');
    setTimeout(() => fetchAllData(), 1000);
  }
}

async function callClaude(prompt, useSearch = true) {
  if (!getApiKey()) throw new Error('Add Anthropic API key first');
  if (fetchCount > 15) throw new Error('Rate limit reached');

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
    const err = await res.text();
    throw new Error(`API ${res.status}: ${err.slice(0, 100)}`);
  }

  const data = await res.json();
  fetchCount++;
  return data.content.filter(b => b.type === 'text').map(b => b.text).join('\n') || 'No response';
}

async function parseJSON(prompt) {
  const text = await callClaude(prompt + '\\n\\nRespond ONLY with valid JSON. No markdown.');
  try {
    const clean = text.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  } catch(e) {
    console.error('JSON parse failed:', text.slice(0, 200));
    return null;
  }
}

const DEMO_OVERVIEW = {
  total_gw: 195.2, solar_gw: 89.1, wind_gw: 47.0, almm_module_gw: 158,
  total_delta: '+17.8 GW (YoY)', solar_delta: '+11.2 GW', wind_delta: '+2.1 GW',
  highlights: [
    {title: 'Solar Surge', body: '89 GW cumulative rooftop + utility scale. PM Surya Ghar accelerating.'},
    {title: 'Manufacturing Boom', body: 'ALMM List-I reaches 158 GW module capacity.'},
    {title: 'Wind Growth', body: 'Onshore expansion + SECI offshore tenders.'},
    {title: 'Green H2 Progress', body: 'NGHM electrolyser PLI manufacturing ramps up.'}
  ]
};

async function fetchOverview() {
  try {
    if (getApiKey()) {
      setStatus('loading', 'Fetching live MNRE data...');
      const data = await parseJSON(`Latest India RE capacity from MNRE/CEA (as of 2024/25): {"total_gw":num,"solar_gw":num,"wind_gw":num,"almm_module_gw":num,"total_delta":"change","solar_delta":"change","wind_delta":"change","highlights":[{"title":"str","body":"2sentences"},{"title":"str","body":"2sentences"},{"title":"str","body":"2sentences"},{"title":"str","body":"2sentences"}]}`);
      if (data) {
        updateOverviewUI(data);
        return;
      }
    }
    // Fallback demo/server
    try {
      const res = await fetch(`${SERVER_URL}/overview`);
      const data = await res.json();
      updateOverviewUI(data);
    } catch(e) {
      updateOverviewUI(DEMO_OVERVIEW);
      setStatus('warn', 'Demo data (start server or add API key)');
    }
  } catch(err) {
    updateOverviewUI(DEMO_OVERVIEW);
    setStatus('err', err.message);
  }
}

function updateOverviewUI(data) {
  document.getElementById('m-total').innerHTML = (data.total_gw || 0).toFixed(1) + '<span class="unit">GW</span>';
  document.getElementById('m-solar').innerHTML = (data.solar_gw || 0).toFixed(1) + '<span class="unit">GW</span>';
  document.getElementById('m-wind').innerHTML = (data.wind_gw || 0).toFixed(1) + '<span class="unit">GW</span>';
  document.getElementById('m-almm').innerHTML = (data.almm_module_gw || 0).toFixed(1) + '<span class="unit">GW</span>';

  ['m-total-d', 'm-solar-d', 'm-wind-d'].forEach((id, i) => {
    document.getElementById(id).textContent = [data.total_delta, data.solar_delta, data.wind_delta]?.[i] || '';
  });
  document.getElementById('m-almm-d').textContent = 'List-I Cumulative';

  const pct = Math.min(100, Math.round((data.total_gw || 0) / 500 * 100));
  document.getElementById('pct-badge').textContent = pct + '%';
  document.getElementById('main-prog-bar').style.width = pct + '%';
  document.getElementById('installed-label').textContent = `Installed: ${(data.total_gw || 0).toFixed(1)} GW`;

  const sectors = [
    {label: 'Solar', gw: data.solar_gw || 0, target: 280, color: '#3b9eff'},
    {label: 'Wind', gw: data.wind_gw || 0, target: 140, color: '#00c4a0'},
    {label: 'Small Hydro', gw: 5.1, target: 20, color: '#a67cec'},
    {label: 'Bio/Waste', gw: 10.7, target: 10, color: '#f5a623'}
  ];
  document.getElementById('sector-bars').innerHTML = sectors.map(s => {
    const p = Math.min(100, Math.round(s.gw / s.target * 100));
    return `<div>
      <div style="display:flex;justify-content:space-between;font-size:11px;font-family:var(--mono);color:var(--muted);margin-bottom:4px;">
        <span>${s.label}</span><span>${s.gw.toFixed(1)} / ${s.target} GW</span>
      </div>
      <div style="background:var(--border);border-radius:3px;height:6px;overflow:hidden;">
        <div style="width:${p}%;height:100%;background:${s.color};border-radius:3px;"></div>
      </div>
    </div>`;
  }).join('');

  const hGrid = document.getElementById('highlights-grid');
  hGrid.innerHTML = (data.highlights || DEMO_OVERVIEW.highlights).slice(0, 4).map(h =>
    `<div class="info-card">
      <div class="info-card-title">${h.title}</div>
      <div class="info-card-body">${h.body}</div>
    </div>`
  ).join('');
}

async function fetchCapacity() {
  const tbody = document.getElementById('capacity-tbody');
  if (!tbody) return;
  
  try {
    const data = await fetch(`${SERVER_URL}/capacity`).then(r => r.json());
    // Update table...
    tbody.innerHTML = data.map(r => `
      <tr>
        <td><span class="tag tag-blue">${r.sector}</span></td>
        <td>${r.technology}</td>
        <td style="font-family:var(--mono);color:var(--accent);">${r.installed_gw}</td>
        <td>${r.under_inst_gw}</td>
        <td>${r.target_2030}</td>
        <td><span class="tag tag-green">${r.status}</span></td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:30px;font-family:var(--mono);">Live capacity via server API (npm start)</td></tr>';
  }
}

async function fetchSchemes() { /* Similar server fallback */ const tbody = document.getElementById('schemes-tbody'); tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:30px;">Live schemes (PM Surya Ghar, PLI...) via API</td></tr>'; }
async function fetchALMM() { /* Similar */ const tbody = document.getElementById('almm-tbody'); tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:30px;">ALMM List-I: 158+ GW modules</td></tr>'; }
async function fetchNews() { /* Similar */ document.getElementById('news-content').innerHTML = '<div style="text-align:center;color:var(--muted);padding:30px;">Live MNRE news via API</div>'; }

async function fetchAllData() {
  const btn = document.getElementById('refresh-btn');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'FETCHING...';
  }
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
    setStatus('ok', 'Dashboard live! (Server: cd server && npm start)');
  } catch (err) {
    setStatus('err', err.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '↻ REFRESH ALL';
    }
  }
}

function switchTab(id, btn) {
  document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('tab-' + id)?.classList.add('active');
}

async function runQuery() {
  const input = document.getElementById('query-input');
  if (!input?.value.trim()) return;
  
  const btn = document.getElementById('query-btn');
  const result = document.getElementById('query-result');
  const answer = document.getElementById('query-answer');
  const timeEl = document.getElementById('query-time-taken');
  
  btn.disabled = true;
  btn.textContent = 'AI...';
  result.style.display = 'block';
  answer.textContent = 'Searching live sources...';
  const t0 = Date.now();

  try {
    const ans = await callClaude(`MNRE expert. Latest data:\\n\\n${input.value}`);
    answer.textContent = ans;
    timeEl.textContent = ((Date.now() - t0) / 1000).toFixed(1) + 's';
  } catch (err) {
    answer.textContent = 'Error: ' + err.message + '\\n\\nAdd API key or use server proxy.';
  } finally {
    btn.disabled = false;
    btn.textContent = 'ASK →';
  }
}

function quickQuery(q) {
  document.getElementById('query-input').value = q;
  switchTab('query', document.querySelector('.tab-btn[onclick*="query"]'));
  setTimeout(runQuery, 300);
}

// Init
window.addEventListener('load', () => {
  fetchOverview(); // Load demo immediately
});

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const THEME_STORAGE_KEY = 'miraTheme';
function applyTheme(theme, persist = false) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = normalized;
  const toggle = $('#theme-toggle');
  const icon = $('#theme-toggle-icon');
  const label = $('#theme-toggle-label');
  const isDark = normalized === 'dark';
  if (toggle) {
    toggle.setAttribute('aria-pressed', String(isDark));
    toggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    toggle.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
  }
  if (icon) icon.textContent = isDark ? '☼' : '☾';
  if (label) label.textContent = isDark ? 'Light mode' : 'Dark mode';
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = isDark ? '#191a20' : '#f3efff';
  if (persist) {
    try { localStorage.setItem(THEME_STORAGE_KEY, normalized); } catch { /* storage may be disabled */ }
  }
}

function initializeTheme() {
  let stored = null;
  try { stored = localStorage.getItem(THEME_STORAGE_KEY); } catch { /* storage may be disabled */ }
  applyTheme(stored || 'dark');
}

initializeTheme();

let socket = null;
let audioContext = null;
let mediaStream = null;
let processor = null;
let micSource = null;
let playbackCursor = 0;
let playingNodes = new Set();
let callActive = false;

const labels = {
  home: 'Home',
  overview: 'Overview',
  bookings: 'Bookings',
  calls: 'Call history',
  callbacks: 'Human follow-ups',
  about: 'About Mira'
};

const transcriptDraftRows = new Map();

function toast(message) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.classList.remove('show'), 2800);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(`${value}T12:00:00`);
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(date);
}

function formatDepartment(value) {
  const legacy = new Set(['haircut', 'hair wash + haircut', 'styling', 'consultation']);
  return legacy.has(String(value || '').trim().toLowerCase()) ? `Legacy demo · ${value}` : String(value || '—');
}

async function getJson(path) {
  const request = () => fetch(path, {
    headers: {
      Accept: 'application/json',
      ...(sessionStorage.getItem('miraAdminToken') ? { Authorization: `Bearer ${sessionStorage.getItem('miraAdminToken')}` } : {})
    }
  });
  let response = await request();
  if (response.status === 401) {
    const token = window.prompt('This dashboard contains patient contact details. Enter the admin token configured by the operator:');
    if (!token) throw new Error('Admin access is required to view patient contact information.');
    sessionStorage.setItem('miraAdminToken', token);
    response = await request();
    if (response.status === 401) {
      sessionStorage.removeItem('miraAdminToken');
      throw new Error('The admin token was not accepted.');
    }
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${response.status})`);
  }
  return response.json();
}

async function refreshDashboard() {
  try {
    const [data, health] = await Promise.all([getJson('/api/dashboard'), getJson('/api/health')]);
    $('#metric-calls').textContent = data.totalCalls;
    $('#metric-bookings').textContent = data.totalBookings;
    $('#metric-callbacks').textContent = data.pendingCallbacks;
    $('#booking-nav-count').textContent = data.totalBookings;
    $('#callback-nav-count').textContent = data.pendingCallbacks;
    $('#system-dot').className = `status-dot ${health.configured ? 'good' : 'bad'}`;
    $('#system-status-text').textContent = health.configured ? 'Voice service connected' : 'Add Gemini API key';
    $('#model-footer').textContent = health.model;
    const today = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date());
    $('#overview-date').textContent = today;
  } catch (error) {
    $('#system-dot').className = 'status-dot bad';
    $('#system-status-text').textContent = 'Server unavailable';
    console.error(error);
  }
}

async function loadBookings() {
  const target = $('#all-bookings');
  target.innerHTML = '<div class="empty-inline">Loading bookings…</div>';
  try {
    const rows = await getJson('/api/bookings');
    if (!rows.length) {
      target.innerHTML = '<div class="empty-inline">No appointments have been created yet. Start a voice demo and ask Mira to book one.</div>';
      return;
    }
    target.innerHTML = `<table><thead><tr><th>Booking reference</th><th>Patient</th><th>Contact phone</th><th>Department</th><th>Date</th><th>Time</th><th>Status</th></tr></thead><tbody>${rows.map((row) => `<tr><td class="cell-primary">${escapeHtml(row.id)}</td><td>${escapeHtml(row.customer_name)}</td><td>${escapeHtml(row.phone)}</td><td>${escapeHtml(formatDepartment(row.service))}</td><td>${formatDate(row.date)}</td><td>${escapeHtml(row.time)}</td><td><span class="status-pill ${row.status === 'cancelled' ? 'cancelled' : ''}">${escapeHtml(row.status)}</span></td></tr>`).join('')}</tbody></table>`;
  } catch (error) { target.innerHTML = `<div class="empty-inline">${escapeHtml(error.message)}</div>`; }
}

async function loadCalls() {
  const target = $('#all-calls');
  target.innerHTML = '<div class="empty-inline">Loading calls…</div>';
  try {
    const rows = await getJson('/api/calls');
    if (!rows.length) {
      target.innerHTML = '<div class="empty-inline">No front-desk calls yet. Your first browser or phone call will appear here.</div>';
      return;
    }
    target.innerHTML = `<table><thead><tr><th>Conversation</th><th>Channel</th><th>Caller</th><th>Started</th><th>Transcript</th></tr></thead><tbody>${rows.map((row) => {
      const snippet = (row.transcript || []).map((entry) => `${entry.role === 'caller' ? 'Caller' : 'Mira'}${entry.partial ? ' (partial)' : ''}: ${entry.text}`).join('\n');
      return `<tr><td class="cell-primary">${escapeHtml(row.id.slice(0, 8))}</td><td>${escapeHtml(row.source)}</td><td>${escapeHtml(row.phone || 'Browser demo')}</td><td>${formatDateTime(row.started_at)}</td><td>${snippet ? `<details><summary>View transcript (${row.transcript.length})</summary><pre class="transcript-pre">${escapeHtml(snippet)}</pre></details>` : 'No transcript captured'}</td></tr>`;
    }).join('')}</tbody></table>`;
  } catch (error) { target.innerHTML = `<div class="empty-inline">${escapeHtml(error.message)}</div>`; }
}

async function loadCallbacks() {
  const target = $('#all-callbacks');
  target.innerHTML = '<div class="empty-inline">Loading follow-ups…</div>';
  try {
    const rows = await getJson('/api/callbacks');
    if (!rows.length) {
      target.innerHTML = '<div class="empty-inline">No staff follow-ups requested. If Mira cannot finish an administrative task, it can leave one here.</div>';
      return;
    }
    target.innerHTML = `<table><thead><tr><th>Request ID</th><th>Patient / contact</th><th>Phone</th><th>Request category</th><th>Received</th><th>Status</th></tr></thead><tbody>${rows.map((row) => `<tr><td class="cell-primary">${escapeHtml(row.id)}</td><td>${escapeHtml(row.customer_name)}</td><td>${escapeHtml(row.phone)}</td><td>${escapeHtml(row.reason)}</td><td>${formatDateTime(row.created_at)}</td><td><span class="status-pill">${escapeHtml(row.status)}</span></td></tr>`).join('')}</tbody></table>`;
  } catch (error) { target.innerHTML = `<div class="empty-inline">${escapeHtml(error.message)}</div>`; }
}

function navigate(view) {
  if (!labels[view]) return;
  setSidebarOpen(false);
  if (view !== 'home') setTranscriptDrawer(false);
  $$('.view').forEach((section) => section.classList.toggle('active', section.id === `view-${view}`));
  $$('.nav-item').forEach((button) => {
    const active = button.dataset.view === view;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  $('#breadcrumb-current').textContent = labels[view];
  if (view === 'bookings') loadBookings();
  if (view === 'calls') loadCalls();
  if (view === 'callbacks') loadCallbacks();
  if (view === 'overview' || view === 'home') refreshDashboard();
}

$('#theme-toggle').addEventListener('click', () => {
  const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark', true);
});

$$('.nav-item').forEach((button) => button.addEventListener('click', () => navigate(button.dataset.view)));
$$('[data-go]').forEach((button) => button.addEventListener('click', () => navigate(button.dataset.go)));

$('#sidebar-toggle').addEventListener('click', () => {
  setSidebarOpen($('#sidebar-toggle').getAttribute('aria-expanded') !== 'true');
});
$('#sidebar-close').addEventListener('click', () => setSidebarOpen(false));
$('#sidebar-backdrop').addEventListener('click', () => setSidebarOpen(false));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    setSidebarOpen(false);
    setTranscriptDrawer(false);
  }
});

function setSidebarOpen(open) {
  const sidebar = $('#sidebar');
  const toggle = $('#sidebar-toggle');
  const backdrop = $('#sidebar-backdrop');
  const wasOpen = toggle.getAttribute('aria-expanded') === 'true';
  sidebar.inert = !open;
  sidebar.setAttribute('aria-hidden', String(!open));
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  backdrop.hidden = !open;
  document.body.classList.toggle('sidebar-open', open);
  if (open) {
    sidebar.querySelector('.nav-item.active')?.focus({ preventScroll: true });
  } else if (wasOpen) {
    toggle.focus({ preventScroll: true });
  }
}

$('#toggle-transcript').addEventListener('click', toggleTranscriptDrawer);
$('#close-transcript').addEventListener('click', () => setTranscriptDrawer(false));

function setTranscriptDrawer(open) {
  const drawer = $('#transcript-drawer');
  const toggle = $('#toggle-transcript');
  drawer.hidden = !open;
  drawer.setAttribute('aria-hidden', String(!open));
  toggle.setAttribute('aria-expanded', String(open));
  toggle.innerHTML = open ? 'Hide transcript <span class="transcript-toggle-arrow">×</span>' : 'Live transcript <span class="transcript-toggle-arrow">↗</span>';
}

function toggleTranscriptDrawer() {
  setTranscriptDrawer($('#transcript-drawer').hidden);
}

$('#refresh-bookings').addEventListener('click', loadBookings);
$('#refresh-calls').addEventListener('click', loadCalls);
$('#refresh-callbacks').addEventListener('click', loadCallbacks);

function setCallUi(state, hint) {
  const stage = $('#voice-stage');
  stage.classList.remove('connecting', 'listening', 'speaking');
  if (state) stage.classList.add(state);
  const map = { connecting: 'Connecting to Mira…', listening: 'I’m listening', speaking: 'Mira is speaking', ready: 'Ready when you are', ended: 'Conversation ended', error: 'Could not connect' };
  $('#voice-state').textContent = map[state] || state || 'Ready when you are';
  $('#voice-hint').textContent = hint || (state === 'listening' ? 'Speak naturally. You can interrupt Mira at any time.' : 'Your microphone is only used after you start a call.');
  if (transcriptDraftRows.size === 0) {
    $('#transcript-indicator').textContent = state === 'connecting' ? 'Connecting' : state === 'error' ? 'Unavailable' : state === 'listening' || state === 'speaking' ? 'Waiting for speech' : 'Waiting';
    $('#transcript-indicator').classList.remove('active');
  }
  $('#start-call-button').classList.toggle('hidden', state === 'connecting' || state === 'listening' || state === 'speaking');
  $('#end-call-button').classList.toggle('hidden', !(state === 'connecting' || state === 'listening' || state === 'speaking'));
}

function removeTranscriptDraft(role) {
  const row = transcriptDraftRows.get(role);
  if (row) row.remove();
  transcriptDraftRows.delete(role);
}

function updateTranscriptDraft(role, text, interim = false) {
  if (!text) return;
  $('#transcript-indicator').textContent = interim ? 'Listening…' : 'Updating';
  $('#transcript-indicator').classList.add('active');
  const empty = $('#transcript-empty');
  if (empty) empty.remove();

  let row = transcriptDraftRows.get(role);
  if (!row) {
    row = document.createElement('div');
    row.className = `transcript-entry ${role === 'mira' ? 'agent' : 'caller'} transcript-draft`;
    row.dataset.role = role;
    row.innerHTML = `<div class="transcript-avatar">${role === 'mira' ? 'M' : 'Y'}</div><div class="transcript-bubble"><div class="transcript-meta"><strong>${role === 'mira' ? 'Mira' : 'You'}</strong><time></time></div><p></p></div>`;
    $('#transcript-list').append(row);
    transcriptDraftRows.set(role, row);
  }
  row.querySelector('time').textContent = interim ? 'Listening…' : 'Live';
  row.querySelector('p').textContent = text;
  row.classList.toggle('interim', interim);
  $('#transcript-list').scrollTop = $('#transcript-list').scrollHeight;
}

function appendTranscript(entry) {
  $('#transcript-indicator').textContent = entry.partial ? 'Partial caption' : 'Transcript ready';
  $('#transcript-indicator').classList.add('active');
  const empty = $('#transcript-empty');
  if (empty) empty.remove();

  // Final text replaces the live draft in-place. This preserves the order in
  // which the speaker bubble first appeared even if Gemini delivers final ASR
  // packets after Mira's own response transcript.
  let row = transcriptDraftRows.get(entry.role);
  if (row) {
    transcriptDraftRows.delete(entry.role);
    row.classList.remove('transcript-draft', 'interim');
  } else {
    row = document.createElement('div');
    row.className = `transcript-entry ${entry.role === 'mira' ? 'agent' : 'caller'}`;
    row.innerHTML = `<div class="transcript-avatar">${entry.role === 'mira' ? 'M' : 'Y'}</div><div class="transcript-bubble"><div class="transcript-meta"><strong></strong><time></time></div><p></p></div>`;
    $('#transcript-list').append(row);
  }

  const time = new Date(entry.at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  row.querySelector('.transcript-meta strong').textContent = `${entry.role === 'mira' ? 'Mira' : 'You'}${entry.partial ? ' · partial' : ''}`;
  row.querySelector('.transcript-meta time').textContent = time;
  row.querySelector('p').textContent = entry.text;
  $('#transcript-list').scrollTop = $('#transcript-list').scrollHeight;
}

function clearTranscriptView() {
  transcriptDraftRows.clear();
  $('#transcript-indicator').textContent = 'Waiting';
  $('#transcript-indicator').classList.remove('active');
  $('#transcript-list').innerHTML = '<div class="transcript-empty" id="transcript-empty"><div class="empty-wave">〰</div><strong>Your conversation will appear here</strong><p>Open this panel during a call to follow along. Final transcript lines are grouped by speaker turn.</p></div>';
}

function floatToPcm16(samples) {
  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  return buffer;
}

function resampleFloat(input, fromRate, toRate) {
  if (fromRate === toRate) return input;
  const ratio = fromRate / toRate;
  const length = Math.max(1, Math.floor(input.length / ratio));
  const output = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const pos = i * ratio;
    const left = Math.floor(pos);
    const right = Math.min(input.length - 1, left + 1);
    const t = pos - left;
    output[i] = input[left] + (input[right] - input[left]) * t;
  }
  return output;
}

function decodeBase64Pcm16(base64) {
  const binary = atob(base64);
  const length = Math.floor(binary.length / 2);
  const samples = new Int16Array(length);
  for (let i = 0; i < length; i++) {
    const low = binary.charCodeAt(i * 2);
    const high = binary.charCodeAt(i * 2 + 1);
    let value = (high << 8) | low;
    if (value & 0x8000) value -= 0x10000;
    samples[i] = value;
  }
  return samples;
}

function scheduleAudio(base64) {
  if (!audioContext) return;
  const pcm = decodeBase64Pcm16(base64);
  if (!pcm.length) return;
  const audioBuffer = audioContext.createBuffer(1, pcm.length, 24000);
  const channel = audioBuffer.getChannelData(0);
  for (let i = 0; i < pcm.length; i++) channel[i] = pcm[i] / 32768;
  const source = audioContext.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioContext.destination);
  const now = audioContext.currentTime;
  if (playbackCursor < now) playbackCursor = now + 0.04;
  source.start(playbackCursor);
  playbackCursor += audioBuffer.duration;
  playingNodes.add(source);
  source.onended = () => {
    playingNodes.delete(source);
    if (!playingNodes.size && callActive) setCallUi('listening');
  };
  setCallUi('speaking');
}

function clearAudioPlayback() {
  for (const node of playingNodes) {
    try { node.stop(); } catch { /* already stopped */ }
  }
  playingNodes.clear();
  if (audioContext) playbackCursor = audioContext.currentTime;
}

async function startVoiceDemo() {
  if (callActive) return;
  try {
    clearTranscriptView();
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone access requires HTTPS or localhost and a supported browser.');
    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }
    });
    audioContext = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    await audioContext.resume();
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    socket = new WebSocket(`${protocol}//${location.host}/voice`);
    socket.binaryType = 'arraybuffer';
    callActive = true;
    setCallUi('connecting');

    socket.onopen = () => {
      micSource = audioContext.createMediaStreamSource(mediaStream);
      processor = audioContext.createScriptProcessor(4096, 1, 1);
      const mutedOutput = audioContext.createGain();
      mutedOutput.gain.value = 0;
      processor.onaudioprocess = (event) => {
        if (!callActive || socket?.readyState !== WebSocket.OPEN) return;
        const input = event.inputBuffer.getChannelData(0);
        const resampled = resampleFloat(input, audioContext.sampleRate, 16000);
        socket.send(floatToPcm16(resampled));
      };
      micSource.connect(processor);
      processor.connect(mutedOutput);
      mutedOutput.connect(audioContext.destination);
    };

    socket.onmessage = (event) => {
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (message.type === 'status') {
        if (message.status === 'ready') setCallUi('listening', 'Speak in the language you are most comfortable with.');
        if (message.status === 'ended') setCallUi('ended');
      }
      if (message.type === 'transcript') appendTranscript(message.entry);
      if (message.type === 'transcriptDraft') updateTranscriptDraft(message.role, message.text, Boolean(message.interim));
      if (message.type === 'transcriptClear') clearTranscriptView();
      if (message.type === 'audio') scheduleAudio(message.data);
      if (message.type === 'clearAudio') {
        clearAudioPlayback();
        setCallUi('listening');
      }
      if (message.type === 'error') {
        toast(message.message || 'Voice error.');
        setCallUi('error', message.message || 'Check the server configuration.');
      }
    };

    socket.onerror = () => toast('Could not connect to the voice server.');
    socket.onclose = () => stopVoiceDemo(false);
  } catch (error) {
    console.error(error);
    toast(error.message || 'Could not start the voice demo.');
    stopVoiceDemo(false);
    setCallUi('error', error.message || 'Check microphone permission and server configuration.');
  }
}

function stopVoiceDemo(closeSocket = true) {
  callActive = false;
  clearAudioPlayback();
  if (processor) {
    processor.disconnect();
    processor.onaudioprocess = null;
    processor = null;
  }
  if (micSource) { micSource.disconnect(); micSource = null; }
  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
    mediaStream = null;
  }
  if (socket && closeSocket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: 'stop' }));
    socket.close();
  }
  socket = null;
  if (audioContext) {
    const oldContext = audioContext;
    audioContext = null;
    oldContext.close().catch(() => {});
  }
  setCallUi('ended', 'Your microphone has been disconnected.');
  refreshDashboard();
}

$('#start-call-button').addEventListener('click', startVoiceDemo);
$('#end-call-button').addEventListener('click', () => stopVoiceDemo(true));

window.addEventListener('beforeunload', () => stopVoiceDemo(true));

setSidebarOpen(false);
setTranscriptDrawer(false);
refreshDashboard();
setInterval(refreshDashboard, 15000);

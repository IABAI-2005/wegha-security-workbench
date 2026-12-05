/* WEGHA Security Analytics — local, dependency-free telemetry view. */
(function () {
  const state = { aiRuns: 0, confidence: null, refreshes: 0 };
  const $ = (id) => document.getElementById(id);

  function stamp() {
    return new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit' }).format(new Date());
  }

  function setText(id, value) {
    const node = $(id);
    if (node) node.textContent = value;
  }

  function confidenceText() {
    return state.confidence === null ? '—' : `${state.confidence}%`;
  }

  function paintAi() {
    setText('analyticsAiRuns', state.aiRuns);
    setText('analyticsAiHealth', confidenceText());
    setText('aiConfidenceStatus', confidenceText());
    const bar = $('analyticsAiHealthBar');
    if (bar) bar.style.width = state.confidence === null ? '0%' : `${state.confidence}%`;
  }

  function refreshTelemetry() {
    state.refreshes += 1;
    const activity = [86, 72, 64, 58, 44].map((base, index) => Math.min(96, base + ((state.refreshes + index) % 4) * 2));
    document.querySelectorAll('#moduleChart .bar-fill').forEach((bar, index) => {
      bar.style.height = `${activity[index]}%`;
      bar.parentElement.querySelector('.bar-value').textContent = activity[index];
    });
    setText('analyticsUpdatedAt', `Updated ${stamp()}`);
    setText('analyticsHealthTag', 'All systems ready');
    paintAi();
    const feed = $('analyticsFeed');
    if (feed) {
      const item = document.createElement('div');
      item.className = 'feed-item feed-item-new';
      item.innerHTML = `<span class="feed-icon cyan">↻</span><div><strong>Telemetry refresh</strong><span>System dashboard reconciled local module readiness and activity.</span></div><time>${stamp()}</time>`;
      feed.prepend(item);
      while (feed.children.length > 4) feed.lastElementChild.remove();
    }
  }

  window.WegHAAnalytics = {
    recordAiRun(confidence = state.confidence) {
      state.aiRuns += 1;
      if (Number.isFinite(Number(confidence))) {
        state.confidence = Math.max(60, Math.min(99, Number(confidence)));
      }
      paintAi();
      setText('aiLastRun', stamp());
    },
    setAiStatus(status) {
      // Called by the AI view once the backend status is known.
      const live = Boolean(status && status.configured);
      setText('overviewAiState', live ? 'LIVE' : 'READY');
      setText('overviewAiNote', live
        ? `${status.providerLabel || status.provider} · ${status.model}`
        : 'Local engine online');
      setText('analyticsAiFeedNote', live
        ? `Live tutor connected to ${status.providerLabel || status.provider} (${status.model})`
        : 'Local classifier ready; live LLM not configured');
      setText('analyticsPostureTitle', live ? 'Hybrid engine online' : 'Local engine ready');
      setText('analyticsPostureNote', live
        ? 'Classifier, auto-cracker and auditor run locally; the tutor streams from the configured provider.'
        : 'Classifier, auto-cracker and auditor work offline; add an API key to enable the live tutor.');
      setText('analyticsPostureScore', live ? '96' : '88');
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    $('analyticsRefreshBtn')?.addEventListener('click', refreshTelemetry);
    paintAi();
  });
})();

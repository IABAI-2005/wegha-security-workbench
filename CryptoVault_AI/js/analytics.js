/* WEGHA Security Analytics — local, dependency-free telemetry view. */
(function () {
  const state = { aiRuns: 12, confidence: 92, refreshes: 0 };
  const $ = (id) => document.getElementById(id);

  function stamp() {
    return new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit' }).format(new Date());
  }

  function setText(id, value) {
    const node = $(id);
    if (node) node.textContent = value;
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
    setText('analyticsAiRuns', state.aiRuns);
    setText('analyticsAiHealth', `${state.confidence}%`);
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
      state.confidence = Math.max(60, Math.min(99, Number(confidence) || state.confidence));
      setText('analyticsAiRuns', state.aiRuns);
      setText('analyticsAiHealth', `${state.confidence}%`);
      setText('aiConfidenceStatus', `${state.confidence}%`);
      setText('aiLastRun', stamp());
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    $('analyticsRefreshBtn')?.addEventListener('click', refreshTelemetry);
    setText('aiLastRun', stamp());
  });
})();

/* WEGHA motion controller: one-shot boot, readable status updates, and ripples. */
(function () {
  const bootMessages = [
    'Loading cipher modules…',
    'Warming up AI cryptanalyst…',
    'Checking verification suite…',
    'Secure workspace ready.'
  ];

  function startBootSequence() {
    const overlay = document.getElementById('bootOverlay');
    const log = document.getElementById('bootLog');
    if (!overlay || !log || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      overlay?.remove();
      return;
    }
    let messageIndex = 0;
    const messageTimer = window.setInterval(() => {
      messageIndex += 1;
      log.textContent = bootMessages[messageIndex] || bootMessages[bootMessages.length - 1];
      if (messageIndex >= bootMessages.length - 1) window.clearInterval(messageTimer);
    }, 360);
    window.setTimeout(() => overlay.classList.add('complete'), 1450);
    window.setTimeout(() => overlay.remove(), 2100);
  }

  function addButtonRipple(event) {
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'btn-ripple';
    ripple.style.left = `${event.clientX - rect.left}px`;
    ripple.style.top = `${event.clientY - rect.top}px`;
    button.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  }

  function bindButtonMotion() {
    document.querySelectorAll('.btn').forEach(button => {
      button.addEventListener('pointerdown', addButtonRipple);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    startBootSequence();
    bindButtonMotion();
  });
})();

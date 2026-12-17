// Quiet live-region announcements and transient action toast (zero layout shift).

let toastTimer = null;

export function announce(message) {
  const region = document.getElementById('live-region');
  if (!region || !message) return;
  region.textContent = '';
  requestAnimationFrame(() => { region.textContent = message; });
}

export function toast(message, { actionLabel = null, onAction = null, duration = 3200 } = {}) {
  const host = document.getElementById('toast');
  if (!host) return;
  host.innerHTML = '';
  const text = document.createElement('span');
  text.textContent = message;
  host.appendChild(text);

  if (actionLabel && typeof onAction === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-act';
    btn.textContent = actionLabel;
    btn.addEventListener('click', () => {
      onAction();
      hideToast();
    });
    host.appendChild(btn);
  }

  host.classList.add('show');
  announce(message);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, duration);
}

export function hideToast() {
  const host = document.getElementById('toast');
  if (host) host.classList.remove('show');
}

// Unified pointer drag controller with 3px mouse / 8px touch threshold and AbortController cleanup.
export function watchDrag(down, { threshold, onStart, onMove, onFinish }) {
  const abort = new AbortController();
  const { signal } = abort;
  const { clientX, clientY, pointerId } = down;
  const minDist = threshold ?? (down.pointerType === 'touch' ? 8 : 3);
  let active = false;

  const end = (commit) => {
    if (signal.aborted) return;
    abort.abort();
    if (active) onFinish?.(commit);
    active = false;
  };

  window.addEventListener('pointermove', (ev) => {
    if (ev.pointerId !== pointerId) return;
    if (!active) {
      if (Math.hypot(ev.clientX - clientX, ev.clientY - clientY) < minDist) return;
      active = true;
      window.getSelection()?.removeAllRanges();
      onStart?.(down);
    }
    ev.preventDefault();
    onMove?.(ev);
  }, { passive: false, signal });

  window.addEventListener('pointerdown', (ev) => {
    if (ev.pointerId !== pointerId) end(false);
  }, { signal });
  window.addEventListener('pointerup', (ev) => {
    if (ev.pointerId === pointerId) end(true);
  }, { signal });
  window.addEventListener('pointercancel', () => end(false), { signal });
  window.addEventListener('blur', () => end(false), { signal });
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); end(false); }
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); end(false); }
  }, { capture: true, signal });

  return () => end(false);
}

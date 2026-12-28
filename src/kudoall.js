const SELECTORS = {
  FEED_HEADER: '.feed-header',
  FEED_UI: '.feed-ui',
  FEATURE_FEED: '.feature-feed',
  FEED_FORM: 'form',
  FEED_ENTRY: "[data-testid='web-feed-entry']",
  ENTRY_HEADER: "[data-testid='entry-header']",
  OWNER_LINK: "a[data-testid='owners-name']",
  KUDOS_BUTTON: "[data-testid='kudos_button']",
  UNFILLED_KUDOS: "svg[data-testid='unfilled_kudos']",
  AVATAR: "a[data-testid='avatar-wrapper']",
};

const TIMING = {
  MIN_DELAY_MS: 1200,
  MAX_DELAY_MS: 3800,
  SCROLL_SETTLE_MIN_MS: 350,
  SCROLL_SETTLE_MAX_MS: 900,
  PAUSE_EVERY: 6,
  PAUSE_MIN_MS: 4000,
  PAUSE_MAX_MS: 8000,
};

let isRunning = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const randomBetween = (minMs, maxMs) =>
Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;

export function getLoggedInAthleteId() {
  const avatar = document.querySelector(SELECTORS.AVATAR);
  if (!avatar?.href) return null;
  const id = Number.parseInt(avatar.href.split('/').pop(), 10);
  return Number.isNaN(id) ? null : id;
}

function collectKudosButtons() {
  const athleteId = getLoggedInAthleteId();
  const buttons = [];

  document.querySelectorAll(SELECTORS.FEED_ENTRY).forEach((entry) => {
    entry.querySelectorAll(SELECTORS.ENTRY_HEADER).forEach((entryHeader) => {
      const activity = entryHeader.parentElement;
      if (!activity) return;

      activity.querySelectorAll(SELECTORS.OWNER_LINK).forEach((link) => {
        if (!link?.href) return;

        const feedAthleteId = Number.parseInt(link.href.split('/').pop(), 10);
        if (feedAthleteId === athleteId) return;

        const btn = activity.querySelector(SELECTORS.KUDOS_BUTTON);
        if (!btn) return;

        if (!btn.querySelector(SELECTORS.UNFILLED_KUDOS)) return;

        // Avoid queueing the same button twice
        if (!buttons.includes(btn)) {
          buttons.push(btn);
        }
      });
    });
  });

  return buttons;
}

export function createButton() {
  const wrapper = document.createElement('div');
  wrapper.classList.add('ka-button');
  Object.assign(wrapper.style, {
    position: 'fixed',
    bottom: '24px',
    right: '24px',
    zIndex: '9999',
  });
  wrapper.innerHTML = `
  <button type="button" class="btn btn-primary btn-sm" style="border-radius:24px;padding:10px 18px;display:flex;align-items:center;gap:8px;box-shadow:0 4px 14px rgba(0,0,0,0.25);cursor:pointer;">
  <div class="app-icon icon-kudo icon-white"></div>
  <span class="ka-progress">Kudo All</span>
  </button>
  `.trim();
  wrapper.addEventListener('click', (event) => {
    const progress = wrapper.querySelector('.ka-progress');
    kudoAllHandler(event, progress);
  });
  return wrapper;
}

export async function kudoAllHandler(event, progressEl = null) {
  event?.preventDefault();
  if (isRunning) return 0;

  const buttons = collectKudosButtons();
  const total = buttons.length;
  if (total === 0) return 0;

  isRunning = true;
  const triggerBtn = progressEl?.closest('button');
  if (triggerBtn) triggerBtn.disabled = true;
  if (progressEl) progressEl.textContent = `0 / ${total}`;

  let count = 0;

  try {
    for (let i = 0; i < total; i++) {
      const btn = buttons[i];

      // Skip if detached or already kudoed during the run
      if (!btn || !btn.isConnected || !btn.querySelector(SELECTORS.UNFILLED_KUDOS)) {
        continue;
      }

      btn.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest',
      });

      await sleep(randomBetween(TIMING.SCROLL_SETTLE_MIN_MS, TIMING.SCROLL_SETTLE_MAX_MS));

      btn.click();
      count++;
      if (progressEl) progressEl.textContent = `${count} / ${total}`;

      if (i < total - 1) {
        await sleep(randomBetween(TIMING.MIN_DELAY_MS, TIMING.MAX_DELAY_MS));

        if ((i + 1) % TIMING.PAUSE_EVERY === 0) {
          await sleep(randomBetween(TIMING.PAUSE_MIN_MS, TIMING.PAUSE_MAX_MS));
        }
      }
    }
  } finally {
    if (progressEl) {
      setTimeout(() => {
        progressEl.textContent = 'Kudo All';
        if (triggerBtn) triggerBtn.disabled = false;
      }, 2000);
    }
    isRunning = false;
  }

  return count;
}

export function buttonAlreadyInjected() {
  return !!document.querySelector('.ka-button');
}

export function init() {
  const tryInject = () => {
    if (buttonAlreadyInjected()) return;
    document.body.append(createButton());
  };

  tryInject();

  const observer = new MutationObserver(tryInject);
  observer.observe(document.body, { childList: true, subtree: true });
}

/**
 * Free servers fall asleep after 15 quiet minutes and take up to a minute to wake up. Before most requests a browser
 * first asks the server for permission. A sleeping server doesn't answer that and doesn't wake up from it either, so
 * every request would fail forever. A plain GET needs no permission, and does wake it.
 */
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Tells people why nothing happens yet. Returns a function that takes the message away. */
function showNotice() {
  if (typeof document === "undefined") return () => {};
  const notice = document.createElement("p");
  notice.className = "s-waking";
  notice.setAttribute("role", "status");
  const timer = setTimeout(() => {
    notice.textContent = "Waking up the server. This can take a minute.";
    document.body.append(notice);
  }, 2000);
  return () => {
    clearTimeout(timer);
    notice.remove();
  };
}

/**
 * Wakes the server when the site opens, and repeats requests that failed because it was asleep.
 * `client` is axios or one of its instances, `health` an address on the server that answers a plain GET.
 */
export function wakeServer(client, health, { patience = 120_000, pause = 3000, atOnce = 1500 } = {}) {
  let waking = null;

  const wake = () => {
    waking ??= (async () => {
      const hideNotice = showNotice();
      const giveUpAt = Date.now() + patience;
      try {
        for (;;) {
          const up = await fetch(health, { cache: "no-store", signal: AbortSignal.timeout(90_000) }).then((res) => res.ok, () => false);
          if (up) return true;
          if (Date.now() + pause > giveUpAt) return false;
          await wait(pause);
        }
      } finally {
        hideNotice();
        waking = null;
      }
    })();
    return waking;
  };

  client.interceptors.response.use(undefined, async (error) => {
    const { config, response } = error;
    // Our own servers always say what went wrong. The host's error page doesn't.
    const noAnswer = !response || ([502, 503, 504].includes(response.status) && !response.data?.message);
    if (!config || config.sentAgain || error.code === "ERR_CANCELED" || !noAnswer) throw error;

    const alreadyWaking = Boolean(waking);
    const started = Date.now();
    if (!(await wake())) throw error;
    // A server that answers at once was never asleep, so it may have done what was asked. Doing it twice could do harm.
    const slept = alreadyWaking || Date.now() - started > atOnce;
    if (!slept && (config.method || "get").toLowerCase() !== "get") throw error;
    return client({ ...config, sentAgain: true });
  });

  wake();
}

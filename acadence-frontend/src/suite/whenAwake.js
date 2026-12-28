/**
 * Free servers fall asleep when nobody uses them, and take about a minute to wake up. Until then a request fails
 * or gets the host's own error page. This repeats it until the server itself answers, whatever that answer is.
 * `request` is a function that returns an axios promise.
 */
export async function whenAwake(request, { patience = 120_000, pause = 3000 } = {}) {
  const giveUpAt = Date.now() + patience;
  for (;;) {
    try {
      return await request();
    } catch (error) {
      const { status, data } = error.response || {};
      const asleep = !error.response || ([502, 503, 504].includes(status) && !data?.message); // our servers always say why
      if (!asleep || Date.now() + pause > giveUpAt) throw error;
      await new Promise((resolve) => setTimeout(resolve, pause));
    }
  }
}

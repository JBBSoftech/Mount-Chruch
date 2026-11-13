import api from '../lib/api';

let cached = null;
let inflight = null;

export function getMyChurch(force = false) {
  if (cached && !force) return Promise.resolve(cached);
  if (inflight && !force) return inflight;

  inflight = api
    .get('/churches/my-church')
    .then((res) => {
      cached = res.data?.data ?? res.data;
      return cached;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}

export function clearChurchCache() {
  cached = null;
  inflight = null;
}
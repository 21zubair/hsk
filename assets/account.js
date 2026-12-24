/* Optional accounts: sign in with a code or link sent by email, then progress is saved online. Talks to Supabase with plain fetch. */
window.Account = (() => {
  const C = window.HSK_ACCOUNT || {}, url = (C.url || '').trim().replace(/\/+$/, ''), key = (C.key || '').trim(), on = /^https?:\/\//.test(url) && !!key, K = 'hsk-snow-account';
  let A = null, app = null, quiet = false, timer = 0, busy = null, again = false, status = '';
  try { A = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) { /* private window */ }
  const keep = a => { A = a; try { a ? localStorage.setItem(K, JSON.stringify(a)) : localStorage.removeItem(K); } catch (e) { /* private window */ } };
  const tell = s => { status = s; if (app) app.status(s); };
  class Fail extends Error { constructor(code, m, wait) { super(m); this.code = code; this.wait = wait; } }
  async function call(path, { method = 'POST', body, token, prefer } = {}) {
    let r; try { r = await fetch(url + path, { method, headers: { apikey: key, ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(prefer ? { Prefer: prefer } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20000) }); } catch (e) { throw new Fail(0, 'offline'); }
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { /* not JSON */ }
    if (!r.ok) throw new Fail(r.status, (j && (j.error_code || j.code || j.msg || j.message)) || r.statusText); return j;
  }
  const take = j => keep({ at: j.access_token, rt: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, id: j.user.id, email: j.user.email });
  let refreshing = null;
  async function token() {
    if (!A) throw new Fail(401, 'signed out'); if (Date.now() < A.exp - 60000) return A.at;
    // Another tab may have renewed the session already.
    try { const o = JSON.parse(localStorage.getItem(K) || 'null'); if (o && o.id === A.id && Date.now() < o.exp - 60000) { A = o; return A.at; } } catch (e) { /* private window */ }
    refreshing ||= call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: A.rt } }).then(take).finally(() => { refreshing = null; });
    try { await refreshing; } catch (e) { if (e.code >= 400 && e.code < 500 && e.code !== 429) { keep(null); tell('You have been signed out. Sign in again to go on saving online. Your progress is still in this browser.'); if (app) app.changed(); } throw e; }
    return A.at;
  }
  const row = async () => (await call(`/rest/v1/progress?select=data,news&user_id=eq.${A.id}`, { method: 'GET', token: await token() }))[0];
  const put = async b => call('/rest/v1/progress?on_conflict=user_id', { token: await token(), prefer: 'resolution=merge-duplicates,return=minimal', body: { user_id: A.id, ...b } });
  // Read what is online, merge it in, then write the result, so two devices never overwrite each other.
  function sync() {
    clearTimeout(timer); if (!on || !A) return Promise.resolve(false); if (busy) { again = true; return busy; }
    tell('Saving…');
    busy = (async () => {
      do { again = false; const r = await row(); if (r) { A.news = !!r.news; keep(A); quiet = true; try { if (r.data) app.merge(JSON.stringify(r.data)); } finally { quiet = false; } } await put({ data: JSON.parse(app.pack()) }); } while (again && A);
      tell('Saved online at ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '.'); return true;
    })().catch(e => { if (A) tell(e.code ? `Not saved online (error ${e.code}). It is still in this browser and will be tried again.` : 'You are offline. Progress is kept in this browser and saved online later.'); return false; }).finally(() => { busy = null; });
    return busy;
  }
  const changed = () => { if (on && A && !quiet) { clearTimeout(timer); timer = setTimeout(sync, 4000); } };
  async function entered(news) {
    let owner = ''; try { owner = localStorage.getItem(K + '-owner') || ''; } catch (e) { /* private window */ }
    if (owner && owner !== A.id) { quiet = true; app.clear(); quiet = false; }   // someone else's progress on a shared computer
    try { localStorage.setItem(K + '-owner', A.id); } catch (e) { /* private window */ }
    if (news) await setNews(true).catch(() => {}); await sync(); app.changed();
  }
  async function setNews(v) { await put({ news: v }); A.news = v; keep(A); }
  const WANT = K + '-news', want = v => { try { v === undefined ? 0 : v ? localStorage.setItem(WANT, '1') : localStorage.removeItem(WANT); return localStorage.getItem(WANT) === '1'; } catch (e) { return !!v; } };
  return {
    on, setNews, sync, changed, get user() { return A; }, get status() { return status; },
    send(email, news) { want(news); return call('/auth/v1/otp?redirect_to=' + encodeURIComponent(location.origin + location.pathname.replace(/[^/]*$/, '')), { body: { email, create_user: true } }); },
    async verify(email, code) { take(await call('/auth/v1/verify', { body: { type: 'email', email, token: code } })); const n = want(); want(false); await entered(n); },
    async signOut() { if (!await sync()) return false; const at = A.at; keep(null); try { localStorage.removeItem(K + '-owner'); } catch (e) { /* private window */ } call('/auth/v1/logout?scope=local', { token: at }).catch(() => {}); quiet = true; app.clear(); quiet = false; return true; },
    async remove() { await call('/rest/v1/rpc/delete_my_account', { body: {}, token: await token() }); clearTimeout(timer); keep(null); try { localStorage.removeItem(K + '-owner'); } catch (e) { /* private window */ } },
    // Called once by app.js. Also finishes a sign-in that came back from the link in the email.
    start(a) {
      app = a; if (!on) return;
      const q = new URLSearchParams(location.hash.slice(1));
      if (q.get('access_token')) {
        const at = q.get('access_token'), rt = q.get('refresh_token'), ex = +q.get('expires_in'); history.replaceState(null, '', location.pathname + '#progress');
        call('/auth/v1/user', { method: 'GET', token: at }).then(user => { take({ access_token: at, refresh_token: rt, expires_in: ex, user }); const n = want(); want(false); return entered(n); }).catch(() => tell('That sign-in link did not work. Ask for a new email.'));
      } else if (q.get('error') || q.get('error_code')) { history.replaceState(null, '', location.pathname + '#progress'); status = 'That sign-in link has expired or was already used. Ask for a new email.'; }
      else if (A) sync().then(ok => ok && app.changed());
      addEventListener('online', () => sync()); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) sync(); });
    }
  };
})();

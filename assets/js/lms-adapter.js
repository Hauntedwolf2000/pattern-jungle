/* Stand-in for the shared ulipsu-bridge.js (CT-1201). It keeps the same message shapes; replace it with the repo copy
   before release. Posts only to origins listed in ALLOWED_ORIGINS; otherwise the class runs standalone (P6). */
(function (W) {
'use strict';
const ALLOWED_ORIGINS = []; /* add the production and staging portal origins here */

let hooks = null, completed = false;
const q = new URLSearchParams(location.search);
const parentOrigin = () => { try { const o = new URL(document.referrer).origin; return ALLOWED_ORIGINS.includes(o) ? o : null; } catch (e) { return null; } };
const host = () => !!(W.UlipsuChannel || (W.parent !== W && parentOrigin()));
function post(msg) {
  try {
    if (W.UlipsuChannel) W.UlipsuChannel.postMessage(JSON.stringify(msg));
    else if (W.parent !== W && parentOrigin()) W.parent.postMessage(msg, parentOrigin());
  } catch (e) { /* standalone */ }
}

W.LMS = {
  learner: {id: q.get('user_id') || '', name: q.get('student_name') || ''},
  init(h) {
    hooks = h; completed = false;
    W.addEventListener('message', e => {
      if (!ALLOWED_ORIGINS.includes(e.origin) || !e.data || e.data.type !== 'ULIPSU_INIT') return;
      if (e.data.user_id) W.LMS.learner.id = String(e.data.user_id);
      if (e.data.state) hooks.setState(e.data.state);
    });
    post({type: 'ULIPSU_READY', activity_id: h.activityId});
  },
  saveProgress() { if (hooks && !completed) post({type: 'PROGRESS', activity_id: hooks.activityId, attempt_id: hooks.getState().attemptId, state: hooks.getState()}); },
  /* complete() is called once per attempt (CT-1204) */
  complete(payload) { if (completed) return; completed = true; post(Object.assign({type: 'COMPLETED', activity_id: hooks.activityId}, payload)); },
  hasHost: host
};
})(window);

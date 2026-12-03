// Thin client for the Thynk API. When the API is not reachable (for example on
// static hosting) `online` stays false and the app runs in demo mode.

window.API = (function () {
  var online = false;
  var source = null;

  async function request(path, options) {
    options = options || {};
    var res = await fetch(path, {
      method: options.method || (options.body ? 'POST' : 'GET'),
      headers: options.body ? { 'Content-Type': 'application/json' } : {},
      credentials: 'same-origin',
      body: options.body ? JSON.stringify(options.body) : undefined
    });

    var payload = null;
    try {
      payload = await res.json();
    } catch (error) {
      payload = null;
    }

    if (!res.ok) {
      var failure = new Error((payload && payload.error) || 'Request failed (' + res.status + ')');
      failure.status = res.status;
      failure.payload = payload;
      throw failure;
    }
    return payload;
  }

  return {
    get online() {
      return online;
    },

    boot: function () {
      return fetch('/api/state', { credentials: 'same-origin' })
        .then(function (res) {
          if (res.status === 401) {
            online = true;
            return { live: true, state: null };
          }
          if (!res.ok) throw new Error('No API');
          return res.json().then(function (json) {
            online = true;
            return { live: true, state: json.auth === false ? null : json.state };
          });
        })
        .catch(function () {
          online = false;
          return { live: false, state: null };
        });
    },

    signup: function (email, password) {
      return request('/api/auth/signup', { body: { email: email, password: password } });
    },

    login: function (email, password) {
      return request('/api/auth/login', { body: { email: email, password: password } });
    },

    logout: function () {
      return request('/api/auth/logout', { method: 'POST' });
    },

    state: function () {
      return request('/api/state');
    },

    profile: function (profile) {
      return request('/api/profile', { method: 'PUT', body: profile });
    },

    log: function (entry) {
      return request('/api/logs', { body: entry });
    },

    estimate: function (text) {
      return request('/api/estimate', { body: { text: text } });
    },

    meal: function (meal) {
      return request('/api/meals', { body: meal });
    },

    upload: function (upload) {
      return request('/api/uploads', { body: upload });
    },

    scan: function (uploadId, note) {
      return request('/api/meals/scan', { body: { uploadId: uploadId, note: note } });
    },

    prescription: function (uploadId) {
      return request('/api/prescriptions', { body: { uploadId: uploadId } });
    },

    addMed: function (med) {
      return request('/api/meds', { body: med });
    },

    toggleMed: function (id, taken) {
      return request('/api/meds/' + encodeURIComponent(id) + '/taken', { body: { taken: taken } });
    },

    subscribe: function (onState) {
      if (!online || typeof EventSource === 'undefined') return function () {};
      if (source) source.close();

      source = new EventSource('/api/events');
      source.addEventListener('state', function (event) {
        try {
          onState(JSON.parse(event.data));
        } catch (error) {
          /* ignore malformed frames */
        }
      });
      return function () {
        if (source) source.close();
        source = null;
      };
    }
  };
})();

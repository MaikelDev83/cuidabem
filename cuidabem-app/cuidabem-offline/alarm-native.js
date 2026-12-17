/*
 * CuidaBem — alarmes nativos (Capacitor Local Notifications)
 *
 * Uso:
 * 1) Este arquivo pressupõe um builder APK baseado em Capacitor com
 *    @capacitor/local-notifications instalado e registrado no projeto nativo.
 * 2) Inclua no HTML, DEPOIS do script principal e antes de </body>:
 *      <script src="./cuidabem-offline/alarm-native.js"></script>
 * 3) Coloque o arquivo de som alarm.wav em:
 *      Android: android/app/src/main/res/raw/alarm.wav
 *      iOS:     adicionar ao bundle do app
 * 4) Botões recomendados no HTML:
 *      <button onclick="cuidabemNativeAlarms.requestPermission()">Ativar alarmes</button>
 *      <button onclick="cuidabemNativeAlarms.test()">Testar alarme</button>
 */
(function () {
  'use strict';

  var IDS_KEY = 'cuidabem_native_alarm_ids_v1';
  var ACTION_KEY = 'cuidabem_native_alarm_actions_v1';
  var ACTION_ID = 'cuidabem-med-action';
  var SOUND = 'alarm.wav';
  var pluginCache;
  var syncTimer = null;

  function getPlugin() {
    if (pluginCache !== undefined) return pluginCache;
    var Cap = window.Capacitor || {};
    var Plugins = Cap.Plugins || {};
    pluginCache = Plugins.LocalNotifications || window.LocalNotifications || null;
    return pluginCache;
  }

  function hashId(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 1) || 1;
  }

  function readIds() {
    try {
      var raw = JSON.parse(localStorage.getItem(IDS_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch (e) {
      return [];
    }
  }

  function writeIds(ids) {
    try {
      localStorage.setItem(IDS_KEY, JSON.stringify(ids));
    } catch (e) {
      console.warn('[CuidaBem] não foi possível salvar os IDs dos alarmes:', e);
    }
  }

  function requestPermission() {
    var p = getPlugin();
    if (!p || !p.requestPermissions) {
      if (typeof Notification === 'undefined') return Promise.resolve(false);
      return Notification.requestPermission()
        .then(function (r) { return r === 'granted'; })
        .catch(function () { return false; });
    }
    return p.requestPermissions().then(function (r) {
      var ok = !!(r && (r.display === 'granted' || r.granted === true));
      window.__cuidabemAlarmPermission = ok;
      return ok;
    }).catch(function (e) {
      console.warn('[CuidaBem] permissão de notificação negada/indisponível:', e);
      return false;
    });
  }

  function registerActions() {
    var p = getPlugin();
    if (!p || !p.registerActionTypes) return Promise.resolve(false);

    var done = false;
    try {
      done = localStorage.getItem(ACTION_KEY) === '1';
    } catch (e) {}
    if (done) return Promise.resolve(true);

    return p.registerActionTypes({
      types: [{
        id: ACTION_ID,
        actions: [
          { id: 'tomei', title: 'TOMEI', foreground: true },
          { id: 'adiar', title: 'ADIAR 10 MIN', foreground: true }
        ]
      }]
    }).then(function () {
      try { localStorage.setItem(ACTION_KEY, '1'); } catch (e) {}
      return true;
    }).catch(function (e) {
      console.warn('[CuidaBem] falha ao registrar ações da notificação:', e);
      return false;
    });
  }

  function nextOccurrence(hhmm) {
    var m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm || '').trim());
    if (!m) return null;

    var now = new Date();
    var d = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      Number(m[1]),
      Number(m[2]),
      0,
      0
    );
    if (d.getTime() <= Date.now() + 60000) d.setDate(d.getDate() + 1);
    return d;
  }

  function getAppState() {
    // "let appState" no HTML é uma binding global, não uma propriedade de window.
    if (typeof appState !== 'undefined' && appState) return appState;
    return window.appState || null;
  }

  function getRecordMedicationCheck() {
    if (typeof recordMedicationCheck === 'function') return recordMedicationCheck;
    return (typeof window.recordMedicationCheck === 'function') ? window.recordMedicationCheck : null;
  }

  function buildNotifications() {
    var state = getAppState();
    if (!state || !Array.isArray(state.patients)) return [];

    var used = {};
    var list = [];

    state.patients.forEach(function (patient) {
      (patient.medications || []).forEach(function (med) {
        (med.times || []).forEach(function (t) {
          if (!t || String(t).toUpperCase() === 'SOS') return;

          var at = nextOccurrence(t);
          if (!at) return;

          var key = 'cuidabem|' + patient.id + '|' + med.id + '|' + t;
          var id = hashId(key);
          while (used[id]) id = (id % 2147483646) + 1;
          used[id] = true;

          list.push({
            id: id,
            title: 'HORA DA MEDICAÇÃO',
            body: med.name + ' ' + med.dose + ' — ' + patient.name,
            schedule: { at: at, repeats: 'daily' },
            sound: SOUND,
            vibrate: true,
            actionTypeId: ACTION_ID,
            extra: {
              patientId: patient.id,
              medId: med.id,
              time: t,
              key: key
            }
          });
        });
      });
    });

    return list;
  }

  function sync() {
    var p = getPlugin();
    if (!p || !p.schedule) return Promise.resolve(false);

    var list = buildNotifications();
    var oldIds = readIds();
    var cancelPromise = (oldIds.length && p.cancel)
      ? p.cancel({ notifications: oldIds.map(function (id) { return { id: id }; }) })
      : Promise.resolve();

    return Promise.resolve(cancelPromise)
      .catch(function () {})
      .then(function () {
        if (!list.length) {
          writeIds([]);
          return true;
        }
        return p.schedule({ notifications: list }).then(function () {
          writeIds(list.map(function (n) { return n.id; }));
          return true;
        });
      })
      .catch(function (err) {
        console.warn('[CuidaBem] falha ao agendar alarmes nativos:', err);
        return false;
      });
  }

  function queueSync() {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      syncTimer = null;
      sync();
    }, 300);
  }

  function handleAction(event) {
    if (!event) return;

    var actionId = event.actionId || '';
    var notification = event.notification || {};
    var extra = notification.extra || {};
    var patientId = extra.patientId;
    var medId = extra.medId;
    var time = extra.time;

    if (!patientId || !medId || !time) return;

    if (actionId === 'tomei') {
      var registrar = getRecordMedicationCheck();
      if (registrar) registrar(patientId, medId, time, 'Administrado', '');
      return;
    }

    if (actionId === 'adiar') {
      var p = getPlugin();
      if (!p || !p.schedule) return;

      var at = new Date(Date.now() + 10 * 60 * 1000);
      var snoozeId = hashId('snooze|' + extra.key + '|' + at.getTime());

      p.schedule({
        notifications: [{
          id: snoozeId,
          title: 'LEMBRETE — MEDICAÇÃO',
          body: notification.body || ('Hora da medicação — ' + time),
          schedule: { at: at },
          sound: SOUND,
          vibrate: true,
          actionTypeId: ACTION_ID,
          extra: extra
        }]
      }).catch(function (err) {
        console.warn('[CuidaBem] falha ao adiar alarme:', err);
      });
    }
  }

  function doTest(p, at) {
    p.schedule({
      notifications: [{
        id: hashId('test|' + Date.now()),
        title: 'TESTE DE ALARME',
        body: 'Se você viu esta notificação, o alarme nativo está funcionando.',
        schedule: { at: at },
        sound: SOUND,
        vibrate: true,
        actionTypeId: ACTION_ID,
        extra: {}
      }]
    }).catch(function (err) {
      console.warn('[CuidaBem] falha no teste do alarme:', err);
    });
  }

  function test() {
    var p = getPlugin();
    if (!p || !p.schedule) {
      alert('Plugin de notificações nativas não disponível neste builder.');
      return Promise.resolve(false);
    }

    var at = new Date(Date.now() + 5000);
    if (p.requestPermissions) {
      return requestPermission().then(function () {
        doTest(p, at);
        return true;
      });
    }
    doTest(p, at);
    return Promise.resolve(true);
  }

  function init() {
    registerActions();
    requestPermission().then(function () { return sync(); });

    var p = getPlugin();
    if (p && p.addListener) {
      p.addListener('localNotificationActionPerformed', handleAction);
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) queueSync();
    });
    window.addEventListener('focus', queueSync);

    var original = window.saveState;
    if (typeof original === 'function' && !original.__cuidabemWrapped) {
      window.saveState = function () {
        var result = original.apply(this, arguments);
        queueSync();
        return result;
      };
      window.saveState.__cuidabemWrapped = true;
    }
  }

  window.cuidabemNativeAlarms = {
    init: init,
    requestPermission: requestPermission,
    sync: sync,
    test: test,
    handleAction: handleAction
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

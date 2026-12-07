// Service worker: cho phép cài app lên màn hình chính, mở được khi mất mạng,
// và hiện thông báo trên Android.
// Mỗi lần cập nhật app, tăng số phiên bản này để điện thoại tải bản mới.
const CACHE = 'lich-cv-v11';
// Thư viện Firebase (phần đồng bộ): bản cố định phiên bản nên lưu lại dùng mãi, mở app khi mất mạng vẫn chạy
const FIREBASE_LIB = 'https://www.gstatic.com/firebasejs/';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Ưu tiên bản mới trên mạng; mất mạng thì dùng bản đã lưu
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method === 'GET' && e.request.url.startsWith(FIREBASE_LIB)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    })));
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;   // ntfy.sh, máy chủ Firebase... đi thẳng
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});

// Bấm vào thông báo → mở lại app
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) if ('focus' in c) return c.focus();
      return self.clients.openWindow('./');
    })
  );
});

const pipCache='pip-pages-78016d6ce5'
self.addEventListener('install',event=>event.waitUntil(caches.open(pipCache).then(c=>c.addAll(["/","/color-book/","/about/","/contact/","/privacy-policy/","/terms/"]))))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('pip-pages-')&&k!==pipCache).map(k=>caches.delete(k))))))
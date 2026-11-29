const scope=new URL(self.registration.scope);
const prefix='fridge-biyori-web:'+scope.pathname+':';
const CACHE=prefix+'v5';
const FILES=['/','/index.html','/privacy.html','/support.html','/help.css','/style.css','/recipes.css','/mobile.css','/recipes.js','/recipe-library.js','/food-policy.js','/app.js','/pwa.js','/mobile-ui.js','/food-ocr-policy.js','/food-ocr.js','/ocr-preprocess.js','/package-ocr-ui.js','/food-recognition-policy.js','/food-recognition.js','/recognition-foods.html','/third-party.html','/licenses/Apache-2.0.txt','/licenses/ocr-notices.txt','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png','/icons/icon-maskable-512.png','/icons/apple-touch-icon.png'];
const paths=new Map(FILES.map(path=>[new URL('.'+path,scope).pathname,path]));
async function safeResponse(response,path){if(!response||!response.ok||response.redirected)return false;const type=response.headers.get('content-type')||'';if(path==='/'||path.endsWith('.html'))return type.includes('text/html')&&(await response.clone().text()).includes('name="application-name" content="冷蔵庫日和"');return !type.includes('text/html');}
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await Promise.all(FILES.map(async path=>{const response=await fetch(new Request(new URL('.'+path,scope),{cache:'reload',credentials:'same-origin'}));if(!await safeResponse(response,path))throw new Error('App shell unavailable');await cache.put(new URL('.'+path,scope).href,response);}));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{await Promise.all((await caches.keys()).filter(key=>key.startsWith(prefix)&&key!==CACHE).map(key=>caches.delete(key)));await self.clients.claim();})()));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method==='GET'&&url.origin===self.location.origin&&aiPaths.has(url.pathname)){event.respondWith(recognitionResponse(event.request));return;}if(event.request.method!=='GET'||url.origin!==self.location.origin||!paths.has(url.pathname))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const response=await fetch(event.request);if(await safeResponse(response,paths.get(url.pathname)))await cache.put(url.pathname,response.clone());return response;}catch{const cached=await cache.match(url.pathname);if(cached)return cached;return new Response('通信できません。接続後にもう一度開いてください。',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}})());
});


const AI_CACHE='fridge-biyori-model:'+new URL(self.registration.scope).pathname+':effnet0-v1-mp0.10.32';
const OCR_CACHE='fridge-biyori-ocr:'+new URL(self.registration.scope).pathname+':tess6.0.1-jpn8741641-p1';
const AI_FILES=[
 'food-recognition-worker.js','vendor/mediapipe-0.10.32/vision.js',
 'vendor/mediapipe-0.10.32/wasm/vision_wasm_internal.js',
 'vendor/mediapipe-0.10.32/wasm/vision_wasm_internal.wasm',
 'vendor/mediapipe-0.10.32/wasm/vision_wasm_nosimd_internal.js',
 'vendor/mediapipe-0.10.32/wasm/vision_wasm_nosimd_internal.wasm',
 'models/efficientnet-lite0-int8-v1.tflite',
 'vendor/tesseract-6.0.1/tesseract.min.js','vendor/tesseract-6.0.1/worker.min.js',
 'vendor/tesseract-6.0.1/core/tesseract-core.wasm.js',
 'vendor/tesseract-6.0.1/core/tesseract-core-simd.wasm.js',
 'vendor/tesseract-6.0.1/core/tesseract-core-lstm.wasm.js',
 'vendor/tesseract-6.0.1/core/tesseract-core-simd-lstm.wasm.js',
 'models/tessdata-fast/jpn.traineddata','models/tessdata-fast/jpn_vert.traineddata'
];
const aiPaths=new Set(AI_FILES.map(file=>new URL(file,self.registration.scope).pathname));
async function recognitionResponse(request){
 const pathname=new URL(request.url).pathname;
 const cache=await caches.open(pathname.includes('/tesseract-6.0.1/')||pathname.includes('/tessdata-fast/')?OCR_CACHE:AI_CACHE);
 const cached=await cache.match(request);
 if(cached)return cached;
 const response=await fetch(request);
 if(!response.ok||(response.headers.get('content-type')||'').includes('text/html'))throw Error('Recognition asset unavailable');
 try{await cache.put(request,response.clone())}catch{}
 return response;
}

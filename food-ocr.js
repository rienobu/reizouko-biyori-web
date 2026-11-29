(function () {
  let library, queue = Promise.resolve(), current;
  function load() {
    if (!library) library = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'vendor/tesseract-6.0.1/tesseract.min.js';
      script.onload = () => resolve(Tesseract);
      script.onerror = () => reject(new Error('OCR library unavailable'));
      document.head.append(script);
    }).catch(error => { library = null; throw error; });
    return library;
  }
  function cancel() {
    if (!current) return;
    current.cancelled = true;
    current.reject(new Error('OCR cancelled'));
    if (current.worker) void current.worker.terminate();
    else current.nativeWorker?.terminate();
    current = null;
  }
  function recognize(images, options = {}) {
    cancel();
    const job = { cancelled: false, worker: null };
    current = job;
    const cancelled = new Promise((_, reject) => { job.reject = reject; });
    const operation = queue.catch(() => {}).then(async () => {
      if (job.cancelled) return [];
      const engine = await load();
      if (job.cancelled) return [];
      const initialized = performance.now();
      const worker = await Promise.race([engine.createWorker(options.mode==='vertical'?'jpn_vert':'jpn', 1, {
        workerPath: new URL('vendor/tesseract-6.0.1/worker.min.js', document.baseURI).href,
        corePath: new URL('vendor/tesseract-6.0.1/core', document.baseURI).href,
        langPath: new URL('models/tessdata-fast', document.baseURI).href,
        gzip: false, workerBlobURL: false,
        // Service Worker handles versioned asset caching; do not retain a second unversioned language copy.
        cacheMethod: 'none', errorHandler: () => {},
        onWorkerCreated: worker => { job.nativeWorker = worker; }
      }), cancelled]);
      job.worker = worker;
      try {
        if (job.cancelled) return [];
        const psm={name:'7',date:'7',vertical:'5'}[options.mode]||'11';
        await worker.setParameters({ tessedit_pageseg_mode: psm });
        const initializationMs = performance.now() - initialized;
        const results = [];
        for (const entry of images) {
          if (job.cancelled) break;
          let prepared;
          const image=entry.image||entry;
          if(globalThis.FridgeOCRPreprocess && options.preprocess!==false){
            prepared=await FridgeOCRPreprocess.prepare(image,entry.preprocess||{},()=>!job.cancelled);
          }
          const canvas=prepared?.canvas||image;
          const started = performance.now();
          try {
            const { data } = await Promise.race([worker.recognize(canvas), cancelled]);
            results.push({ text: data.text || '', confidence: data.confidence || 0,
              initializationMs, inferenceMs: performance.now() - started,
              preprocessMs:prepared?.preprocessMs||0,canvasBytes:prepared?.canvasBytes||canvas.width*canvas.height*4 });
          } finally {if(prepared){canvas.width=canvas.height=1;}}
        }
        return results;
      } finally {
        void worker.terminate();
        job.worker = null;
      }
    });
    // Serialize startup as well as inference: avoid overlapping WASM allocations on phones.
    queue = operation;
    const timer = setTimeout(() => {
      job.cancelled = true;
      job.reject(new Error('OCR timeout'));
      if (job.worker) void job.worker.terminate();
      else job.nativeWorker?.terminate();
    }, 60000);
    return Promise.race([operation, cancelled]).finally(() => {
      clearTimeout(timer);
      job.nativeWorker?.terminate();
      if (current === job) current = null;
    });
  }
  globalThis.FridgeFoodOCR = { recognize, cancel };
})();

(function () {
  if (globalThis.FridgePersistence?.isIOS) return;
  const panel = document.querySelector('#recognition');
  const status = document.querySelector('#recognitionStatus');
  const choices = document.querySelector('#recognitionCandidates');
  const name = document.querySelector('#name');
  const kind = document.querySelector('#kind');
  const dialog = document.querySelector('#register');
  const retry = document.querySelector('#recognitionRetry');
  const deadlines = document.querySelector('#recognitionDeadlines');
  let originalPhoto;
  let worker, pending, generation = 0, manual = false, automaticName = null;
  panel.hidden = false;
  document.querySelector('.prototype').textContent =
    '一部の食材名を写真から候補表示できます。名前と期限を確認してから登録してください。';

  function invalidate() {
    generation++;
    choices.replaceChildren();
    deadlines?.replaceChildren();
    const rawText=document.querySelector('#ocrReadText');if(rawText)rawText.textContent='';
    globalThis.FridgeFoodOCR?.cancel();
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new Error('superseded'));
      pending = null;
    }
    stopWorker();
    status.textContent = '';
    retry.hidden = true;
    panel.setAttribute('aria-busy', 'false');
  }
  function resetDraft() {
    invalidate();
    manual = false;
    automaticName = null;
    originalPhoto = null;
    globalThis.FridgePackageOCR?.clear();
  }
  function resetPhoto() {
    invalidate();
    if (automaticName && name.value === automaticName && !manual) {
      name.value = '';
      updateFoodEstimate();
    }
    automaticName = null;
    originalPhoto = null;
    globalThis.FridgePackageOCR?.clear();
  }
  function setSource(bitmap) {
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    originalPhoto = document.createElement('canvas');
    originalPhoto.width = Math.max(1, Math.round(bitmap.width * scale));
    originalPhoto.height = Math.max(1, Math.round(bitmap.height * scale));
    originalPhoto.getContext('2d').drawImage(bitmap, 0, 0, originalPhoto.width, originalPhoto.height);
    globalThis.FridgePackageOCR?.setSource(originalPhoto);
  }
  function stopWorker() {
    worker?.terminate();
    worker = null;
  }
  function infer(bitmap) {
    // One operation at a time keeps large WASM allocations bounded.
    if (pending) {
      bitmap.close();
      return Promise.reject(new Error('busy'));
    }
    return new Promise((resolve, reject) => {
      try {
        if (!worker) worker = new Worker('food-recognition-worker.js');
        const activeWorker = worker;
        const timer = setTimeout(() => {
          pending = null;
          stopWorker();
          reject(new Error('timeout'));
        }, 45000);
        pending = { resolve, reject, timer };
        worker.onmessage = ({ data }) => {
          if (!pending || worker !== activeWorker) return;
          const task = pending;
          pending = null;
          clearTimeout(task.timer);
          if (data.error) {
            stopWorker();
            task.reject(new Error(data.error));
          } else task.resolve(data);
        };
        worker.onerror = () => {
          if (worker !== activeWorker) return;
          const task = pending;
          pending = null;
          if (task) {
            clearTimeout(task.timer);
            task.reject(new Error('worker'));
          }
          stopWorker();
        };
        worker.postMessage({ id: generation, bitmap }, [bitmap]);
      } catch (error) {
        bitmap.close();
        if (pending) clearTimeout(pending.timer);
        pending = null;
        stopWorker();
        reject(error);
      }
    });
  }
  async function start(options = {}) {
    invalidate();
    if (!dialog.open || kind.value !== 'food' || !sourceImage) return;
    const request = generation;
    if (automaticName && name.value === automaticName && !manual) {
      name.value = '';
      automaticName = null;
      updateFoodEstimate();
    }
    const initialName = name.value;
    status.textContent = '写真を確認しています。初回は認識用データの取得に時間がかかります。';
    panel.setAttribute('aria-busy', 'true');
    try {
      if (!globalThis.Worker || !globalThis.createImageBitmap) {
        throw new Error('unsupported');
      }
      // A new crop replaces a running request; release its worker and WASM memory.
      if (pending) {
        clearTimeout(pending.timer);
        pending.reject(new Error('superseded'));
        pending = null;
        stopWorker();
      }
      const [x, y, width, height] = selectedCrop || [0, 0, sourceImage.width, sourceImage.height];
      const crop = document.createElement('canvas');
      crop.width = 224;
      crop.height = 224;
      crop.getContext('2d').drawImage(sourceImage, x, y, width, height, 0, 0, 224, 224);
      const bitmap = await createImageBitmap(crop);
      if (request !== generation) { bitmap.close(); return; }
      let result;
      try { if(options.ocrOnly){bitmap.close();result={categories:[]};}else result = await infer(bitmap); }
      catch { result = { categories: [], failed: true }; }
      if (request !== generation || !dialog.open || kind.value !== 'food') return;
      let selection = FridgeRecognitionPolicy.select(result.categories);
      let texts = [], ocrFailed = false;
      // Release classification WASM before allocating OCR WASM on memory-constrained phones.
      stopWorker();
      if (globalThis.FridgeFoodOCR) {
        status.textContent = '商品名と期限の文字を確認しています。名前は入力できます。';
        const inputs = [];
        // The uncropped photo keeps expiry/product text that a tight food crop may omit.
        const chosen=options.ocrOnly?globalThis.FridgePackageOCR?.selection():null;
        if(chosen)inputs.push(chosen);
        else {
          inputs.push({image:originalPhoto||sourceImage});
          if(selectedCrop)inputs.push({image:sourceImage,preprocess:{region:[selectedCrop[0]/sourceImage.width,selectedCrop[1]/sourceImage.height,selectedCrop[2]/sourceImage.width,selectedCrop[3]/sourceImage.height]}});
        }
        try { texts = await FridgeFoodOCR.recognize(inputs,{mode:chosen?.mode}); }
        catch { ocrFailed = true; }
        if (request !== generation || !dialog.open || kind.value !== 'food') return;
        const rawText=document.querySelector('#ocrReadText');if(rawText)rawText.textContent=texts.map(x=>x.text).join('\n').slice(0,1500);
        selection = FridgeOCRPolicy.combine(selection, texts);
        const dates = [...new Map(texts.flatMap(x => FridgeOCRPolicy.parseDeadlines(x.text))
          .map(x => [x.type + x.date, x])).values()].slice(0, 3);
        for (const date of dates) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = `${date.type === 'use' ? '消費期限' : '賞味期限'} ${date.date}：確認してこの期限を使う`;
          button.onclick = () => {
            if (request !== generation) return;
            document.querySelector('#expiry').value = date.date;
            document.querySelector('#deadlineType').value = date.type;
            status.textContent = '確認した期限を入力しました。修正してから登録することもできます。';
          };
          deadlines?.append(button);
        }
      }
      const canFill = !manual && !initialName && !name.value;
      if (selection.automatic && canFill) {
        automaticName = selection.candidates[0].name;
        name.value = automaticName;
        updateFoodEstimate();
        status.textContent = '候補を入力しました。名前を確認・修正してから登録してください。';
      } else {
        status.textContent = selection.candidates.length
          ? selection.conflict ? '写真と文字の結果が異なります。食材名を選ぶか入力してください。' : '食材の候補です。名前欄は自由に修正できます。'
          : '食材を確認できませんでした。名前を入力して登録できます。';
      }
      if (ocrFailed || result.failed) {
        status.textContent += ' 認識の一部を利用できませんでした。名前や期限は手入力できます。';
        retry.hidden = false;
      }
      for (const candidate of selection.candidates) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = candidate.name;
        button.onclick = () => {
          name.value = candidate.name;
          manual = true;
          automaticName = null;
          updateFoodEstimate();
          status.textContent = candidate.name + 'を選びました。内容を確認して登録してください。';
        };
        choices.append(button);
      }
    } catch (error) {
      if (request !== generation) return;
      status.textContent = '画像認識を利用できませんでした。名前を入力して登録できます。';
      retry.hidden = false;
    } finally {
      if (request === generation) panel.setAttribute('aria-busy', 'false');
    }
  }
  name.addEventListener('input', () => { manual = true; automaticName = null; });
  kind.addEventListener('change', invalidate);
  dialog.addEventListener('close', () => {
    // A queued close event may belong to the previous draft if the dialog was reopened immediately.
    if (dialog.open) return;
    invalidate();
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new Error('closed'));
      pending = null;
    }
    stopWorker();
    originalPhoto = null;
    globalThis.FridgePackageOCR?.clear();
  });
  retry.onclick = start;
  globalThis.FridgeFoodRecognition = { start, invalidate, resetDraft, resetPhoto, setSource };
})();

(function () {
  if (globalThis.FridgePersistence?.isIOS) return;
  const panel = document.querySelector('#recognition');
  const status = document.querySelector('#recognitionStatus');
  const choices = document.querySelector('#recognitionCandidates');
  const name = document.querySelector('#name');
  const kind = document.querySelector('#kind');
  const dialog = document.querySelector('#register');
  const retry = document.querySelector('#recognitionRetry');
  let worker, pending, generation = 0, manual = false, automaticName = null;
  panel.hidden = false;
  document.querySelector('.prototype').textContent =
    '一部の食材名を写真から候補表示できます。名前と期限を確認してから登録してください。';

  function invalidate() {
    generation++;
    choices.replaceChildren();
    status.textContent = '';
    retry.hidden = true;
    panel.setAttribute('aria-busy', 'false');
  }
  function resetDraft() {
    invalidate();
    manual = false;
    automaticName = null;
  }
  function resetPhoto() {
    invalidate();
    if (automaticName && name.value === automaticName && !manual) {
      name.value = '';
      updateFoodEstimate();
    }
    automaticName = null;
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
  async function start() {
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
      if (!globalThis.Worker || !globalThis.OffscreenCanvas || !globalThis.createImageBitmap) {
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
      const result = await infer(bitmap);
      if (request !== generation || !dialog.open || kind.value !== 'food') return;
      const selection = FridgeRecognitionPolicy.select(result.categories);
      const canFill = !manual && !initialName && !name.value;
      if (selection.automatic && canFill) {
        automaticName = selection.candidates[0].name;
        name.value = automaticName;
        updateFoodEstimate();
        status.textContent = '候補を入力しました。名前を確認・修正してから登録してください。';
      } else {
        status.textContent = selection.candidates.length
          ? '食材の候補です。名前欄は自由に修正できます。'
          : '食材を確認できませんでした。名前を入力して登録できます。';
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
    invalidate();
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(new Error('closed'));
      pending = null;
    }
    stopWorker();
  });
  retry.onclick = start;
  globalThis.FridgeFoodRecognition = { start, invalidate, resetDraft, resetPhoto };
})();

/* MediaPipe 0.10.32 and EfficientNet-Lite0 INT8 v1; see third-party.html. */
importScripts('vendor/mediapipe-0.10.32/vision.js');

let classifier;
async function initialize() {
  if (classifier) return classifier;
  const files = await MediaPipeVision.FilesetResolver.forVisionTasks(
    new URL('vendor/mediapipe-0.10.32/wasm', self.location.href).href
  );
  classifier = await MediaPipeVision.ImageClassifier.createFromOptions(files, {
    baseOptions: {
      modelAssetPath: new URL('models/efficientnet-lite0-int8-v1.tflite', self.location.href).href,
      delegate: 'CPU'
    },
    runningMode: 'IMAGE',
    maxResults: 10,
    scoreThreshold: 0
  });
  return classifier;
}
self.onmessage = async ({ data }) => {
  const { id, bitmap } = data;
  const started = performance.now();
  try {
    const model = await initialize();
    const loaded = performance.now();
    const result = model.classify(bitmap);
    self.postMessage({
      id,
      categories: result.classifications[0]?.categories || [],
      initializationMs: loaded - started,
      inferenceMs: performance.now() - loaded
    });
  } catch (error) {
    self.postMessage({ id, error: String(error.message || error) });
  } finally {
    bitmap.close();
  }
};

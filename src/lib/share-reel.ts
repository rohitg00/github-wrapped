export function reelFormat(canvas: HTMLCanvasElement) {
  if (typeof MediaRecorder === "undefined" || typeof canvas.captureStream !== "function") return null;
  return ["video/mp4;codecs=avc1.42001f", "video/mp4", "video/webm;codecs=vp8", "video/webm"]
    .find(type => MediaRecorder.isTypeSupported(type)) ?? null;
}

export function makeReel(frames: HTMLCanvasElement[], signal: AbortSignal, progress: (value: number) => void, reduced: boolean): Promise<{blob: Blob; extension: string}> {
  const output = document.createElement("canvas");
  output.width = 720; output.height = 1280;
  const ctx = output.getContext("2d", { alpha: false }), mimeType = reelFormat(output);
  if (!ctx || !mimeType) return Promise.reject(new Error("Video export isn’t supported in this browser. You can still download the cards."));
  if (signal.aborted) return Promise.reject(new DOMException("Canceled", "AbortError"));
  const chapters = frames.length, clipMs = 3000, duration = chapters * clipMs;
  const draw = (time: number) => {
    const index = Math.min(chapters - 1, Math.floor(time / clipMs));
    const fade = reduced || !index ? 1 : Math.min(1, (time % clipMs) / 260);
    if (fade < 1) ctx.drawImage(frames[index - 1], 0, 0, 720, 1280);
    ctx.globalAlpha = fade;
    ctx.drawImage(frames[index], 0, 0, 720, 1280);
    ctx.globalAlpha = 1;
  };
  draw(0);
  const stream = output.captureStream(24);
  const release = () => stream.getTracks().forEach(track => track.stop());
  let recorder: MediaRecorder;
  try { recorder = new MediaRecorder(stream, {mimeType, videoBitsPerSecond: 3_500_000}); }
  catch (error) { release(); return Promise.reject(error); }
  return new Promise((resolve, reject) => {
    let timer: number | undefined, canceled = false;
    const chunks: Blob[] = [];
    const clean = () => {
      window.clearInterval(timer);
      signal.removeEventListener("abort", cancel);
      document.removeEventListener("visibilitychange", hidden);
      release();
    };
    const cancel = () => {
      canceled = true;
      if (recorder.state !== "inactive") recorder.stop();
    };
    const hidden = () => { if (document.hidden) cancel(); };
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onerror = () => { clean(); reject(new Error("Video encoding failed.")); };
    recorder.onstop = () => {
      clean();
      if (canceled) { reject(new DOMException("Canceled", "AbortError")); return; }
      const type = recorder.mimeType.split(";")[0] || mimeType.split(";")[0];
      const blob = new Blob(chunks, {type});
      if (!blob.size) { reject(new Error("No video was produced.")); return; }
      resolve({blob, extension: type === "video/mp4" ? "mp4" : "webm"});
    };
    try { recorder.start(); } catch (error) { clean(); reject(error); return; }
    signal.addEventListener("abort", cancel, { once: true });
    document.addEventListener("visibilitychange", hidden);
    const start = performance.now();
    timer = window.setInterval(() => {
      if (recorder.state === "inactive") return;
      const time = performance.now() - start;
      draw(time);
      progress(Math.min(100, Math.floor(time / duration * 100)));
      if (time >= duration) recorder.stop();
    }, 1000 / 24);
  });
}

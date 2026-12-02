import { drawCard, type StoryArt } from "./share-art";
import { reelMusic } from "./reel-music";

export const REEL_SECONDS = 16;

export function reelFormat(canvas: HTMLCanvasElement, sound = false) {
  if (typeof MediaRecorder === "undefined" || typeof canvas.captureStream !== "function") return null;
  const choices = sound
    ? ['video/mp4;codecs="avc1.42001f,mp4a.40.2"', 'video/mp4;codecs="avc1,mp4a.40.2"', "video/webm;codecs=vp8,opus", "video/webm"]
    : ["video/mp4;codecs=avc1.42001f", "video/mp4", "video/webm;codecs=vp8", "video/webm"];
  return choices.find(type => MediaRecorder.isTypeSupported(type)) ?? null;
}

export async function makeReel(frames: HTMLCanvasElement[], data: StoryArt, signal: AbortSignal, progress: (value: number) => void, reduced: boolean, sound: boolean): Promise<{blob: Blob; extension: string}> {
  const output = document.createElement("canvas");
  output.width = 720; output.height = 1280;
  const ctx = output.getContext("2d", { alpha: false }), mimeType = reelFormat(output, sound);
  if (!ctx || !mimeType) return Promise.reject(new Error("Video export isn’t supported in this browser. You can still download the cards."));
  if (signal.aborted) return Promise.reject(new DOMException("Canceled", "AbortError"));
  const chapters = frames.length, duration = REEL_SECONDS * 1000, clipMs = duration / chapters;
  const ink = ["#aa3b2f", "#aee7c2", "#f7c191", "#e7c8dd"];
  const draw = (time: number) => {
    const index = Math.min(chapters - 1, Math.floor(time / clipMs));
    const elapsed = Math.min(clipMs, time - index * clipMs);
    const animationMs = index === 0 ? 1400 : 1000;
    const reveal = Math.min(1, Math.max(.02, elapsed / animationMs));
    if (!reduced && index < 3 && reveal < 1) {
      ctx.save(); ctx.scale(2 / 3, 2 / 3);
      drawCard(ctx, data, "portrait", index, 1 - (1 - reveal) ** 1.5);
      ctx.restore();
    } else {
      ctx.drawImage(frames[index], 0, 0, 720, 1280);
    }
    // Quiet progress rail mirrors the chapter count, without obscuring card artwork.
    if (!reduced) {
      for (let i = 0; i < chapters; i++) {
        const x = 60 + i * 153;
        ctx.fillStyle = ink[index] + "35"; ctx.fillRect(x, 1181, 140, 4);
        if (i <= index) {
          ctx.fillStyle = ink[index]; ctx.fillRect(x, 1181, 140 * (i === index ? elapsed / clipMs : 1), 4);
        }
      }
    }
  };
  draw(0);
  const stream = output.captureStream(24);
  let audio: AudioContext | undefined, source: AudioBufferSourceNode | undefined;
  const release = () => {
    stream.getTracks().forEach(track => track.stop());
    if (audio && audio.state !== "closed") void audio.close().catch(() => {});
  };
  let recorder: MediaRecorder;
  try {
    if (sound) {
      audio = new AudioContext();
      const started = audio.resume();
      let deadline: number | undefined;
      try {
        await Promise.race([started, new Promise<never>((_, reject) => {
          deadline = window.setTimeout(() => reject(new Error("Audio did not start")), 2500);
        })]);
      } finally { window.clearTimeout(deadline); }
      if (signal.aborted || document.hidden) throw new DOMException("Canceled", "AbortError");
      const destination = audio.createMediaStreamDestination();
      const track = destination.stream.getAudioTracks()[0];
      if (!track) throw new Error("Missing audio track");
      stream.addTrack(track);
      const pcm = reelMusic(audio.sampleRate, REEL_SECONDS);
      const buffer = audio.createBuffer(1, pcm.length, audio.sampleRate);
      buffer.copyToChannel(pcm, 0);
      source = audio.createBufferSource(); source.buffer = buffer; source.connect(destination);
    }
    recorder = new MediaRecorder(stream, {mimeType, videoBitsPerSecond:3_500_000, ...(sound ? {audioBitsPerSecond:128_000} : {})});
  } catch (error) {
    release();
    if ((error as Error).name === "AbortError") throw error;
    if (sound) throw new Error("Music couldn’t start in this browser. Turn off the soundtrack and try again.");
    throw error;
  }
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
    try { recorder.start(); source?.start(); } catch (error) {
      recorder.onstop = null;
      if (recorder.state !== "inactive") recorder.stop();
      clean();
      reject(sound ? new Error("This browser couldn’t encode the soundtrack. Turn it off and try again.") : error);
      return;
    }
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

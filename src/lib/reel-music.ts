// "Soft Launch": an original eight-bar loop. No samples, external services, or microphone.
const tau = 2 * Math.PI;
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12);

export function reelMusic(rate: number, seconds: number) {
  const pcm = new Float32Array(Math.round(rate * seconds));
  const chords = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]];
  const bass = [45, 41, 43, 40].map(hz);
  const plucks = chords.map(notes => [0, 2, 1, 3, 1, 2, 3, 2].map(i => hz(notes[i] + 12)));
  let random = 2026, last = 0;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / rate, chord = Math.floor(t / 4) % 4;
    const beat = Math.floor(t * 2) % 4, beatTime = t % 0.5;
    const step = Math.floor(t * 4) % 8, stepTime = t % 0.25;
    const pluck = tau * plucks[chord][step] * stepTime;
    const low = tau * bass[chord] * beatTime;
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    const noise = random / 2147483648 - 1, fizz = noise - last;
    last = noise;
    const note = (Math.sin(pluck) + 0.17 * Math.sin(2 * pluck)) * Math.exp(-11 * stepTime) * Math.min(1, stepTime * 170) * (step % 2 ? .075 : .12);
    const bassLine = (Math.sin(low) + 0.10 * Math.sin(low * 2)) * Math.exp(-6 * beatTime) * Math.min(1, beatTime * 100) * (beat % 2 ? .11 : .19);
    const kick = beat % 2 === 0 ? Math.sin(tau * (49 * beatTime + 1.15 * (1 - Math.exp(-50 * beatTime)))) * Math.exp(-22 * beatTime) * .27 : 0;
    const hat = fizz * Math.exp(-70 * stepTime) * (step % 2 ? .045 : .023);
    const clap = beat % 2 ? fizz * Math.exp(-34 * beatTime) * .065 : 0;
    const finish = Math.min(1, Math.max(0, (seconds - t) / .38), t / .025);
    pcm[i] = (note + bassLine + kick + hat + clap) * finish;
  }
  return pcm;
}

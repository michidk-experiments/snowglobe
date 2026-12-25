export function soundscape() {
  let ctx: AudioContext, out: GainNode, buffer: AudioBuffer
  let enabled = false,
    next = 0,
    note = 0
  function hiss(freq: number, duration: number, volume: number) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      t = ctx.currentTime
    src.buffer = buffer
    filter.type = 'bandpass'
    filter.frequency.value = freq
    gain.gain
      .setValueAtTime(0, t)
      .linearRampToValueAtTime(volume, t + 0.029)
      .exponentialRampToValueAtTime(0.0001, t + duration)
    src.connect(filter).connect(gain).connect(out)
    src.start(t)
    src.stop(t + duration)
  }
  function slide(
    hz: number,
    peak: number,
    end: number,
    duration: number,
    volume: number,
    type: OscillatorType,
  ) {
    const t = ctx.currentTime,
      osc = ctx.createOscillator(),
      gain = ctx.createGain()
    osc.type = type
    osc.frequency
      .setValueAtTime(hz, t)
      .exponentialRampToValueAtTime(peak, t + duration * 0.24)
      .exponentialRampToValueAtTime(end, t + duration)
    gain.gain
      .setValueAtTime(0, t)
      .linearRampToValueAtTime(volume, t + 0.032)
      .exponentialRampToValueAtTime(0.0001, t + duration)
    osc.connect(gain).connect(out)
    osc.start(t)
    osc.stop(t + duration)
  }
  return {
    toggle() {
      if (!ctx) {
        ctx = new AudioContext()
        buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const samples = buffer.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
        out = ctx.createGain()
        out.gain.value = 0
        out.connect(ctx.destination)
      }
      enabled = !enabled
      if (enabled) ctx.resume()
      out.gain.setTargetAtTime(enabled ? 0.44 : 0, ctx.currentTime, 0.04)
      return enabled
    },
    shake(level: number) {
      if (!enabled) return
      hiss(5500, 0.95, 0.32)
      if (level < 2) return
      hiss(1850, 0.32, 0.82)
      hiss(318, 0.98, 0.85)
      slide(147, 72, 29, 1.34, 0.69, 'sine')
      if (level >= 3 && level <= 5) {
        slide(460, 920, 301, 0.96, 0.11, 'triangle')
        slide(580, 1060, 413, 0.72, 0.07, 'triangle')
      }
    },
    update(angle: number, level: number) {
      if (!enabled || ctx.currentTime < next) return
      const t = ctx.currentTime
      next = t + 0.287
      if (level < 2)
        hiss(note % 2 ? 1090 : 551, 0.217, (0.043 + 0.031 * Math.cos(angle)) * (note % 2 ? 0.63 : 1))
      if (level >= 2) hiss(380 + 105 * Math.sin(t * 2.7), 0.97, 0.23)
      if (level >= 2 && level < 5 && note % 7 === 1)
        slide(520, 831 + Math.random() * 160, 471, 0.68, 0.069, 'triangle')
      if (level >= 3 && level < 6) hiss(620 + Math.random() * 1800, 0.61, 0.112)
      if (level >= 6) hiss(136, 0.89, 0.105)
      const tune = [
        76, 0, 71, 0, 79, 0, 0, 0, 74, 0, 71, 0, 67, 0, 0, 0, 69, 0, 72, 0, 76, 0, 79, 0, 78, 0, 0, 0,
        74, 0, 0, 0,
      ]
      if (level < 3 && note % 2 === 0 && tune[note / 2]) {
        for (const multiple of [1, 2.003, 4.012]) {
          const osc = ctx.createOscillator(),
            gain = ctx.createGain()
          osc.frequency.value = (level >= 2 ? 398 : 440) * multiple * 2 ** ((tune[note / 2] - 69) / 12)
          gain.gain
            .setValueAtTime(0, t)
            .linearRampToValueAtTime(0.077 / multiple, t + 0.013)
            .exponentialRampToValueAtTime(0.0001, t + 2.94 / multiple)
          osc.connect(gain).connect(out)
          osc.start(t)
          osc.stop(t + 3)
        }
      }
      note = (note + 1) % (tune.length * 2)
    },
  }
}

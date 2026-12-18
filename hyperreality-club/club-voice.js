import { cast } from './club-bank.js?v=c936af3646cc'

// Only the actor on the other end of this line is loaded. The recording is
// rendered locally to the speakers, never to a WebRTC mic track.
const recordings = new Map()
async function load(bank) {
  if (!recordings.has(bank.file)) {
    const url = new URL('./voices/' + bank.file, import.meta.url)
    url.searchParams.set('v', bank.revision)
    recordings.set(bank.file, fetch(url).then(response => {
      if (!response.ok) throw Error('Recording unavailable')
      return response.arrayBuffer()
    }).catch(error => {
      recordings.delete(bank.file)
      throw error
    }))
  }
  return recordings.get(bank.file)
}

export class ClubVoice {
  constructor({ onSpeaking = () => {}, onHum = () => {} } = {}) {
    this.onSpeaking = onSpeaking
    this.onHum = onHum
    this.generation = 0
  }

  // Call from a gesture, even if the other end takes a second to connect.
  unlock() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext
      if (!Audio) return false
      this.audio ??= new Audio()
      if (this.audio.state !== 'running') this.audio.resume().catch(() => {})
      return true
    } catch {
      return false
    }
  }

  async speak(id, name, text) {
    if (!Object.hasOwn(cast, name)) return false
    const bank = cast[name]
    if (!Object.hasOwn(bank.lines, text)) return false
    this.stop()
    const generation = this.generation
    if (!this.unlock()) return false
    const audio = this.audio
    try {
      const [first, last] = bank.lines[text]
      const data = await load(bank)
      if (this.generation !== generation) return false
      const clip = await audio.decodeAudioData(data.slice(first, last))
      // Hang-up, mute, and changing lines also cancel in-flight decodes.
      if (this.generation !== generation || audio.state !== 'running') return false
      const source = audio.createBufferSource()
      source.buffer = clip
      source.connect(audio.destination)
      source.onended = () => {
        if (this.playing?.source !== source) return
        source.disconnect()
        this.playing = null
        this.quietUntil = performance.now() + 300
        this.onSpeaking(id, false)
      }
      source.start()
      this.playing = { source, id }
      this.onSpeaking(id, true)
      return true
    } catch {
      // The same line is already visible as a caption.
      return false
    }
  }

  stop() {
    this.generation++
    if (!this.playing) return
    const { source, id } = this.playing
    this.playing = null
    source.onended = null
    source.stop()
    source.disconnect()
    this.quietUntil = performance.now() + 300
    this.onSpeaking(id, false)
  }

  // A hum is a local button you can sing. Look for one steady pitched note
  // while an agent line is open. There is no speech recognition or recording.
  listen(id, stream) {
    const mic = id && stream?.getAudioTracks().find(t => t.readyState === 'live')
    if (mic && this.listener?.mic === mic && this.listener.id === id) return
    if (this.listener) {
      const {timer, source} = this.listener
      clearInterval(timer)
      source.disconnect()
      this.listener = null
    }
    if (!mic || !this.unlock()) return
    const ctx = this.audio
    const spectrum = ctx.createAnalyser()
    spectrum.fftSize = 4096
    spectrum.smoothingTimeConstant = 0.12
    const bins = new Float32Array(spectrum.frequencyBinCount)
    const width = ctx.sampleRate / spectrum.fftSize
    const source = ctx.createMediaStreamSource(new MediaStream([mic]))
    source.connect(spectrum) // Deliberately no monitor, speakers or remote output.
    let root = 0, since = 0, held = false, silence = 0
    const timer = setInterval(() => {
      if (mic.readyState !== 'live') return this.listen(null)
      const now = performance.now()
      if (this.playing || now < this.quietUntil || document.hidden || ctx.state !== 'running') {
        root = 0
        return
      }
      spectrum.getFloatFrequencyData(bins)
      const pitch = humPitch(bins, width)
      if (!pitch) {
        root = 0
        if (++silence >= 3) held = false
        return
      }
      silence = 0
      if (held) return
      if (!root || Math.abs(pitch - root) > Math.max(width * 1.3, root * .09)) {
        root = pitch
        since = now
      } else if (now - since >= 680) {
        held = true
        this.onHum(id)
      }
    }, 75)
    this.listener = { id, mic, timer, source }
  }

  close() {
    this.listen(null)
    this.stop()
    this.audio?.close().catch(() => {})
    this.audio = null
  }
}

// Reject breathing, isolated clicks and broadband noise. A sung vowel can
// carry considerable energy in the harmonics above its fundamental.
function humPitch(bins, width) {
  const from = Math.ceil(75 / width)
  let peak = from
  for (let k = from + 1; k * width <= 520; k++) {
    if (bins[k] > bins[peak]) peak = k
  }
  if (bins[peak] < -52) return 0
  let harmonic = 0, total = 0
  for (let k = from; k * width <= 2200; k++) {
    const power = 10 ** ((bins[k] - bins[peak]) / 10)
    total += power
    const partial = Math.round(k / peak)
    if (partial >= 1 && partial <= 4 && Math.abs(k - partial * peak) <= 2) harmonic += power
  }
  return harmonic > total * .62 ? peak * width : 0
}

// Audio worklet: passes microphone samples to the page in small batches
class Tap extends AudioWorkletProcessor {
  constructor() { super(); this.b = new Float32Array(1024); this.n = 0; }
  process([input]) {
    const x = input[0];
    if (x) for (const v of x) {
      this.b[this.n++] = v;
      if (this.n === this.b.length) { this.port.postMessage(this.b.slice()); this.n = 0; }
    }
    return true;
  }
}
registerProcessor('tap', Tap);

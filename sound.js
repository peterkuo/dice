'use strict';

// Inharmonic modes: frequency in Hz, amplitude and decay time in milliseconds.
// The initial short noise burst is the contact. The modes describe the material.
const DiceAudio = (() => {
  const voices = {
    dice: {noise:2.15, decay:3.2, modes:[
      [635,.61,3.7], [912,.43,4.1], [1351,.53,3.2], [1807,.56,4.4],
      [2173,.42,3.4], [2850,.37,3.1], [3820,.32,2.7], [5310,.18,2]
    ]},
    glass: {noise:1.55, decay:2.9, modes:[
      [376,.33,7.4], [645,.38,8.7], [854,.34,7.6], [1448,.33,6.3],
      [1970,.29,8], [2654,.26,6.1], [3190,.29,5], [4767,.19,4.2]
    ]},
    felt: {noise:2.1, decay:6, modes:[
      [158,.66,8.6], [251,.58,6.6], [377,.49,6], [610,.32,4.5], [951,.19,3.3]
    ]}
  };

  function synth(kind,rate) {
    const {noise,decay,modes}=voices[kind];
    const length=Math.ceil(rate*.1);
    const data=new Float32Array(length);
    // Keep sound generation independent of the random impulses in Cup.toss().
    let seed=119, low=0, peak=0, room=0;
    for (let i=0;i<length;i++) {
      const ms=i*1000/rate;
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const white=seed/2147483648-1;
      low+=(white-low)*(kind==='felt' ? .12 : .52);
      room+=(white-room)*.19;
      let value=noise*low*Math.exp(-ms/decay);
      for (const [hz,amp,life] of modes) {
        value+=amp*Math.sin(2*Math.PI*hz*ms/1000)*Math.exp(-ms/life);
      }
      const tail=(kind==='felt' ? .31 : .53)*room*(1-Math.exp(-ms/4))*Math.exp(-ms/16);
      data[i]=(Math.tanh(value*.83)+tail)*Math.min(1,ms/.28,(length-i)/64);
      peak=Math.max(peak,Math.abs(data[i]));
    }
    // Two short reflections from the enclosure soften the dry attack.
    for (let i=length-1;i>=0;i--) {
      const first=data[i-Math.round(rate*.0037)] || 0;
      const second=data[i-Math.round(rate*.0083)] || 0;
      data[i]=(data[i]+.24*first-.12*second)/peak;
    }
    return data;
  }

  function volume(kind,speed) {
    const level=Math.min(1,Math.max(0,(speed-.85)/18));
    return Math.pow(level,.7)*(kind==='felt' ? .29 : .42);
  }

  class Player {
    constructor(report) {
      this.report=report;
      this.sources=new Set();
      this.enabled=true;
      this.blocked=false;
      this.serial=0;
    }

    status(blocked) {
      if (blocked===this.blocked) return;
      this.blocked=blocked;
      this.report();
    }

    // Call directly from a tap, including the tap requesting motion permission.
    async unlock(test=false) {
      if (!this.enabled && !test) return false;
      try {
        if (!this.ctx || this.ctx.state==='closed') {
          const Audio=window.AudioContext || window.webkitAudioContext;
          const ctx=this.ctx=new Audio({latencyHint:'interactive'});
          this.buffers={};
          ctx.onstatechange=()=>{
            if (ctx===this.ctx && !document.hidden) this.status(ctx.state!=='running');
          };
        }
        const ctx=this.ctx;
        if (ctx.state!=='running') {
          // A blocked resume can stay pending without rejecting.
          clearTimeout(this.timer);
          this.timer=setTimeout(()=>this.status(ctx.state!=='running'),1000);
          await ctx.resume();
          clearTimeout(this.timer);
        }
        this.status(ctx.state!=='running');
        return !this.blocked;
      } catch {
        this.status(true);
        return false;
      }
    }

    stop() {
      this.serial++;
      clearTimeout(this.timer);
      for (const source of this.sources) {
        try { source.stop(); } catch {}
      }
      this.sources.clear();
    }

    hit(kind,speed,x=0,delay=0,test=false) {
      const ctx=this.ctx;
      if ((!test && !this.enabled) || document.hidden || !ctx || ctx.state!=='running') return;
      const level=volume(kind,speed);
      if (!level || this.sources.size>=10) return;
      try {
        if (!this.buffers[kind]) {
          const data=synth(kind,ctx.sampleRate);
          const buffer=ctx.createBuffer(1,data.length,ctx.sampleRate);
          buffer.getChannelData(0).set(data);
          this.buffers[kind]=buffer;
        }
        const source=ctx.createBufferSource();
        source.buffer=this.buffers[kind];
        source.playbackRate.value=.94+((++this.serial*7)%13)/100;
        const gain=ctx.createGain();
        gain.gain.value=level/Math.sqrt(1+.4*this.sources.size);
        source.connect(gain);
        if (ctx.createStereoPanner) {
          const pan=ctx.createStereoPanner();
          pan.pan.value=Math.max(-.45,Math.min(.45,x*.18));
          gain.connect(pan).connect(ctx.destination);
        } else gain.connect(ctx.destination);
        source.onended=()=>this.sources.delete(source);
        source.start(ctx.currentTime+delay);
        this.sources.add(source);
      } catch { this.status(true); }
    }

    async preview() {
      const token=++this.serial;
      if (!await this.unlock(true) || token!==this.serial || document.hidden) return;
      this.hit('dice',15,-1,0,true);
      this.hit('glass',13,1,.22,true);
      this.hit('felt',16,0,.47,true);
    }
  }
  return {Player,synth,volume};
})();
if (typeof module!=='undefined') module.exports=DiceAudio;

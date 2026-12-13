      class OfflineVocalSynth {
        constructor() {
          this.ctx = null;
          this.noiseBuffer = null;
        }

        ensureContext() {
          if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
if(AudioCtx){try{this.ctx=new AudioCtx({latencyHint:prefs.latency,...(prefs.rate?{sampleRate:+prefs.rate}:{})})}catch{this.ctx=new AudioCtx()}if(prefs.sink&&this.ctx.setSinkId)this.ctx.setSinkId(prefs.sink).catch(()=>showToast('Using default audio output'))}
          }
          if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
          }
          if (this.ctx && !this.noiseBuffer) {
            this.noiseBuffer = this.createNoiseBuffer(this.ctx);
          }
          return this.ctx;
        }

        createNoiseBuffer(audioCtx) {
          const len = audioCtx.sampleRate * 1.5;
          const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
          return buf;
        }

        midiToFreq(midi) {
          return 440 * Math.pow(2, (midi - 69) / 12);
        }

        triggerNote(audioCtx, noiseBuf, voice, midi, startTime, durationSec) {
          if (!audioCtx) return;
          const vol = Math.max(0, Math.min(1, voice.volume != null ? voice.volume : 0.85));
          if (vol <= 0.001) return;

          const inst = voice.inst || 'vocal_aah';
          const dur = Math.max(0.05, durationSec);
          if(voice.sample&&inst==='sample'){playSample(audioCtx,voice.sample,midi,startTime,dur,vol);return}
          if (inst === 'beatbox') {
            this.triggerBeatbox(audioCtx, noiseBuf, midi, startTime, vol);
            return;
          }

          const freq = this.midiToFreq(midi);
          const master = audioCtx.createGain();
          master.connect(audioOutput(audioCtx));

          if (inst === 'piano') {
            const osc1 = audioCtx.createOscillator();
            const osc2 = audioCtx.createOscillator();
            const filter = audioCtx.createBiquadFilter();
            osc1.type = 'triangle';
            osc2.type = 'sine';
            osc1.frequency.setValueAtTime(freq, startTime);
            osc2.frequency.setValueAtTime(freq * 2, startTime);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(Math.min(6000, freq * 6), startTime);
            filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.8), startTime + dur + 0.25);

            const subGain = audioCtx.createGain();
            subGain.gain.setValueAtTime(0.32, startTime);

            osc1.connect(filter);
            osc2.connect(subGain);
            subGain.connect(filter);
            filter.connect(master);

            master.gain.setValueAtTime(0.0001, startTime);
            master.gain.linearRampToValueAtTime(vol * 0.34, startTime + 0.012);
            master.gain.exponentialRampToValueAtTime(Math.max(0.001, vol * 0.14), startTime + dur);
            master.gain.exponentialRampToValueAtTime(0.0001, startTime + dur + 0.28);

            osc1.start(startTime);
            osc2.start(startTime);
            osc1.stop(startTime + dur + 0.3);
            osc2.stop(startTime + dur + 0.3);
            return;
          }

          if (inst === 'acoustic_guitar' || inst === 'electric_guitar') {
            const osc = audioCtx.createOscillator();
            const filter = audioCtx.createBiquadFilter();
            osc.type = inst === 'electric_guitar' ? 'sawtooth' : 'triangle';
            osc.frequency.setValueAtTime(freq, startTime);

            filter.type = 'lowpass';
            filter.Q.setValueAtTime(inst === 'electric_guitar' ? 4.5 : 1.5, startTime);
            filter.frequency.setValueAtTime(inst === 'electric_guitar' ? freq * 5.5 : freq * 4.2, startTime);
            filter.frequency.exponentialRampToValueAtTime(Math.max(280, freq * 1.3), startTime + dur + 0.18);

            osc.connect(filter);
            filter.connect(master);

            master.gain.setValueAtTime(0.0001, startTime);
            master.gain.linearRampToValueAtTime(vol * 0.28, startTime + 0.01);
            master.gain.exponentialRampToValueAtTime(Math.max(0.001, vol * 0.11), startTime + dur);
            master.gain.exponentialRampToValueAtTime(0.0001, startTime + dur + 0.2);

            osc.start(startTime);
            osc.stop(startTime + dur + 0.22);
            return;
          }

          const formants = {
            vocal_ooh: [320, 800, 2300],
            vocal_aah: [730, 1090, 2440],
            vocal_mmm: [260, 1150, 2200],
            vocal_doo: [340, 860, 2350]
          }[inst] || [650, 1080, 2400];

          const osc = audioCtx.createOscillator();
          const vib = audioCtx.createOscillator();
          const vibGain = audioCtx.createGain();
          osc.type = inst === 'vocal_mmm' ? 'triangle' : 'sawtooth';
          osc.frequency.setValueAtTime(freq, startTime);

          vib.type = 'sine';
          vib.frequency.setValueAtTime(5.2, startTime);
          vibGain.gain.setValueAtTime(0, startTime);
          vibGain.gain.linearRampToValueAtTime(freq * 0.006, startTime + Math.min(0.35, dur * 0.6));
          vib.connect(vibGain);
          vibGain.connect(osc.frequency);

          const mix = audioCtx.createGain();
          mix.gain.setValueAtTime(inst === 'vocal_mmm' ? 0.55 : 0.42, startTime);

          formants.forEach((fFreq, idx) => {
            const bp = audioCtx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(inst === 'vocal_doo' && idx === 0 ? 680 : fFreq, startTime);
            if (inst === 'vocal_doo' && idx === 0) {
              bp.frequency.exponentialRampToValueAtTime(fFreq, startTime + 0.065);
            }
            bp.Q.setValueAtTime(idx === 0 ? 5.5 : 7.5, startTime);
            const fg = audioCtx.createGain();
            fg.gain.setValueAtTime(idx === 0 ? 1.0 : (idx === 1 ? 0.62 : 0.28), startTime);
            osc.connect(bp);
            bp.connect(fg);
            fg.connect(mix);
          });

          mix.connect(master);

          const attack = inst === 'vocal_doo' ? 0.015 : 0.04;
          master.gain.setValueAtTime(0.0001, startTime);
          master.gain.linearRampToValueAtTime(vol * 0.36, startTime + attack);
          master.gain.setValueAtTime(vol * 0.32, startTime + Math.max(attack, dur - 0.03));
          master.gain.exponentialRampToValueAtTime(0.0001, startTime + dur + 0.09);

          osc.start(startTime);
          vib.start(startTime);
          osc.stop(startTime + dur + 0.11);
          vib.stop(startTime + dur + 0.11);
        }

        triggerBeatbox(audioCtx, noiseBuf, midi, startTime, vol) {
          const pc = midi % 12;
          if (pc === 0 || pc === 4) {
            const osc = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(pc === 4 ? 95 : 155, startTime);
            osc.frequency.exponentialRampToValueAtTime(38, startTime + 0.16);
            g.gain.setValueAtTime(vol * 0.65, startTime);
            g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.22);
            osc.connect(g);
            g.connect(audioOutput(audioCtx));
            osc.start(startTime);
            osc.stop(startTime + 0.24);
          } else if (pc === 2 || pc === 1) {
            const src = audioCtx.createBufferSource();
            src.buffer = noiseBuf;
            const hp = audioCtx.createBiquadFilter();
            hp.type = 'bandpass';
            hp.frequency.setValueAtTime(pc === 1 ? 2600 : 1800, startTime);
            const g = audioCtx.createGain();
            g.gain.setValueAtTime(vol * 0.45, startTime);
            g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.14);
            src.connect(hp);
            hp.connect(g);
            g.connect(audioOutput(audioCtx));
            src.start(startTime);
            src.stop(startTime + 0.16);
          } else {
            const src = audioCtx.createBufferSource();
            src.buffer = noiseBuf;
            const hp = audioCtx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(6500, startTime);
            const g = audioCtx.createGain();
            const decay = pc === 10 || pc === 1 ? 0.22 : 0.055;
            g.gain.setValueAtTime(vol * 0.3, startTime);
            g.gain.exponentialRampToValueAtTime(0.001, startTime + decay);
            src.connect(hp);
            hp.connect(g);
            g.connect(audioOutput(audioCtx));
            src.start(startTime);
            src.stop(startTime + decay + 0.02);
          }
        }

        previewNote(voice, midi, durationTicks = 4) {
          const ctx = this.ensureContext();
          if (!ctx) return;
          const secPerTick = (60 / state.bpm) / 8;
          this.triggerNote(ctx, this.noiseBuffer, voice, midi, ctx.currentTime, Math.max(0.14, durationTicks * secPerTick));
        }
      }

      const synth = new OfflineVocalSynth();

      let playbackRaf = null;
let liveBus=null,originTime=0,originTick=0,queuedThrough=0,resumeAfterScrub=false;
const msPerTick=()=>7500/state.bpm;
const endMs=()=>Math.ceil(getTotalTicks()*msPerTick());

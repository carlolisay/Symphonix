const originalApp='<!DOCTYPE html>\n'+document.documentElement.outerHTML;
      const STORAGE_KEY = 'symphonix_studio_v1';
      // Standard 88-key grand piano range: A0 (MIDI 21) to C8 (MIDI 108)
      const MIN_MIDI = 21;
      const MAX_MIDI = 108;
      const TOTAL_KEYS = MAX_MIDI - MIN_MIDI + 1;
      const BEATBOX_NAMES = {
        36: 'Vocal Kick',
        37: 'Rim Click',
        38: 'Lip Snare',
        40: 'Throat Bass',
        42: 'Closed Hat',
        46: 'Open Hat',
        49: 'Vocal Crash'
      };

      const SONG_KEYS = {
        C_maj:  { label: 'C Major',  tonic: 0,  mode: 'maj', fifths: 0,  useFlats: false },
        G_maj:  { label: 'G Major',  tonic: 7,  mode: 'maj', fifths: 1,  useFlats: false },
        D_maj:  { label: 'D Major',  tonic: 2,  mode: 'maj', fifths: 2,  useFlats: false },
        A_maj:  { label: 'A Major',  tonic: 9,  mode: 'maj', fifths: 3,  useFlats: false },
        E_maj:  { label: 'E Major',  tonic: 4,  mode: 'maj', fifths: 4,  useFlats: false },
        B_maj:  { label: 'B Major',  tonic: 11, mode: 'maj', fifths: 5,  useFlats: false },
        Fs_maj: { label: 'F# Major', tonic: 6,  mode: 'maj', fifths: 6,  useFlats: false },
        F_maj:  { label: 'F Major',  tonic: 5,  mode: 'maj', fifths: -1, useFlats: true  },
        Bb_maj: { label: 'Bb Major', tonic: 10, mode: 'maj', fifths: -2, useFlats: true  },
        Eb_maj: { label: 'Eb Major', tonic: 3,  mode: 'maj', fifths: -3, useFlats: true  },
        Ab_maj: { label: 'Ab Major', tonic: 8,  mode: 'maj', fifths: -4, useFlats: true  },
        Db_maj: { label: 'Db Major', tonic: 1,  mode: 'maj', fifths: -5, useFlats: true  },
        A_min:  { label: 'A Minor',  tonic: 9,  mode: 'min', fifths: 0,  useFlats: false },
        E_min:  { label: 'E Minor',  tonic: 4,  mode: 'min', fifths: 1,  useFlats: false },
        B_min:  { label: 'B Minor',  tonic: 11, mode: 'min', fifths: 2,  useFlats: false },
        Fs_min: { label: 'F# Minor', tonic: 6,  mode: 'min', fifths: 3,  useFlats: false },
        Cs_min: { label: 'C# Minor', tonic: 1,  mode: 'min', fifths: 4,  useFlats: false },
        D_min:  { label: 'D Minor',  tonic: 2,  mode: 'min', fifths: -1, useFlats: true  },
        G_min:  { label: 'G Minor',  tonic: 7,  mode: 'min', fifths: -2, useFlats: true  },
        C_min:  { label: 'C Minor',  tonic: 0,  mode: 'min', fifths: -3, useFlats: true  },
        F_min:  { label: 'F Minor',  tonic: 5,  mode: 'min', fifths: -4, useFlats: true  },
        Bb_min: { label: 'Bb Minor', tonic: 10, mode: 'min', fifths: -5, useFlats: true  }
      };

      const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11];
      const MINOR_INTERVALS = [0, 2, 3, 5, 7, 8, 10];
      const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      const FLAT_NAMES  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

      // Regions support arbitrary tick start/end boundaries (startTick, endTick, key)
      // so users can slice anywhere within a bar or region.
      const state = {
        title: 'Untitled Arrangement',
        arrangementType: '',
        bpm: 104,
        timeSig: '4/4',
        bars: 4,
        songKey: 'C_maj',
        regions: [{ id: 'reg_1', startTick: 0, endTick: 128, key: 'C_maj' }],
        ensembleType: 'SATB',
        activeVoiceId: 'soprano',
        voices: [],
        notes: [],
        selectedIds: new Set(),
        clipboard: [],
        undoStack: [],
        redoStack: [],
        tool: 'draw',
        snap: 4,
        defaultDuration: 4,
        ghostEnabled: true,
        loopEnabled: false, loopA:0, loopB:null,
        isPlaying: false,
        playheadTick: 0,
        viewMode: 'roll',
        splitTopRatio: 0.56,
        sidePanelWidth: 205,
        tickWidth: 16,
        rowHeight: 20,
        sheetZoom: 1,
sheetKind:'full',sheetVoiceFilter:'ALL'
      };

      let idCounter = 1;
      function genId() {
        return 'n_' + Date.now().toString(36) + '_' + (idCounter++);
      }

      const memoryStorage = new Map();
      function safeGetStorage(key) {
        if(memoryStorage.has(key))return memoryStorage.get(key);
        try {
          if (window.localStorage) return window.localStorage.getItem(key);
        } catch (e) {}
        return memoryStorage.get(key) || null;
      }

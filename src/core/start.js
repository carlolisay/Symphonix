async function initStudio() {
        await openVault();applyPrefs();
        state.voices = createEnsembleVoices('SATB');
        state.activeVoiceId = state.voices[0].id;
applySidePanelWidth(innerWidth<700?74:205);
        syncControlsFromState();
        bindUiEvents();
        setupCanvasEvents();
setupRibbon();initMarkers();byId("closeReference").onclick=()=>byId("pdfReference").hidden=true;byId("startPDF").onclick=choosePDF;refreshAllViews();

        const scrollArea = document.getElementById('rollScrollArea');
        if (scrollArea) {
          const c4Row = MAX_MIDI - 60;
          scrollArea.scrollTop = Math.max(0, c4Row * state.rowHeight - 140);
        }

runStartupSequence();startUpdates();window.dispatchEvent(new Event("studio-ready"));
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initStudio);
      } else {
        initStudio();
      }

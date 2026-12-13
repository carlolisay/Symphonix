      function setViewMode(mode) {
        state.viewMode = mode;
        document.querySelectorAll('.view-tab').forEach(btn => {
          btn.classList.toggle('active', btn.getAttribute('data-view') === mode);
        });
        const paneRoll = document.getElementById('paneRoll');
        const paneSheet = document.getElementById('paneSheet');
        const hResizer = document.getElementById('horizResizer');
        if (!paneRoll || !paneSheet || !hResizer) return;

        if (mode === 'roll') {
          paneRoll.classList.add('visible');
          paneRoll.style.flex = '1';
          paneSheet.classList.remove('visible');
          hResizer.classList.remove('visible');
        } else if (mode === 'sheet') {
          paneRoll.classList.remove('visible');
          paneSheet.classList.add('visible');
          paneSheet.style.flex = '1';
          hResizer.classList.remove('visible');
        } else {
          paneRoll.classList.add('visible');
          paneSheet.classList.add('visible');
          hResizer.classList.add('visible');
          paneRoll.style.flex = String(state.splitTopRatio);
          paneSheet.style.flex = String(1 - state.splitTopRatio);
        }
        resizeRollCanvases();
        renderLiveSheetMusic();
      }

      function setTool(tool) {
        state.tool = tool;
        document.querySelectorAll('.tool-btn').forEach(btn => {
          btn.classList.toggle('active', btn.getAttribute('data-tool') === tool);
        });
      }

      function syncControlsFromState() {
        normalizeRegions();
        const titleInp = document.getElementById('songTitleInput');
        if (titleInp) titleInp.value = state.title;
        const bpmInp = document.getElementById('bpmInput');
        if (bpmInp) bpmInp.value = state.bpm;
        const tsSel = document.getElementById('timeSigSelect');
        if (tsSel) tsSel.value = state.timeSig;
        const barBadge = document.getElementById('barCountBadge');
        if (barBadge) barBadge.textContent = String(state.bars);
        syncActiveRegionKeyUI();
        const arrSel = document.getElementById('arrangementTypeSelect');
        if (arrSel) arrSel.value = state.arrangementType || '';
        const statusRight = document.getElementById('statusRight');
        if (statusRight) {
const regPart='';
          statusRight.textContent = '32nd Grid • ' + state.bars + ' Bars (' + state.timeSig + ')' + regPart;
        }
        updateTransportUI();
      }

      function refreshAllViews() {
        renderSideChannels();
        resizeRollCanvases();
        renderLiveSheetMusic();
        updateSelectionBadge();
      }

      function openModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.add('open');
      }

      function closeModal(id) {
        const el = document.getElementById(id);
        if (el) el.classList.remove('open');
      }

      function escapeHtml(str) {
        return String(str || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

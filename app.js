/* ═══════════════════════════════════════════════
   UNTANGLE — App Logic
   Socratic overthinking detox engine
   ═══════════════════════════════════════════════ */

;(function () {
  'use strict';

  /* ── State ───────────────────────────────────── */
  const state = {
    currentScreen: 'landing',  // landing | step | verdict | end
    currentStep: 0,            // 0-4 (steps 1-5)
    currentSubStep: 0,
    tone: 'gentle',            // gentle | direct
    responses: {
      dump: '',
      worstCase: '',
      likelihood: 5,
      survival: '',
      evidence: '',
      evidenceIsFactual: false,
      controlIn: [],
      controlOut: [],
      oneAction: '',
    },
    typewriterTimeout: null,
  };

  /* ── Question bank (gentle / direct) ─────────── */
  const questions = {
    step1: {
      gentle: ["What's on your mind? No need to organize it — just let it flow."],
      direct: ["What's the situation? Say it out loud — messy, raw, whatever."],
    },
    step2: {
      gentle: [
        "If things went really badly here... what would that look like?",
        "On a scale of 1–10, how likely is that, really?",
        "If the worst did happen — do you think you'd find a way through it? Have you weathered hard things before?",
      ],
      direct: [
        "What's the absolute worst thing that could happen?",
        "On a scale of 1–10, how likely is that, really?",
        "If it DID happen — would you survive it? Have you survived something this hard before?",
      ],
    },
    step3: {
      gentle: [
        "Setting aside how it feels for a moment — what concrete evidence points to this actually happening?",
      ],
      direct: [
        "What actual evidence do you have that this bad thing is happening — not feelings, but facts?",
      ],
      nudge: {
        gentle: "I hear you, but that sounds more like a feeling. Can you point to something specific — a fact, a number, something someone actually said?",
        direct: "That's a feeling. What's a fact?",
      },
    },
    step4: {
      gentle: [
        "Let's sort through this. What parts are weighing on you? Add each one below and place it where it belongs.",
      ],
      direct: [
        "Split your worries into two buckets — things you can control and things you can't.",
      ],
      closing: {
        gentle: "For everything outside your control — what would it look like to set that down, just for today?",
        direct: "For everything outside your control — what would it look like to set that down, just for today?",
      },
    },
    step5: {
      gentle: [
        "If the noise in your head went quiet for a moment — what's one small thing you'd do in the next 24 hours?",
      ],
      direct: [
        "If you were NOT overthinking this — what's the one small action you'd take in the next 24 hours?",
      ],
    },
  };

  const stepMeta = [
    { key: 'step1', label: 'Step 1', name: 'The Dump', subSteps: 1 },
    { key: 'step2', label: 'Step 2', name: 'The Worst Case', subSteps: 3 },
    { key: 'step3', label: 'Step 3', name: 'The Evidence Check', subSteps: 1 },
    { key: 'step4', label: 'Step 4', name: 'The Control Split', subSteps: 1 },
    { key: 'step5', label: 'Step 5', name: 'The One Next Thing', subSteps: 1 },
  ];

  /* ── DOM Ready ───────────────────────────────── */
  document.addEventListener('DOMContentLoaded', init);

  function init() {
    // Tone toggle
    document.querySelectorAll('.tone-btn').forEach((btn) => {
      btn.addEventListener('click', () => setTone(btn.dataset.tone));
    });

    // Begin button
    document.getElementById('begin-btn').addEventListener('click', beginFlow);

    // Set initial screen
    showScreen('landing');
  }

  /* ── Tone ──────────────────────────────────────── */
  function setTone(tone) {
    state.tone = tone;
    document.querySelectorAll('.tone-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tone === tone);
    });
    document.body.classList.toggle('tone-direct', tone === 'direct');
  }

  /* ── Screen Management ─────────────────────────── */
  function showScreen(name) {
    document.querySelectorAll('.screen').forEach((s) => {
      if (s.classList.contains('active')) {
        s.classList.add('exit-up');
        s.classList.remove('active');
        setTimeout(() => s.classList.remove('exit-up'), 700);
      }
    });
    const target = document.getElementById(`screen-${name}`);
    if (target) {
      setTimeout(() => target.classList.add('active'), 80);
    }

    // Progress bar
    const progressEl = document.querySelector('.progress-container');
    if (name === 'step') {
      progressEl.classList.add('visible');
    } else if (name !== 'step') {
      progressEl.classList.remove('visible');
    }
  }

  /* ── Begin Flow ────────────────────────────────── */
  function beginFlow() {
    state.currentStep = 0;
    state.currentSubStep = 0;
    showScreen('step');
    renderStep();
  }

  /* ── Progress Update ───────────────────────────── */
  function updateProgress() {
    // Calculate total sub-steps done
    let totalSubs = 0;
    let doneSubs = 0;
    for (let i = 0; i < stepMeta.length; i++) {
      totalSubs += stepMeta[i].subSteps;
      if (i < state.currentStep) {
        doneSubs += stepMeta[i].subSteps;
      } else if (i === state.currentStep) {
        doneSubs += state.currentSubStep;
      }
    }
    const pct = (doneSubs / totalSubs) * 100;
    document.querySelector('.progress-fill').style.width = pct + '%';
    document.querySelector('.progress-fraction').textContent =
      `${state.currentStep + 1} / ${stepMeta.length}`;

    // Label
    const label = document.querySelector('.progress-label');
    if (pct < 20) label.textContent = 'Untangling…';
    else if (pct < 60) label.textContent = 'Untangling…';
    else if (pct < 85) label.textContent = 'Getting clearer…';
    else label.textContent = 'Almost there…';
  }

  /* ══════════════════════════════════════════════════
     STEP RENDERING
     ══════════════════════════════════════════════════ */
  function renderStep() {
    updateProgress();
    const container = document.getElementById('step-content');
    const meta = stepMeta[state.currentStep];

    // Header
    document.getElementById('step-label').textContent = meta.label;
    document.getElementById('step-name').textContent = meta.name;

    // Clear content
    container.innerHTML = '';

    switch (state.currentStep) {
      case 0: renderStep1(container); break;
      case 1: renderStep2(container); break;
      case 2: renderStep3(container); break;
      case 3: renderStep4(container); break;
      case 4: renderStep5(container); break;
    }
  }

  /* ── Step 1: The Dump ──────────────────────────── */
  function renderStep1(container) {
    const q = questions.step1[state.tone][0];
    container.innerHTML = `
      <div class="question" id="question-text"></div>
      <div class="input-area">
        <textarea class="text-input" id="dump-input"
          placeholder="No filter. Just say what's circling in your head…"
          rows="5"></textarea>
      </div>
      <div class="reflection-card" id="reflection-1">
        <div class="reflection-label">What I'm hearing</div>
        <div class="reflection-text" id="reflection-1-text"></div>
      </div>
      <div class="step-actions">
        <button class="next-btn" id="step-next" disabled>
          Continue <span class="arrow">→</span>
        </button>
      </div>
    `;
    typewrite('question-text', q, () => {
      document.getElementById('dump-input').focus();
    });

    const input = document.getElementById('dump-input');
    const nextBtn = document.getElementById('step-next');

    input.addEventListener('input', () => {
      nextBtn.disabled = input.value.trim().length < 5;
    });

    nextBtn.addEventListener('click', () => {
      state.responses.dump = input.value.trim();
      // Show reflection
      const reflText = buildReflection(state.responses.dump);
      document.getElementById('reflection-1-text').textContent = reflText;
      const refl = document.getElementById('reflection-1');
      refl.classList.add('visible');
      // Change button to "Next step"
      nextBtn.textContent = '';
      nextBtn.innerHTML = 'Next step <span class="arrow">→</span>';
      nextBtn.onclick = () => goNextStep();
    });
  }

  /* ── Step 2: The Worst Case ────────────────────── */
  function renderStep2(container) {
    const sub = state.currentSubStep;
    const q = questions.step2[state.tone][sub];

    if (sub === 0) {
      container.innerHTML = `
        <div class="question" id="question-text"></div>
        <div class="input-area">
          <textarea class="text-input" id="worst-input"
            placeholder="The worst that could happen is…"
            rows="4"></textarea>
        </div>
        <div class="step-actions">
          <button class="next-btn" id="step-next" disabled>
            Continue <span class="arrow">→</span>
          </button>
        </div>
      `;
      typewrite('question-text', q, () => {
        document.getElementById('worst-input').focus();
      });
      const input = document.getElementById('worst-input');
      const nextBtn = document.getElementById('step-next');
      input.addEventListener('input', () => {
        nextBtn.disabled = input.value.trim().length < 5;
      });
      nextBtn.addEventListener('click', () => {
        state.responses.worstCase = input.value.trim();
        state.currentSubStep = 1;
        renderStep();
      });
    } else if (sub === 1) {
      container.innerHTML = `
        <div class="question" id="question-text"></div>
        <div class="input-area">
          <div class="slider-container">
            <div class="slider-labels">
              <span class="slider-label-text">Not likely at all</span>
              <span class="slider-label-text">Almost certain</span>
            </div>
            <input type="range" class="likelihood-slider" id="likelihood-slider"
              min="1" max="10" value="${state.responses.likelihood}" step="1">
            <div class="slider-value" id="slider-value">${state.responses.likelihood}</div>
          </div>
        </div>
        <div class="step-actions">
          <button class="next-btn" id="step-next">
            Continue <span class="arrow">→</span>
          </button>
        </div>
      `;
      typewrite('question-text', q);
      const slider = document.getElementById('likelihood-slider');
      const valueEl = document.getElementById('slider-value');
      slider.addEventListener('input', () => {
        const v = parseInt(slider.value);
        valueEl.textContent = v;
        state.responses.likelihood = v;
        valueEl.className = 'slider-value ' + (v <= 3 ? 'low' : v <= 6 ? 'mid' : 'high');
      });
      // Trigger initial class
      const v = parseInt(slider.value);
      valueEl.className = 'slider-value ' + (v <= 3 ? 'low' : v <= 6 ? 'mid' : 'high');
      document.getElementById('step-next').addEventListener('click', () => {
        state.currentSubStep = 2;
        renderStep();
      });
    } else if (sub === 2) {
      container.innerHTML = `
        <div class="question" id="question-text"></div>
        <div class="input-area">
          <textarea class="text-input" id="survival-input"
            placeholder="Have you survived something like this before?"
            rows="4"></textarea>
        </div>
        <div class="step-actions">
          <button class="next-btn" id="step-next" disabled>
            Continue <span class="arrow">→</span>
          </button>
        </div>
      `;
      typewrite('question-text', q, () => {
        document.getElementById('survival-input').focus();
      });
      const input = document.getElementById('survival-input');
      const nextBtn = document.getElementById('step-next');
      input.addEventListener('input', () => {
        nextBtn.disabled = input.value.trim().length < 3;
      });
      nextBtn.addEventListener('click', () => {
        state.responses.survival = input.value.trim();
        goNextStep();
      });
    }
  }

  /* ── Step 3: The Evidence Check ────────────────── */
  function renderStep3(container) {
    const q = questions.step3[state.tone][0];
    const hasNudge = state.currentSubStep === 1;
    container.innerHTML = `
      <div class="question" id="question-text"></div>
      ${hasNudge ? `
        <div class="nudge visible">
          <span class="nudge-icon">◐</span>
          <span class="nudge-text">${questions.step3.nudge[state.tone]}</span>
        </div>
      ` : ''}
      <div class="input-area">
        <textarea class="text-input" id="evidence-input"
          placeholder="${hasNudge ? 'A specific fact, number, or something someone actually said…' : 'What concrete evidence do you have?'}"
          rows="4">${state.responses.evidence}</textarea>
      </div>
      <div class="step-actions">
        <button class="next-btn" id="step-next" disabled>
          Continue <span class="arrow">→</span>
        </button>
      </div>
    `;
    if (!hasNudge) {
      typewrite('question-text', q, () => {
        document.getElementById('evidence-input').focus();
      });
    } else {
      document.getElementById('question-text').textContent = q;
      document.getElementById('evidence-input').focus();
    }

    const input = document.getElementById('evidence-input');
    const nextBtn = document.getElementById('step-next');
    input.addEventListener('input', () => {
      nextBtn.disabled = input.value.trim().length < 5;
    });
    // Re-enable if pre-filled
    if (input.value.trim().length >= 5) nextBtn.disabled = false;

    nextBtn.addEventListener('click', () => {
      const text = input.value.trim();
      state.responses.evidence = text;

      // Check if it's mostly feelings
      if (!hasNudge && looksLikeFeelings(text)) {
        state.currentSubStep = 1;
        state.responses.evidenceIsFactual = false;
        renderStep();
        return;
      }

      state.responses.evidenceIsFactual = !looksLikeFeelings(text);
      goNextStep();
    });
  }

  /* ── Step 4: The Control Split ─────────────────── */
  function renderStep4(container) {
    const q = questions.step4[state.tone][0];
    container.innerHTML = `
      <div class="question" id="question-text"></div>
      <div class="buckets-input-row">
        <input type="text" class="bucket-text-input" id="bucket-input"
          placeholder="Type a worry or concern…" maxlength="120">
        <div class="bucket-assign-btns">
          <button class="bucket-assign-btn mine" id="add-mine" title="In my control">✓ Mine</button>
          <button class="bucket-assign-btn not-mine" id="add-not-mine" title="Not in my control">✗ Not mine</button>
        </div>
      </div>
      <div class="buckets-columns">
        <div class="bucket in-control" id="bucket-in">
          <div class="bucket-title">
            <span>◉</span> Within my control
          </div>
          <div class="bucket-items" id="bucket-in-items"></div>
        </div>
        <div class="bucket out-control" id="bucket-out">
          <div class="bucket-title">
            <span>○</span> Outside my control
          </div>
          <div class="bucket-items" id="bucket-out-items"></div>
        </div>
      </div>
      <div class="reflection-card" id="bucket-closing" style="display:none">
        <div class="reflection-label">A thought</div>
        <div class="reflection-text" id="bucket-closing-text"></div>
      </div>
      <div class="step-actions">
        <button class="next-btn" id="step-next" disabled>
          Continue <span class="arrow">→</span>
        </button>
      </div>
    `;
    typewrite('question-text', q, () => {
      document.getElementById('bucket-input').focus();
    });

    const input = document.getElementById('bucket-input');
    const addMine = document.getElementById('add-mine');
    const addNotMine = document.getElementById('add-not-mine');
    const nextBtn = document.getElementById('step-next');

    function addItem(bucket) {
      const text = input.value.trim();
      if (!text) return;
      if (bucket === 'in') {
        state.responses.controlIn.push(text);
      } else {
        state.responses.controlOut.push(text);
      }
      input.value = '';
      input.focus();
      renderBuckets();
      checkBucketProgress();
    }

    addMine.addEventListener('click', () => addItem('in'));
    addNotMine.addEventListener('click', () => addItem('out'));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        // Default to "not mine" on Enter for convenience — users tend to list worries
        if (input.value.trim()) addItem('out');
      }
    });

    nextBtn.addEventListener('click', () => goNextStep());

    // Initial render
    renderBuckets();

    function renderBuckets() {
      const inEl = document.getElementById('bucket-in-items');
      const outEl = document.getElementById('bucket-out-items');

      inEl.innerHTML = state.responses.controlIn.length === 0
        ? '<div class="bucket-empty">Nothing yet</div>'
        : state.responses.controlIn.map((item, i) => `
            <div class="bucket-item">
              <span>${escapeHtml(item)}</span>
              <button class="bucket-item-remove" data-bucket="in" data-idx="${i}">✕</button>
            </div>
          `).join('');

      outEl.innerHTML = state.responses.controlOut.length === 0
        ? '<div class="bucket-empty">Nothing yet</div>'
        : state.responses.controlOut.map((item, i) => `
            <div class="bucket-item">
              <span>${escapeHtml(item)}</span>
              <button class="bucket-item-remove" data-bucket="out" data-idx="${i}">✕</button>
            </div>
          `).join('');

      // Remove buttons
      container.querySelectorAll('.bucket-item-remove').forEach((btn) => {
        btn.addEventListener('click', () => {
          const b = btn.dataset.bucket;
          const idx = parseInt(btn.dataset.idx);
          if (b === 'in') state.responses.controlIn.splice(idx, 1);
          else state.responses.controlOut.splice(idx, 1);
          renderBuckets();
          checkBucketProgress();
        });
      });
    }

    function checkBucketProgress() {
      const total = state.responses.controlIn.length + state.responses.controlOut.length;
      nextBtn.disabled = total < 1;

      // Show closing message if there are "outside" items
      const closingEl = document.getElementById('bucket-closing');
      if (state.responses.controlOut.length > 0) {
        closingEl.style.display = '';
        document.getElementById('bucket-closing-text').textContent =
          questions.step4.closing[state.tone];
        setTimeout(() => closingEl.classList.add('visible'), 50);
      } else {
        closingEl.classList.remove('visible');
        closingEl.style.display = 'none';
      }
    }
  }

  /* ── Step 5: The One Next Thing ─────────────────── */
  function renderStep5(container) {
    const q = questions.step5[state.tone][0];
    container.innerHTML = `
      <div class="question" id="question-text"></div>
      <div class="input-area">
        <textarea class="text-input single-line" id="action-input"
          placeholder="One small action…"
          rows="1"></textarea>
      </div>
      <div class="reflection-card commitment" id="commitment-card">
        <div class="reflection-label">Your commitment</div>
        <div class="reflection-text" id="commitment-text"></div>
      </div>
      <div class="step-actions">
        <button class="next-btn primary" id="step-next" disabled>
          See my verdict <span class="arrow">→</span>
        </button>
      </div>
    `;
    typewrite('question-text', q, () => {
      document.getElementById('action-input').focus();
    });

    const input = document.getElementById('action-input');
    const nextBtn = document.getElementById('step-next');
    const commitCard = document.getElementById('commitment-card');
    let committed = false;

    input.addEventListener('input', () => {
      nextBtn.disabled = input.value.trim().length < 3;
      if (committed) {
        committed = false;
        commitCard.classList.remove('visible');
        nextBtn.innerHTML = 'Lock it in <span class="arrow">→</span>';
      }
    });

    nextBtn.addEventListener('click', () => {
      if (!committed) {
        state.responses.oneAction = input.value.trim();
        const commitment = formatCommitment(state.responses.oneAction);
        document.getElementById('commitment-text').textContent = commitment;
        commitCard.classList.add('visible');
        committed = true;
        nextBtn.innerHTML = 'See my verdict <span class="arrow">→</span>';
        nextBtn.classList.add('primary');
      } else {
        showVerdict();
      }
    });
  }

  /* ── Navigation ────────────────────────────────── */
  function goNextStep() {
    if (state.currentStep < stepMeta.length - 1) {
      state.currentStep++;
      state.currentSubStep = 0;
      renderStep();
    } else {
      showVerdict();
    }
  }

  /* ══════════════════════════════════════════════════
     VERDICT ENGINE
     ══════════════════════════════════════════════════ */
  function showVerdict() {
    // Score
    let overthinkingScore = 0;
    let realScore = 0;

    // Likelihood
    const lk = state.responses.likelihood;
    if (lk <= 2) overthinkingScore += 3;
    else if (lk <= 4) overthinkingScore += 2;
    else if (lk <= 5) overthinkingScore += 1;
    else if (lk >= 8) realScore += 3;
    else if (lk >= 6) realScore += 1;

    // Evidence
    if (!state.responses.evidenceIsFactual) {
      overthinkingScore += 2;
    } else {
      realScore += 2;
    }

    // Control split
    const inCount = state.responses.controlIn.length;
    const outCount = state.responses.controlOut.length;
    const total = inCount + outCount;
    if (total > 0) {
      const outRatio = outCount / total;
      if (outRatio > 0.65) overthinkingScore += 1;
      else if (outRatio < 0.35) realScore += 1;
    }

    // Determine verdict
    let verdictType, verdictIcon, verdictHeadline, verdictBody;
    const diff = overthinkingScore - realScore;

    if (diff >= 2) {
      verdictType = 'overthinking';
      verdictIcon = '🌀';
      verdictHeadline = 'You are overthinking this.';
      verdictBody = state.tone === 'gentle'
        ? 'The evidence doesn\'t match the size of the fear. Your mind built a bigger monster than what\'s actually there. That\'s okay — minds do that. But you can set it down now.'
        : 'The fear is bigger than the facts. Your worst-case scenario is unlikely, your evidence is mostly feelings, and most of this is outside your control anyway. You\'ve thought enough.';
    } else if (diff <= -2) {
      verdictType = 'real';
      verdictIcon = '🎯';
      verdictHeadline = 'This deserves real attention.';
      verdictBody = state.tone === 'gentle'
        ? 'This isn\'t just in your head. The evidence points to something real that needs action. The good news — you already know what your next step is.'
        : 'This is a real problem with real evidence. Don\'t overthink it, but don\'t ignore it either. Act on what you can control.';
    } else {
      verdictType = 'mixed';
      verdictIcon = '⚖️';
      verdictHeadline = 'Part of this is real, part is anxiety amplifying it.';
      verdictBody = state.tone === 'gentle'
        ? 'There\'s something real here, but your mind is adding extra weight to it. Focus on the concrete parts — the parts you can touch and act on — and let the rest quiet down.'
        : 'Some of this is real, some is noise. Separate the facts from the feelings, act on what\'s in your control, and drop the rest.';
    }

    // Build verdict screen
    const screen = document.getElementById('screen-verdict');
    screen.querySelector('.verdict-icon').textContent = verdictIcon;
    screen.querySelector('.verdict-type').textContent = verdictHeadline;
    screen.querySelector('.verdict-detail').textContent = verdictBody;

    // Commitment
    if (state.responses.oneAction) {
      const commitEl = screen.querySelector('.verdict-commitment');
      commitEl.style.display = '';
      screen.querySelector('.verdict-commitment-text').textContent =
        formatCommitment(state.responses.oneAction);
    }

    // Show
    showScreen('verdict');
    document.querySelector('.progress-container').classList.remove('visible');

    // Wire actions
    document.getElementById('share-copy').onclick = copyVerdict;
    document.getElementById('share-download').onclick = downloadVerdict;
    document.getElementById('verdict-continue').onclick = () => showScreen('end');
  }

  /* ── Share: Copy ───────────────────────────────── */
  function copyVerdict() {
    const headline = document.querySelector('.verdict-type').textContent;
    const body = document.querySelector('.verdict-detail').textContent;
    const commit = state.responses.oneAction
      ? `\nMy next step: ${formatCommitment(state.responses.oneAction)}`
      : '';
    const text = `${headline}\n\n${body}${commit}\n\n— Untangle`;

    navigator.clipboard.writeText(text).then(() => {
      showToast('Copied to clipboard');
    }).catch(() => {
      showToast('Couldn\'t copy — try selecting the text manually');
    });
  }

  /* ── Share: Download as PNG ────────────────────── */
  function downloadVerdict() {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const w = 800;
    const h = 520;
    const dpr = 2;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    // Background
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#0f0f1a');
    bgGrad.addColorStop(0.5, '#1a1428');
    bgGrad.addColorStop(1, '#10101e');
    ctx.fillStyle = bgGrad;
    roundRect(ctx, 0, 0, w, h, 24);
    ctx.fill();

    // Border
    ctx.strokeStyle = 'rgba(232, 168, 124, 0.2)';
    ctx.lineWidth = 1;
    roundRect(ctx, 0.5, 0.5, w - 1, h - 1, 24);
    ctx.stroke();

    // Icon
    const icon = document.querySelector('.verdict-icon').textContent;
    ctx.font = '42px serif';
    ctx.textAlign = 'center';
    ctx.fillText(icon, w / 2, 80);

    // Headline
    ctx.fillStyle = '#e8e5e1';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    wrapText(ctx, document.querySelector('.verdict-type').textContent, w / 2, 130, w - 120, 34);

    // Body
    ctx.fillStyle = '#9a97a8';
    ctx.font = '15px Inter, sans-serif';
    const bodyY = wrapText(ctx, document.querySelector('.verdict-detail').textContent, w / 2, 190, w - 120, 22);

    // Commitment
    if (state.responses.oneAction) {
      const cy = bodyY + 30;
      ctx.fillStyle = 'rgba(232, 168, 124, 0.08)';
      roundRect(ctx, 60, cy - 20, w - 120, 60, 12);
      ctx.fill();
      ctx.fillStyle = '#e8a87c';
      ctx.font = 'italic 15px Georgia, serif';
      ctx.fillText(formatCommitment(state.responses.oneAction), w / 2, cy + 14);
    }

    // Watermark
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.font = '12px Inter, sans-serif';
    ctx.fillText('— Untangle', w / 2, h - 30);

    // Download
    const link = document.createElement('a');
    link.download = 'untangle-verdict.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  /* ── Canvas helpers ────────────────────────────── */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let currentY = y;
    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + ' ';
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && i > 0) {
        ctx.fillText(line.trim(), x, currentY);
        line = words[i] + ' ';
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), x, currentY);
    return currentY;
  }

  /* ── Toast ─────────────────────────────────────── */
  function showToast(msg) {
    const el = document.getElementById('copy-toast');
    el.textContent = msg;
    el.classList.add('visible');
    setTimeout(() => el.classList.remove('visible'), 2200);
  }

  /* ── End / Restart ─────────────────────────────── */
  document.addEventListener('click', (e) => {
    if (e.target.id === 'restart-btn') {
      // Reset state
      state.currentStep = 0;
      state.currentSubStep = 0;
      state.responses = {
        dump: '', worstCase: '', likelihood: 5, survival: '',
        evidence: '', evidenceIsFactual: false,
        controlIn: [], controlOut: [], oneAction: '',
      };
      showScreen('landing');
    }
  });

  /* ══════════════════════════════════════════════════
     UTILITIES
     ══════════════════════════════════════════════════ */

  /* ── Typewriter ────────────────────────────────── */
  function typewrite(elementId, text, onComplete) {
    clearTimeout(state.typewriterTimeout);
    const el = document.getElementById(elementId);
    if (!el) return;
    el.innerHTML = '<span class="cursor"></span>';
    let i = 0;
    const speed = parseInt(getComputedStyle(document.documentElement)
      .getPropertyValue('--typewriter-speed')) || 35;

    function tick() {
      if (i < text.length) {
        el.innerHTML = text.substring(0, i + 1) + '<span class="cursor"></span>';
        i++;
        state.typewriterTimeout = setTimeout(tick, speed);
      } else {
        el.innerHTML = text;
        if (onComplete) onComplete();
      }
    }
    tick();
  }

  /* ── Feeling detector ──────────────────────────── */
  function looksLikeFeelings(text) {
    const lower = text.toLowerCase();
    const feelingPatterns = [
      /\bi\s+feel\b/, /\bi\s+think\b/, /\bi\s+sense\b/, /\bi\s+believe\b/,
      /\bprobably\b/, /\bmaybe\b/, /\bmight\b/, /\bcould\b/,
      /\bworried\b/, /\bscared\b/, /\banxious\b/, /\bafraid\b/,
      /\bit\s+seems?\b/, /\bwhat\s+if\b/, /\bjust\s+know\b/,
      /\bgut\s+feeling\b/, /\bsomething\s+tells\s+me\b/,
    ];
    const factPatterns = [
      /\d{1,2}[\/\-]\d{1,2}/, // dates
      /\d{3,}/, // numbers
      /\b(said|told|emailed|texted|wrote|stated)\b/,
      /\b(contract|document|report|data|result|evidence|proof|record)\b/,
      /\b(yesterday|today|last\s+week|last\s+month|on\s+monday|on\s+tuesday)\b/i,
    ];

    let feelingHits = 0;
    let factHits = 0;
    feelingPatterns.forEach((p) => { if (p.test(lower)) feelingHits++; });
    factPatterns.forEach((p) => { if (p.test(lower)) factHits++; });

    // If clearly more feelings than facts, flag it
    return feelingHits > 0 && factHits === 0;
  }

  /* ── Build reflection sentence ─────────────────── */
  function buildReflection(text) {
    // Simple: extract first meaningful clause, reframe
    const cleaned = text.replace(/[\n\r]+/g, ' ').trim();
    const sentences = cleaned.split(/[.!?]+/).filter(s => s.trim().length > 5);
    if (sentences.length === 0) return "Something is on your mind, and you're trying to work through it.";

    const firstBit = sentences[0].trim().toLowerCase();
    // Remove "I" starting
    let core = firstBit
      .replace(/^(i'm|i am|i)\s+/i, '')
      .replace(/^(just|really|honestly|basically)\s+/i, '');

    if (core.length < 10) {
      return "Something is weighing on you, and that's worth looking at.";
    }

    // Add a framing
    const framings = [
      `So the core of it is: you're ${core.endsWith('ing') ? '' : 'dealing with '}${core}.`,
      `You're carrying this: ${core}.`,
      `What I'm hearing is — ${core}. Let's look at it clearly.`,
    ];
    return framings[Math.floor(Math.random() * framings.length)];
  }

  /* ── Format commitment ─────────────────────────── */
  function formatCommitment(text) {
    let cleaned = text.trim();
    // Remove leading "I will" / "I'll" if already there
    cleaned = cleaned.replace(/^(i\s+will|i'll|i\s+am\s+going\s+to)\s+/i, '');
    // Lowercase first char
    cleaned = cleaned.charAt(0).toLowerCase() + cleaned.slice(1);
    // Remove trailing period
    cleaned = cleaned.replace(/\.$/, '');
    return `I will ${cleaned}.`;
  }

  /* ── Escape HTML ───────────────────────────────── */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

})();

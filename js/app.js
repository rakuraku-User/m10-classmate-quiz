(function () {
  "use strict";

  const ALL_QUESTIONS = Array.isArray(window.M10_QUIZ_DATA) ? window.M10_QUIZ_DATA : [];
  const SOUND_KEY = "m10_quiz_sound_v1";
  const BEST_KEY = "m10_quiz_best_v1";
  const DIFF_KEY = "m10_quiz_diff_v5";
  const MET_KEY = "m10_quiz_met_v6";
  const PREFER_UNMET_KEY = "m10_quiz_prefer_unmet_v6";
  const LETTERS = ["A", "B", "C", "D", "E"];
  const MISS_PAUSE_MS = 800;
  const TOAST_SHOW_MS = 850;

  const DIFFICULTIES = {
    easy: {
      key: "easy",
      label: "やさしめ",
      choiceCount: 4,
      fullLabel: "やさしめ（4択）",
      h2Caption: "ヒント2画像（白黒・ぼかし加工）",
      h3Caption: "ヒント3画像（ぼかし加工）"
    },
    normal: {
      key: "normal",
      label: "ふつう",
      choiceCount: 5,
      fullLabel: "ふつう（5択）",
      h2Caption: "ヒント2画像（白黒・強ぼかし加工）",
      h3Caption: "ヒント3画像（低彩度・ぼかし加工）"
    },
    hard: {
      key: "hard",
      label: "激ムズ",
      choiceCount: 5,
      fullLabel: "激ムズ（5択）",
      h2Caption: "ヒント2画像（白黒・超強ぼかし加工）",
      h3Caption: "ヒント3画像（低彩度・強ぼかし加工）"
    }
  };

  // Reaction copy banks (regular questions)
  const REACTIONS = {
    h1: [
      { title: "すごいっ!! ヒント1で一発大正解!! 🎉", sub: "100点満点！驚異の10期生マスターぶりです！" },
      { title: "鳥肌レベルの大正解!! ✨", sub: "ヒント1だけで見抜くとは…さすがの記憶力（100点）！" },
      { title: "おおっ!! 電光石火の一発的中!! 🎊", sub: "迷いなしの100点！同期愛がまぶしすぎます！" }
    ],
    h2: [
      { title: "お見事！ヒント2でバッチリ正解！ 👏", sub: "ナイスひらめきで80点獲得！特徴をしっかり覚えていらっしゃいますね！" },
      { title: "さすがです！見事的中！ 🌟", sub: "ヒント2でピタリと正解（80点）！嬉しい拍手をおくります！" },
      { title: "ナイス推理！バッチリ大正解！ 👏", sub: "80点ゲット！懐かしい記憶がしっかりつながりましたね！" }
    ],
    h3: [
      { title: "ナイス正解！最後まで粘って見事的中！ 🌸", sub: "60点獲得！笑顔が浮かんでホッとしましたね！" },
      { title: "大正解！思い出がよみがえりますね！ 😊", sub: "ヒント3で見事ゴール（60点）！温かい拍手です！" },
      { title: "よかった〜！しっかり正解です！ ✨", sub: "60点ゲット！ミニ紹介もぜひお楽しみください！" }
    ],
    ng: [
      { title: "おしいっ！でも懐かしい発見が1つ増えましたね 💐", sub: "ドンマイ！ミニ紹介を読むと「ああ、そうだった！」と思い出しますよ。" },
      { title: "なるほど〜、この方でしたか！ ☕", sub: "ドンマイです！次はきっとピンと来ますよ、もう1問楽しんでいきましょう！" },
      { title: "あと一歩！こういう意外な一面も楽しいですね 🍀", sub: "大丈夫、次でバッチリ取り返しましょう！" }
    ]
  };

  // 5-tier emotional & slightly humorous final ranks based on accuracy (%)
  const RANK_TIERS = [
    {
      min: 90,
      rank: "S",
      title: "伝説の10期生マスター",
      confetti: "grand",
      message: "圧倒的すぎる記憶力と同期愛に大拍手!! もはや10期生の「歩く同窓会名鑑」です！次回の同窓会でも、ぜひみんなの中心で懐かしい話を弾ませてくださいね！"
    },
    {
      min: 70,
      rank: "A",
      title: "頼れる同期の名探偵",
      confetti: "medium",
      message: "お見事!! わずかなヒントから仲間の笑顔を次々と思い出す洞察力は、まさに10期生の名探偵！一緒に思い出話をしたら、きっと夜が明けるまで盛り上がりそうです！"
    },
    {
      min: 50,
      rank: "B",
      title: "なつかし記憶の語り部",
      confetti: "gentle",
      message: "なかなかの好成績です！高専時代の記憶と最新の近況がちょうどよく結びついてきましたね。もう一回チャレンジすれば、次はAランク・Sランクも夢じゃないかも!?"
    },
    {
      min: 30,
      rank: "C",
      title: "再会がもっと楽しくなる賞",
      confetti: "none",
      message: "「へぇ〜、そんな一面があったのか！」という発見がたくさんありましたね！今度みんなに会ったとき、きっと話題が尽きない最高のお土産になりました！"
    },
    {
      min: 0,
      rank: "D",
      title: "新鮮な驚きチャンピオン",
      confetti: "none",
      message: "伸びしろ無限大!! むしろ誰と会っても新鮮な驚きと笑顔を楽しめる特等席です！下の振り返りをちょっと眺めてから「もう一回遊ぶ」を押すと、びっくりするほど当たりますよ！"
    }
  ];

  // State
  let soundEnabled = false; // Default OFF per spec
  let audioCtx = null;
  let selectedDifficulty = "normal";
  let selectedCount = "10";
  let includeMemorial = true;
  let preferUnmet = true; // Default ON per v6 spec
  let metIds = new Set();
  let catalogState = { query: "", status: "all", row: "all" };
  let catalogDatasetOverride = null;
  let modalTriggerEl = null;
  let confirmModalCallback = null;
  let confirmTriggerEl = null;
  let session = null;
  let confettiRaf = null;
  let toastTimer = null;
  let transitionTimer = null;

  // DOM refs
  const els = {
    judgeToast: document.getElementById("judgeToast"),
    judgeToastCard: document.getElementById("judgeToastCard"),
    judgeToastTitle: document.getElementById("judgeToastTitle"),
    judgeToastSub: document.getElementById("judgeToastSub"),

    viewStart: document.getElementById("viewStart"),
    viewQuiz: document.getElementById("viewQuiz"),
    viewResult: document.getElementById("viewResult"),
    viewCatalog: document.getElementById("viewCatalog"),
    btnHomeLogo: document.getElementById("btnHomeLogo"),
    btnSoundToggle: document.getElementById("btnSoundToggle"),
    soundIcon: document.getElementById("soundIcon"),
    soundLabel: document.getElementById("soundLabel"),

    diffBtns: Array.from(document.querySelectorAll(".diff-btn")),
    countBtns: Array.from(document.querySelectorAll(".count-btn")),
    countAllLabel: document.getElementById("countAllLabel"),
    metCountNum: document.getElementById("metCountNum"),
    metTotalNum: document.getElementById("metTotalNum"),
    metProgressFill: document.getElementById("metProgressFill"),
    metAllDoneNote: document.getElementById("metAllDoneNote"),
    chkPreferUnmet: document.getElementById("chkPreferUnmet"),
    preferUnmetDesc: document.getElementById("preferUnmetDesc"),
    memorialToggleWrap: document.getElementById("memorialToggleWrap"),
    chkIncludeMemorial: document.getElementById("chkIncludeMemorial"),
    memorialToggleTitle: document.getElementById("memorialToggleTitle"),
    btnStartQuiz: document.getElementById("btnStartQuiz"),
    btnOpenCatalog: document.getElementById("btnOpenCatalog"),
    bestRecordBox: document.getElementById("bestRecordBox"),

    qCurrentNum: document.getElementById("qCurrentNum"),
    qTotalNum: document.getElementById("qTotalNum"),
    quizDifficultyBadge: document.getElementById("quizDifficultyBadge"),
    liveAccuracy: document.getElementById("liveAccuracy"),
    liveAvgScore: document.getElementById("liveAvgScore"),
    progressBar: document.getElementById("progressBar"),
    progressFill: document.getElementById("progressFill"),

    hintCard: document.getElementById("hintCard"),
    hintStageBadge: document.getElementById("hintStageBadge"),
    hintPotentialPts: document.getElementById("hintPotentialPts"),
    missFeedbackBanner: document.getElementById("missFeedbackBanner"),
    hintsList: document.getElementById("hintsList"),
    hintImageWrap: document.getElementById("hintImageWrap"),
    btnNextHint: document.getElementById("btnNextHint"),
    hintAllShownNote: document.getElementById("hintAllShownNote"),

    choicesSection: document.getElementById("choicesSection"),
    choicesGrid: document.getElementById("choicesGrid"),

    answerCard: document.getElementById("answerCard"),
    verdictBand: document.getElementById("verdictBand"),
    verdictBandMain: document.getElementById("verdictBandMain"),
    verdictBandCompare: document.getElementById("verdictBandCompare"),
    reactionBanner: document.getElementById("reactionBanner"),
    reactionTitle: document.getElementById("reactionTitle"),
    reactionSub: document.getElementById("reactionSub"),
    answerImgWrap: document.getElementById("answerImgWrap"),
    answerKana: document.getElementById("answerKana"),
    answerName: document.getElementById("answerName"),
    answerScoreRow: document.getElementById("answerScoreRow"),
    answerRevealBox: document.getElementById("answerRevealBox"),
    answerRevealNote: document.getElementById("answerRevealNote"),
    answerStoryCards: document.getElementById("answerStoryCards"),
    answerBioBox: document.getElementById("answerBioBox"),
    answerBioHeading: document.getElementById("answerBioHeading"),
    answerBio: document.getElementById("answerBio"),
    btnNextQuestion: document.getElementById("btnNextQuestion"),

    resultDifficultyBadge: document.getElementById("resultDifficultyBadge"),
    rankBadge: document.getElementById("rankBadge"),
    resultTitle: document.getElementById("resultTitle"),
    rankMessage: document.getElementById("rankMessage"),
    resAccuracy: document.getElementById("resAccuracy"),
    resCorrectFraction: document.getElementById("resCorrectFraction"),
    resScore: document.getElementById("resScore"),
    resBreakdown: document.getElementById("resBreakdown"),
    btnCopyResult: document.getElementById("btnCopyResult"),
    copyFeedback: document.getElementById("copyFeedback"),
    copyPreviewText: document.getElementById("copyPreviewText"),
    btnPlayAgain: document.getElementById("btnPlayAgain"),
    btnBackToStart: document.getElementById("btnBackToStart"),
    btnResultOpenCatalog: document.getElementById("btnResultOpenCatalog"),
    reviewList: document.getElementById("reviewList"),

    btnCatalogBack: document.getElementById("btnCatalogBack"),
    catalogMetBadge: document.getElementById("catalogMetBadge"),
    catalogSearchInput: document.getElementById("catalogSearchInput"),
    btnCatalogClearSearch: document.getElementById("btnCatalogClearSearch"),
    catalogStatusTabs: document.getElementById("catalogStatusTabs"),
    catalogRowTabs: document.getElementById("catalogRowTabs"),
    catalogResultCount: document.getElementById("catalogResultCount"),
    catalogGrid: document.getElementById("catalogGrid"),
    catalogEmptyState: document.getElementById("catalogEmptyState"),
    catalogMemorialSection: document.getElementById("catalogMemorialSection"),
    catalogMemorialGrid: document.getElementById("catalogMemorialGrid"),
    btnResetMetRecords: document.getElementById("btnResetMetRecords"),
    resetMetFeedback: document.getElementById("resetMetFeedback"),

    storyModal: document.getElementById("storyModal"),
    storyModalHeaderTitle: document.getElementById("storyModalHeaderTitle"),
    btnStoryModalClose: document.getElementById("btnStoryModalClose"),
    btnStoryModalCloseBottom: document.getElementById("btnStoryModalCloseBottom"),
    storyModalImgWrap: document.getElementById("storyModalImgWrap"),
    storyModalBadgeRow: document.getElementById("storyModalBadgeRow"),
    storyModalKana: document.getElementById("storyModalKana"),
    storyModalName: document.getElementById("storyModalName"),
    storyModalCards: document.getElementById("storyModalCards"),
    storyModalMemorialBox: document.getElementById("storyModalMemorialBox"),
    storyModalMemorialText: document.getElementById("storyModalMemorialText"),
    storyModalRevealBox: document.getElementById("storyModalRevealBox"),
    storyModalRevealNote: document.getElementById("storyModalRevealNote"),

    confirmModal: document.getElementById("confirmModal"),
    confirmModalTitle: document.getElementById("confirmModalTitle"),
    confirmModalMessage: document.getElementById("confirmModalMessage"),
    btnConfirmCancel: document.getElementById("btnConfirmCancel"),
    btnConfirmOk: document.getElementById("btnConfirmOk"),

    confettiCanvas: document.getElementById("confettiCanvas")
  };

  /* -------------------- Utilities -------------------- */
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function pickOne(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_e) {
      return null;
    }
  }

  function safeStorageSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch (_e) {
      // Ignore storage restrictions
    }
  }

  function safeStorageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (_e) {
      // Ignore storage restrictions
    }
  }

  function getKanaRow(kana) {
    const ch = String(kana || "").trim().charAt(0);
    if ("あいうえお".indexOf(ch) >= 0) return "あ";
    if ("かきくけこがぎぐげご".indexOf(ch) >= 0) return "か";
    if ("さしすせそざじずぜぞ".indexOf(ch) >= 0) return "さ";
    if ("たちつてとだぢづでど".indexOf(ch) >= 0) return "た";
    if ("なにぬねの".indexOf(ch) >= 0) return "な";
    if ("はひふへほばびぶべぼぱぴぷぺぽ".indexOf(ch) >= 0) return "は";
    if ("まみむめも".indexOf(ch) >= 0) return "ま";
    if ("やゆよ".indexOf(ch) >= 0) return "や";
    if ("らりるれろ".indexOf(ch) >= 0) return "ら";
    return "わ";
  }

  function loadMetIds() {
    const validIds = new Set(ALL_QUESTIONS.map(function (q) { return q.id; }));
    const raw = safeStorageGet(MET_KEY);
    const out = new Set();
    if (!raw) return out;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach(function (id) {
          if (validIds.has(id)) out.add(id);
        });
      }
    } catch (_e) {}
    return out;
  }

  function saveMetIds() {
    safeStorageSet(MET_KEY, JSON.stringify(Array.from(metIds)));
  }

  function recordMetMember(question) {
    if (!question || !question.id) return;
    metIds.add(question.id);
    saveMetIds();
    updateMetProgressUI();
  }

  function updateMetProgressUI() {
    const activePool = getQuestionPool(ALL_QUESTIONS, !els.memorialToggleWrap.hidden && includeMemorial);
    const total = activePool.length;
    const metCount = activePool.filter(function (q) { return metIds.has(q.id); }).length;
    const pct = total > 0 ? Math.round((metCount / total) * 100) : 0;

    if (els.metCountNum) els.metCountNum.textContent = String(metCount);
    if (els.metTotalNum) els.metTotalNum.textContent = String(total);
    if (els.metProgressFill) els.metProgressFill.style.width = pct + "%";

    const allMet = total > 0 && metCount >= total;
    if (els.metAllDoneNote) {
      els.metAllDoneNote.textContent = "🎉 全" + total + "名の仲間に出会えました！何度でも振り返って楽しめます。";
      els.metAllDoneNote.hidden = !allMet;
    }
    if (els.preferUnmetDesc) {
      els.preferUnmetDesc.textContent = allMet
        ? "全員に出会えました！シャッフルで何度でも楽しく振り返れます"
        : "まだ出会っていない仲間（残り" + (total - metCount) + "名）を先に出題します（足りない分は自動補充）";
    }
    if (els.catalogMetBadge) {
      els.catalogMetBadge.textContent = "🤝 出会った仲間：" + metCount + " / " + total + " 人";
    }
  }

  function selectSessionQuestions(pool, desiredCount, usePreferUnmet, metSet) {
    const count = Math.min(desiredCount, pool.length);
    if (!usePreferUnmet || !metSet) {
      return shuffle(pool).slice(0, count);
    }
    const unmet = shuffle(pool.filter(function (q) { return !metSet.has(q.id); }));
    const met = shuffle(pool.filter(function (q) { return metSet.has(q.id); }));
    return unmet.concat(met).slice(0, count);
  }

  function renderStorySectionsInto(container, question) {
    container.innerHTML = "";
    const st = question && question.story ? question.story : null;
    if (!st) return 0;

    const defs = [
      { key: "school", cls: "school", title: "🎒 高専時代" },
      { key: "career", cls: "career", title: "🛤️ これまでの歩み" },
      { key: "now", cls: "now", title: "🌱 いま（近況）" }
    ];
    let renderedCount = 0;
    defs.forEach(function (d) {
      const txt = typeof st[d.key] === "string" ? st[d.key].trim() : "";
      if (!txt) return; // Automatically hide sections with no verified info
      const sec = document.createElement("div");
      sec.className = "story-section story-section--" + d.cls;

      const h = document.createElement("h4");
      h.className = "story-section-heading";
      h.textContent = d.title;

      const p = document.createElement("p");
      p.className = "story-section-text";
      p.textContent = txt;

      sec.appendChild(h);
      sec.appendChild(p);
      container.appendChild(sec);
      renderedCount += 1;
    });
    return renderedCount;
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /* -------------------- Web Audio Sound (Default OFF) -------------------- */
  function initAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playTone(freq, startOffset, duration, type, gainVal) {
    const ctx = initAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal || 0.14, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playSound(kind) {
    if (!soundEnabled) return;
    try {
      if (kind === "hint") {
        playTone(587.33, 0, 0.16, "triangle", 0.11);
        playTone(783.99, 0.08, 0.2, "triangle", 0.1);
      } else if (kind === "h1") {
        // Joyful ascending chime for Hint 1 bullseye
        playTone(659.25, 0, 0.12, "triangle", 0.14);
        playTone(783.99, 0.08, 0.12, "triangle", 0.14);
        playTone(1046.5, 0.17, 0.34, "sine", 0.16);
      } else if (kind === "ok") {
        // Clear 2-tone "Pin-Pon!" correct chime
        playTone(783.99, 0, 0.13, "triangle", 0.14);
        playTone(1046.5, 0.12, 0.28, "sine", 0.15);
      } else if (kind === "miss") {
        // Distinct soft single low "bu" on Hint 1 / Hint 2 miss
        playTone(207.65, 0, 0.17, "triangle", 0.1);
      } else if (kind === "ng") {
        // Clearly descending 2-tone on Hint 3 final wrong
        playTone(329.63, 0, 0.17, "triangle", 0.1);
        playTone(246.94, 0.15, 0.26, "sine", 0.1);
      } else if (kind === "memorial") {
        playTone(440.0, 0, 0.35, "sine", 0.08);
        playTone(554.37, 0.18, 0.45, "sine", 0.08);
      } else if (kind === "fanfare") {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
          playTone(f, i * 0.09, 0.32, "triangle", 0.13);
        });
      }
    } catch (_e) {
      // Ignore Web Audio errors
    }
  }

  function updateSoundUI() {
    els.btnSoundToggle.setAttribute("aria-pressed", String(soundEnabled));
    els.soundIcon.textContent = soundEnabled ? "🔊" : "🔇";
    els.soundLabel.innerHTML = soundEnabled
      ? '<span class="sound-prefix">効果</span>音 ON'
      : '<span class="sound-prefix">効果</span>音 OFF';
  }

  /* -------------------- Lightweight Confetti (No External Deps) -------------------- */
  function stopConfetti() {
    if (confettiRaf) {
      cancelAnimationFrame(confettiRaf);
      confettiRaf = null;
    }
    const ctx = els.confettiCanvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, els.confettiCanvas.width, els.confettiCanvas.height);
    }
  }

  function launchConfetti(mode) {
    stopConfetti();
    if (mode === "none" || prefersReducedMotion()) return;

    const canvas = els.confettiCanvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const palette = ["#e05d2d", "#f0b429", "#1d8a8f", "#eb7aa4", "#5ea654", "#6e7bd9"];
    const count = mode === "grand" ? 95 : mode === "medium" ? 60 : mode === "mini" ? 36 : 30;
    const particles = [];

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: -20 - Math.random() * (mode === "mini" ? 120 : 280),
        vx: (Math.random() - 0.5) * 3.2,
        vy: 2.3 + Math.random() * 3.4,
        size: 7 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.16,
        color: palette[i % palette.length],
        shape: i % 3 === 0 ? "circle" : "rect"
      });
    }

    const startTime = performance.now();
    const maxMs = mode === "mini" ? 1700 : 3400;

    function tick(now) {
      const elapsed = now - startTime;
      const alpha = elapsed > maxMs - 700 ? Math.max(0, (maxMs - elapsed) / 700) : 1;
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = alpha;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx + Math.sin(elapsed * 0.004 + i) * 0.5;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
        }
        ctx.restore();
      }

      if (elapsed < maxMs) {
        confettiRaf = requestAnimationFrame(tick);
      } else {
        stopConfetti();
      }
    }

    confettiRaf = requestAnimationFrame(tick);
  }

  /* -------------------- Data & Choice Logic -------------------- */
  function getQuestionPool(dataset, allowMemorial) {
    const src = Array.isArray(dataset) ? dataset : ALL_QUESTIONS;
    return src.filter(function (q) {
      return allowMemorial ? true : !q.isMemorial;
    });
  }

  function syncMemorialToggleVisibility(dataset) {
    const src = Array.isArray(dataset) ? dataset : ALL_QUESTIONS;
    const memorialCount = src.filter(function (q) { return Boolean(q.isMemorial); }).length;
    if (memorialCount > 0) {
      els.memorialToggleWrap.hidden = false;
      els.memorialToggleTitle.textContent = "思い出の" + memorialCount + "名も含めて出題する";
    } else {
      els.memorialToggleWrap.hidden = true;
    }
    updateAllCountLabel(src);
    return memorialCount > 0;
  }

  function updateAllCountLabel(dataset) {
    const pool = getQuestionPool(dataset, els.memorialToggleWrap.hidden ? false : includeMemorial);
    els.countAllLabel.textContent = "全" + pool.length + "問";
  }

  function countSharedTags(tagsA, tagsB) {
    if (!Array.isArray(tagsA) || !Array.isArray(tagsB) || !tagsA.length || !tagsB.length) return 0;
    const setA = new Set(tagsA);
    let cnt = 0;
    tagsB.forEach(function (t) {
      if (setA.has(t)) cnt += 1;
    });
    return cnt;
  }

  function getDifficultyConfig(key) {
    return DIFFICULTIES[key] || DIFFICULTIES.normal;
  }

  function resolveHintImage(question, diffKey, level) {
    if (!question || !question.hintImages) return "";
    const prop = level === 2 ? "h2" : "h3";
    const byDiff = question.hintImages[diffKey];
    if (byDiff && typeof byDiff[prop] === "string") {
      return byDiff[prop];
    }
    if (typeof question.hintImages[prop] === "string") {
      return question.hintImages[prop];
    }
    return "";
  }

  function syncDifficultyButtons() {
    els.diffBtns.forEach(function (btn) {
      const sel = btn.dataset.difficulty === selectedDifficulty;
      btn.classList.toggle("is-selected", sel);
      btn.setAttribute("aria-pressed", String(sel));
    });
  }

  function buildChoices(question, dataset, choiceCount) {
    const src = Array.isArray(dataset) ? dataset : ALL_QUESTIONS;
    const targetCount = typeof choiceCount === "number" && choiceCount >= 2 ? choiceCount : 5;
    const byName = new Map(src.map(function (q) { return [q.name, q]; }));
    // Regular questions strictly exclude isMemorial: true members from dummy distractor slots
    const allowedDistractorPool = src.filter(function (q) {
      if (q.name === question.name) return false;
      if (!question.isMemorial && q.isMemorial) return false;
      return true;
    });

    const chosen = [question];
    const usedNames = new Set([question.name]);

    function tryAdd(item) {
      if (!item || chosen.length >= targetCount || usedNames.has(item.name)) return false;
      if (!question.isMemorial && item.isMemorial) return false;
      chosen.push(item);
      usedNames.add(item.name);
      return true;
    }

    // 1) Shuffled curated confusablePool (8 similar peers per question -> varied 4/5-choice sets)
    const curatedRaw = Array.isArray(question.confusablePool)
      ? question.confusablePool
      : (Array.isArray(question.distractors) ? question.distractors : []);
    const curatedItems = shuffle(
      curatedRaw
        .map(function (dName) { return byName.get(dName); })
        .filter(function (item) {
          return item && item.name !== question.name && (question.isMemorial || !item.isMemorial);
        })
    );

    const primaryTake = Math.min(Math.max(1, targetCount - 2), curatedItems.length);
    for (let i = 0; i < primaryTake && chosen.length < targetCount; i++) {
      tryAdd(curatedItems[i]);
    }

    // 2) Tag-based similar peers (adds extra variety across replays without random giveaways)
    const tagScored = shuffle(allowedDistractorPool)
      .map(function (item) {
        return { item: item, overlap: countSharedTags(question.tags, item.tags) };
      })
      .filter(function (entry) { return entry.overlap > 0; })
      .sort(function (a, b) { return b.overlap - a.overlap; });

    const strongTagPeers = tagScored.filter(function (entry) {
      return entry.overlap >= 2 && !usedNames.has(entry.item.name);
    });
    if (strongTagPeers.length > 0 && chosen.length < targetCount) {
      const topBand = strongTagPeers.slice(0, Math.min(4, strongTagPeers.length));
      tryAdd(pickOne(topBand).item);
    }

    // 3) Top up from remaining curated confusablePool, then remaining shared-tag peers, then fallback
    for (let i = primaryTake; i < curatedItems.length && chosen.length < targetCount; i++) {
      tryAdd(curatedItems[i]);
    }
    for (let i = 0; i < tagScored.length && chosen.length < targetCount; i++) {
      tryAdd(tagScored[i].item);
    }
    const fallback = shuffle(allowedDistractorPool);
    for (let i = 0; i < fallback.length && chosen.length < targetCount; i++) {
      tryAdd(fallback[i]);
    }

    return shuffle(chosen);
  }

  function hideJudgeToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    els.judgeToast.hidden = true;
  }

  function clearPendingTimers() {
    if (transitionTimer) {
      clearTimeout(transitionTimer);
      transitionTimer = null;
    }
    hideJudgeToast();
    if (session) {
      session.isTransitioning = false;
    }
  }

  function showJudgeToast(variant, titleText, subText, durationMs) {
    hideJudgeToast();
    els.judgeToastCard.className = "judge-toast-card judge-toast-card--" + variant;
    els.judgeToastTitle.textContent = titleText;
    if (subText) {
      els.judgeToastSub.textContent = subText;
      els.judgeToastSub.hidden = false;
    } else {
      els.judgeToastSub.textContent = "";
      els.judgeToastSub.hidden = true;
    }
    els.judgeToast.hidden = false;
    // Trigger CSS animation cleanly on consecutive calls
    void els.judgeToastCard.offsetWidth;

    const ms = typeof durationMs === "number" ? durationMs : TOAST_SHOW_MS;
    if (ms > 0) {
      toastTimer = setTimeout(function () {
        els.judgeToast.hidden = true;
        toastTimer = null;
      }, ms);
    }
  }

  /* -------------------- View Switching -------------------- */
  function showView(viewName) {
    closeStoryModal();
    clearPendingTimers();
    stopConfetti();
    els.viewStart.hidden = viewName !== "start";
    els.viewQuiz.hidden = viewName !== "quiz";
    els.viewResult.hidden = viewName !== "result";
    els.viewCatalog.hidden = viewName !== "catalog";

    // Strictly keep catalog DOM empty when not viewing catalog (prevents any _ans.webp preload during quiz)
    if (viewName !== "catalog") {
      els.catalogGrid.innerHTML = "";
      els.catalogMemorialGrid.innerHTML = "";
    }
    if (viewName === "start") {
      updateMetProgressUI();
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderBestRecord() {
    const raw = safeStorageGet(BEST_KEY);
    if (!raw) {
      els.bestRecordBox.hidden = true;
      return;
    }
    try {
      const rec = JSON.parse(raw);
      if (typeof rec.score === "number" && typeof rec.accuracy === "number") {
        els.bestRecordBox.textContent =
          "これまでの最高記録：正解率 " + rec.accuracy + "% ／ 総合得点 " + rec.score + "点";
        els.bestRecordBox.hidden = false;
      }
    } catch (_e) {
      els.bestRecordBox.hidden = true;
    }
  }

  function saveBestRecord(accuracy, score) {
    const raw = safeStorageGet(BEST_KEY);
    let prev = { accuracy: -1, score: -1 };
    if (raw) {
      try {
        prev = JSON.parse(raw);
      } catch (_e) {}
    }
    if (score > prev.score || (score === prev.score && accuracy > prev.accuracy)) {
      safeStorageSet(BEST_KEY, JSON.stringify({ accuracy: accuracy, score: score }));
    }
  }

  /* -------------------- Quiz Session Flow -------------------- */
  function startQuiz() {
    const diff = getDifficultyConfig(selectedDifficulty);
    const allowMemorial = !els.memorialToggleWrap.hidden && includeMemorial;
    const pool = getQuestionPool(ALL_QUESTIONS, allowMemorial);
    const desired = selectedCount === "all" ? pool.length : Math.min(Number(selectedCount) || 10, pool.length);
    const chosenQuestions = selectSessionQuestions(pool, desired, preferUnmet, metIds);

    session = {
      difficulty: diff.key,
      difficultyConfig: diff,
      questions: chosenQuestions,
      index: 0,
      hintLevel: 1,
      answered: false,
      isTransitioning: false,
      wrongChoices: new Set(),
      lastWrongName: "",
      otetukiCount: 0,
      missFeedback: "",
      freshHintLevel: 0,
      currentChoices: [],
      history: []
    };

    els.quizDifficultyBadge.className = "diff-pill diff-pill--" + diff.key;
    els.quizDifficultyBadge.textContent = diff.fullLabel;

    showView("quiz");
    renderCurrentQuestion();
  }

  function updateLiveMetrics() {
    const total = session.questions.length;
    const answeredCount = session.history.length;
    els.qCurrentNum.textContent = String(session.index + 1);
    els.qTotalNum.textContent = String(total);

    const pctProgress = Math.round((answeredCount / total) * 100);
    els.progressFill.style.width = pctProgress + "%";
    els.progressBar.setAttribute("aria-valuenow", String(pctProgress));

    if (answeredCount === 0) {
      els.liveAccuracy.textContent = "--%";
      els.liveAvgScore.textContent = "--点";
      return;
    }

    const correctCount = session.history.filter(function (h) { return h.isCorrect; }).length;
    const sumPts = session.history.reduce(function (acc, h) { return acc + h.points; }, 0);
    els.liveAccuracy.textContent = Math.round((correctCount / answeredCount) * 100) + "%";
    els.liveAvgScore.textContent = Math.round(sumPts / answeredCount) + "点";
  }

  function renderHints(question) {
    const lvl = session.hintLevel;
    const isMem = Boolean(question.isMemorial);

    els.hintCard.classList.toggle("is-memorial", isMem);

    // Stage badge & potential score
    els.hintStageBadge.className = "stage-badge " + (isMem ? "stage-badge--memorial" : "stage-badge--" + lvl);
    if (isMem) {
      els.hintStageBadge.textContent = "思い出のヒント " + lvl + " / 3";
      els.hintPotentialPts.textContent = lvl === 1 ? "100点" : lvl === 2 ? "80点" : "60点";
    } else if (lvl === 1) {
      els.hintStageBadge.textContent = "ヒント1（超激ムズ・100点）";
      els.hintPotentialPts.textContent = "いま正解で 100点！";
    } else if (lvl === 2) {
      els.hintStageBadge.textContent = "ヒント2（激ムズ・80点）";
      els.hintPotentialPts.textContent = "いま正解で 80点！";
    } else {
      els.hintStageBadge.textContent = "ヒント3（中〜難・60点）";
      els.hintPotentialPts.textContent = "いま正解で 60点！";
    }

    // Miss feedback banner (shown when wrong on H1/H2 auto-unlocked next hint)
    if (!session.answered && session.missFeedback) {
      els.missFeedbackBanner.textContent = session.missFeedback;
      els.missFeedbackBanner.classList.toggle("is-memorial", isMem);
      els.missFeedbackBanner.hidden = false;
    } else {
      els.missFeedbackBanner.textContent = "";
      els.missFeedbackBanner.hidden = true;
    }

    // Render all unlocked hints sequentially (1..lvl)
    els.hintsList.innerHTML = "";
    const labels = isMem
      ? ["思い出ヒント 1", "思い出ヒント 2", "思い出ヒント 3"]
      : ["ヒント1（超激ムズ）", "ヒント2（激ムズ）", "ヒント3（中〜難）"];

    for (let i = 0; i < lvl; i++) {
      const box = document.createElement("div");
      const isFresh = session.freshHintLevel === i + 1;
      box.className = "hint-item " + (isMem ? "hint-item--memorial" : "hint-item--" + (i + 1)) + (isFresh ? " is-fresh" : "");

      const metaRow = document.createElement("div");
      metaRow.className = "hint-item-meta";

      const tag = document.createElement("span");
      tag.className = "hint-item-tag";
      tag.textContent = labels[i];
      metaRow.appendChild(tag);

      const eraLabel = !isMem && Array.isArray(question.hintEraTags) ? question.hintEraTags[i] : "";
      if (eraLabel) {
        const eraBadge = document.createElement("span");
        eraBadge.className = "hint-era-badge";
        eraBadge.textContent = eraLabel;
        metaRow.appendChild(eraBadge);
      }

      const p = document.createElement("p");
      p.className = "hint-item-text";
      p.textContent = question.hints[i] || "";

      box.appendChild(metaRow);
      box.appendChild(p);
      els.hintsList.appendChild(box);
    }

    // Processed hint image handling (load ONLY the active difficulty's H2 or H3 image on unlock; zero prefetch):
    // Hint 1 -> NO image at all (empty & hidden).
    // Memorial -> NO harsh mosaic image (text-first respectful tone).
    // Hint 2 -> selected difficulty's h2 ONLY.
    // Hint 3 -> selected difficulty's h3 ONLY.
    const diff = session.difficultyConfig || getDifficultyConfig(selectedDifficulty);
    els.hintImageWrap.innerHTML = "";
    if (!isMem && lvl >= 2 && question.hintImages) {
      const imgSrc = resolveHintImage(question, diff.key, lvl);
      if (imgSrc) {
        const img = document.createElement("img");
        img.id = "hintImg";
        img.className = "hint-img";
        img.src = imgSrc;
        img.alt = lvl === 2 ? "ヒント2のぼかし加工画像" : "ヒント3のぼかし加工画像";
        img.width = 176;
        img.height = 176;

        const cap = document.createElement("p");
        cap.className = "hint-img-caption";
        cap.textContent = lvl === 2 ? diff.h2Caption : diff.h3Caption;

        els.hintImageWrap.appendChild(img);
        els.hintImageWrap.appendChild(cap);
        els.hintImageWrap.hidden = false;
      } else {
        els.hintImageWrap.hidden = true;
      }
    } else {
      els.hintImageWrap.hidden = true;
    }

    // Next hint button state
    if (session.answered) {
      els.btnNextHint.hidden = true;
      els.hintAllShownNote.hidden = true;
    } else if (lvl === 1) {
      els.btnNextHint.hidden = false;
      els.btnNextHint.disabled = false;
      els.btnNextHint.textContent = isMem
        ? "次の思い出ヒントを見る（80点）"
        : "ヒント2を見る（80点・白黒ぼかし画像あり）";
      els.hintAllShownNote.hidden = true;
    } else if (lvl === 2) {
      els.btnNextHint.hidden = false;
      els.btnNextHint.disabled = false;
      els.btnNextHint.textContent = isMem
        ? "ヒント3を見る（60点）"
        : "ヒント3を見る（60点・絞込ヒント）";
      els.hintAllShownNote.hidden = true;
    } else {
      els.btnNextHint.hidden = true;
      els.hintAllShownNote.textContent = "すべてのヒントを表示しました。" + diff.choiceCount + "択から選んでみましょう！";
      els.hintAllShownNote.hidden = false;
    }
  }

  function renderChoices(question) {
    const diff = session.difficultyConfig || getDifficultyConfig(selectedDifficulty);
    els.choicesGrid.innerHTML = "";
    session.currentChoices = buildChoices(question, ALL_QUESTIONS, diff.choiceCount);

    session.currentChoices.forEach(function (member, idx) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice-btn";
      btn.dataset.memberName = member.name;

      const letter = document.createElement("span");
      letter.className = "choice-letter";
      letter.textContent = LETTERS[idx] || String(idx + 1);

      const body = document.createElement("span");
      body.className = "choice-body";

      const nameEl = document.createElement("span");
      nameEl.className = "choice-name";
      nameEl.textContent = member.name;

      const kanaEl = document.createElement("span");
      kanaEl.className = "choice-kana";
      kanaEl.textContent = member.kana;

      body.appendChild(nameEl);
      body.appendChild(kanaEl);
      btn.appendChild(letter);
      btn.appendChild(body);

      btn.addEventListener("click", function () {
        handleChoiceSelect(member.name);
      });

      els.choicesGrid.appendChild(btn);
    });
  }

  function renderCurrentQuestion() {
    clearPendingTimers();
    const q = session.questions[session.index];
    session.hintLevel = 1;
    session.answered = false;
    session.isTransitioning = false;
    session.wrongChoices = new Set();
    session.lastWrongName = "";
    session.otetukiCount = 0;
    session.missFeedback = "";
    session.freshHintLevel = 0;

    // Clear any previous answer image immediately so it is never left in DOM
    els.answerImgWrap.innerHTML = "";
    els.answerCard.hidden = true;
    els.answerCard.className = "panel-card answer-card";

    updateLiveMetrics();
    renderHints(q);
    renderChoices(q);
  }

  function handleUnlockNextHint() {
    if (!session || session.answered || session.isTransitioning || session.hintLevel >= 3) return;
    session.hintLevel += 1;
    session.missFeedback = "";
    session.freshHintLevel = session.hintLevel;
    playSound("hint");
    renderHints(session.questions[session.index]);
  }

  function buildMissFeedbackMessage(isMemorial, nextLevel, remainingCount, chosenName) {
    if (isMemorial) {
      if (nextLevel === 2) {
        return "別のヒントも見てみましょう。思い出ヒント2を開きました。";
      }
      return "最後のヒントも見てみましょう。思い出ヒント3を開きました。";
    }
    const whoPrefix = chosenName ? "先ほど選んだ「" + chosenName + "さん」は不正解でした。" : "不正解でした。";
    if (nextLevel === 2) {
      return "✕ " + whoPrefix + "ヒント2を開きました（残り" + remainingCount + "択・正解で80点）";
    }
    return "✕ " + whoPrefix + "最終ヒント（ヒント3）を開きました（残り" + remainingCount + "択・正解で60点）";
  }

  function setChoiceStatusTag(btn, text, variant) {
    let tag = btn.querySelector(".choice-status-tag");
    if (!tag) {
      tag = document.createElement("span");
      btn.appendChild(tag);
    }
    tag.className = "choice-status-tag" + (variant ? " choice-status-tag--" + variant : "");
    tag.textContent = text;
  }

  function markChoiceAsEliminated(chosenName, isMem) {
    const buttons = Array.from(els.choicesGrid.querySelectorAll(".choice-btn"));
    buttons.forEach(function (btn) {
      if (btn.dataset.memberName !== chosenName) return;
      btn.disabled = true;
      if (isMem) {
        btn.classList.add("is-eliminated-memorial");
        setChoiceStatusTag(btn, "確認済み", "memorial");
      } else {
        btn.classList.add("is-eliminated", "is-shake");
        const letter = btn.querySelector(".choice-letter");
        if (letter) letter.textContent = "✕";
        setChoiceStatusTag(btn, "不正解", "ng");
      }
    });
  }

  function setTemporaryChoiceLock(locked) {
    const buttons = Array.from(els.choicesGrid.querySelectorAll(".choice-btn"));
    buttons.forEach(function (btn) {
      const mName = btn.dataset.memberName;
      if (locked) {
        btn.classList.add("is-temp-locked");
        if (!btn.disabled) {
          btn.disabled = true;
          btn.dataset.tempLocked = "1";
        }
      } else {
        btn.classList.remove("is-temp-locked", "is-shake");
        if (btn.dataset.tempLocked === "1") {
          delete btn.dataset.tempLocked;
          if (!session || (!session.answered && !session.wrongChoices.has(mName))) {
            btn.disabled = false;
          }
        }
      }
    });
    if (els.btnNextHint && !els.btnNextHint.hidden) {
      els.btnNextHint.disabled = Boolean(locked);
    }
  }

  function handleChoiceSelect(chosenName) {
    if (!session || session.answered || session.isTransitioning) return;
    if (session.wrongChoices.has(chosenName)) return;

    const q = session.questions[session.index];
    const isCorrect = chosenName === q.name;
    const isMem = Boolean(q.isMemorial);

    // Wrong on Hint 1 or Hint 2 -> NEVER reveal answer!
    // 1) Immediately show judgment toast + mark chosen button as bold red ✕ (or calm memorial)
    // 2) Lock other buttons briefly (~0.8s pause) so player sees the judgment before scrolling
    // 3) Unlock next hint (H2/H3), show fixed feedback banner, and scroll smoothly to hint card
    if (!isCorrect && session.hintLevel < 3) {
      session.isTransitioning = true;
      session.wrongChoices.add(chosenName);
      session.lastWrongName = chosenName;
      session.otetukiCount += 1;

      markChoiceAsEliminated(chosenName, isMem);
      setTemporaryChoiceLock(true);
      playSound(isMem ? "memorial" : "miss");

      if (isMem) {
        showJudgeToast(
          "memorial",
          "別のヒントも見てみましょう",
          "思い出ヒント" + (session.hintLevel + 1) + "を開きます",
          MISS_PAUSE_MS
        );
      } else {
        showJudgeToast(
          "ng",
          "✕ 不正解！次のヒントを開きます",
          "選んだ「" + chosenName + "さん」はハズレでした",
          MISS_PAUSE_MS
        );
      }

      const targetIndex = session.index;
      transitionTimer = setTimeout(function () {
        transitionTimer = null;
        if (!session || session.index !== targetIndex || session.answered) return;

        session.hintLevel += 1;
        session.freshHintLevel = session.hintLevel;
        session.isTransitioning = false;

        const remainingCount = Math.max(1, session.currentChoices.length - session.wrongChoices.size);
        session.missFeedback = buildMissFeedbackMessage(isMem, session.hintLevel, remainingCount, chosenName);

        renderHints(q);
        setTemporaryChoiceLock(false);

        els.hintCard.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "start"
        });
      }, MISS_PAUSE_MS);
      return;
    }

    // Correct (at H1/H2/H3) OR Final Wrong (at H3) -> finish question & reveal answer
    session.answered = true;
    session.isTransitioning = false;
    session.missFeedback = "";
    session.freshHintLevel = 0;

    const ptsMap = { 1: 100, 2: 80, 3: 60 };
    const points = isCorrect ? (ptsMap[session.hintLevel] || 60) : 0;

    session.history.push({
      question: q,
      chosenName: chosenName,
      isCorrect: isCorrect,
      hintLevel: session.hintLevel,
      otetukiCount: session.otetukiCount,
      points: points
    });

    // Update choice button visual states clearly with color + large symbol + badge label
    const buttons = Array.from(els.choicesGrid.querySelectorAll(".choice-btn"));
    buttons.forEach(function (btn) {
      btn.disabled = true;
      btn.classList.remove("is-temp-locked", "is-shake");
      delete btn.dataset.tempLocked;
      const mName = btn.dataset.memberName;
      const letter = btn.querySelector(".choice-letter");

      if (isMem) {
        if (mName === q.name) {
          btn.classList.add("is-memorial-selected");
          setChoiceStatusTag(btn, "思い出の仲間", "memorial");
        } else if (!session.wrongChoices.has(mName)) {
          btn.classList.add("is-dimmed");
        }
      } else {
        if (mName === q.name) {
          btn.classList.add("is-correct");
          if (letter) letter.textContent = "⭕";
          setChoiceStatusTag(btn, "正解！", "ok");
        } else if (mName === chosenName && !isCorrect) {
          btn.classList.add("is-wrong");
          if (letter) letter.textContent = "✕";
          setChoiceStatusTag(btn, "不正解", "ng");
        } else if (session.wrongChoices.has(mName)) {
          // Keep previously eliminated buttons clearly marked red ✕
        } else {
          btn.classList.add("is-dimmed");
        }
      }
    });

    // Instant upper-center judgment toast on final decision
    if (isMem) {
      showJudgeToast("memorial", "大切な思い出を確認しました", "", TOAST_SHOW_MS);
    } else if (isCorrect) {
      const okTitle = session.hintLevel === 1 ? "⭕ 一発大正解！" : "⭕ 大正解！";
      showJudgeToast("ok", okTitle, "ヒント" + session.hintLevel + "で的中！ ＋" + points + "点", TOAST_SHOW_MS);
    } else {
      showJudgeToast("ng", "✕ 残念！不正解です", "答えを表示します", TOAST_SHOW_MS);
    }

    // Hide hint unlock controls and miss banner after final answer
    els.missFeedbackBanner.hidden = true;
    els.btnNextHint.hidden = true;
    els.hintAllShownNote.hidden = true;

    updateLiveMetrics();
    renderAnswerReveal(q, chosenName, isCorrect, points, session.otetukiCount);
  }

  function renderAnswerReveal(q, chosenName, isCorrect, points, otetukiCount) {
    const isMem = Boolean(q.isMemorial);

    // Clear top verdict band on Answer Card
    els.answerCard.className = "panel-card answer-card " + (
      isMem ? "is-verdict-memorial" : (isCorrect ? "is-verdict-ok" : "is-verdict-ng")
    );
    els.verdictBandCompare.innerHTML = "";
    if (isMem) {
      els.verdictBand.className = "verdict-band verdict-band--memorial";
      els.verdictBandMain.textContent = isCorrect ? "思い出を確認しました（＋" + points + "点）" : "大切な仲間の思い出";
      els.verdictBandCompare.hidden = true;
    } else if (isCorrect) {
      els.verdictBand.className = "verdict-band verdict-band--ok";
      els.verdictBandMain.textContent = "⭕ 正解！ ＋" + points + "点";
      els.verdictBandCompare.hidden = true;
    } else {
      els.verdictBand.className = "verdict-band verdict-band--ng";
      els.verdictBandMain.textContent = "✕ 不正解（0点）";

      const spWrong = document.createElement("span");
      spWrong.className = "verdict-compare-wrong";
      spWrong.textContent = "あなたが選んだのは「" + chosenName + "さん」";

      const spSep = document.createElement("span");
      spSep.textContent = " ／ ";

      const spRight = document.createElement("span");
      spRight.className = "verdict-compare-right";
      spRight.textContent = "正解は「" + q.name + "さん」";

      els.verdictBandCompare.appendChild(spWrong);
      els.verdictBandCompare.appendChild(spSep);
      els.verdictBandCompare.appendChild(spRight);
      els.verdictBandCompare.hidden = false;
    }

    if (isMem) {
      // Calm, respectful tone regardless of correct/incorrect
      els.reactionBanner.className = "reaction-banner reaction-banner--memorial";
      els.reactionTitle.textContent = isCorrect
        ? "大切な思い出を覚えていてくださり、ありがとうございます"
        : "大切な仲間の思い出を振り返りました";
      els.reactionSub.textContent = "これからも10期生みんなの心の中でご一緒です";
      playSound("memorial");
    } else if (isCorrect && session.hintLevel === 1) {
      const r = pickOne(REACTIONS.h1);
      els.reactionBanner.className = "reaction-banner reaction-banner--h1";
      els.reactionTitle.textContent = r.title;
      els.reactionSub.textContent = r.sub;
      playSound("h1");
      launchConfetti("mini");
    } else if (isCorrect && session.hintLevel === 2) {
      const r = pickOne(REACTIONS.h2);
      els.reactionBanner.className = "reaction-banner reaction-banner--ok";
      els.reactionTitle.textContent = r.title;
      els.reactionSub.textContent = r.sub;
      playSound("ok");
    } else if (isCorrect) {
      const r = pickOne(REACTIONS.h3);
      els.reactionBanner.className = "reaction-banner reaction-banner--ok";
      els.reactionTitle.textContent = r.title;
      els.reactionSub.textContent = r.sub;
      playSound("ok");
    } else {
      const r = pickOne(REACTIONS.ng);
      els.reactionBanner.className = "reaction-banner reaction-banner--ng";
      els.reactionTitle.textContent = r.title;
      els.reactionSub.textContent = r.sub;
      playSound("ng");
    }

    // ONLY NOW create and render the unprocessed answer image (qXX_ans.webp)
    els.answerImgWrap.innerHTML = "";
    if (q.answerImage) {
      const img = document.createElement("img");
      img.id = "answerImg";
      img.className = "answer-img";
      img.src = q.answerImage;
      img.alt = q.name + "さんのスタンプ画像";
      img.width = 176;
      img.height = 176;
      els.answerImgWrap.appendChild(img);
      els.answerImgWrap.hidden = false;
    } else {
      els.answerImgWrap.hidden = true;
    }

    els.answerKana.textContent = q.kana;
    els.answerName.textContent = q.name + " さん";

    const answeredCount = session.history.length;
    const correctCount = session.history.filter(function (h) { return h.isCorrect; }).length;
    const liveAcc = Math.round((correctCount / answeredCount) * 100);

    els.answerScoreRow.innerHTML = "";
    const p1 = document.createElement("span");
    p1.className = "score-pill score-pill--pts";
    const otetukiNote = (!isMem && isCorrect && otetukiCount > 0) ? "・" + otetukiCount + "回おてつき" : "";
    p1.textContent = isMem
      ? (isCorrect ? "正解（+" + points + "点）" : "思い出を記録しました")
      : (isCorrect ? "獲得：+" + points + "点（ヒント" + session.hintLevel + otetukiNote + "）" : "獲得：0点（ヒント3で不正解）");
    const p2 = document.createElement("span");
    p2.className = "score-pill";
    p2.textContent = "現在の正解率：" + liveAcc + "%（" + correctCount + "/" + answeredCount + "問）";
    els.answerScoreRow.appendChild(p1);
    els.answerScoreRow.appendChild(p2);

    // Record met member locally (no external transmission)
    recordMetMember(q);

    if (!isMem && q.revealNote) {
      els.answerRevealNote.textContent = q.revealNote;
      els.answerRevealBox.hidden = false;
    } else {
      els.answerRevealNote.textContent = "";
      els.answerRevealBox.hidden = true;
    }

    // 3-Stage Story Cards (automatically hides empty sections; memorial uses calm message box)
    if (isMem) {
      els.answerStoryCards.innerHTML = "";
      els.answerStoryCards.hidden = true;
      els.answerBioHeading.textContent = "思い出・追悼メッセージ";
      els.answerBio.textContent = q.memorialMessage || q.answerBio || "";
      els.answerBioBox.hidden = false;
    } else {
      const storyCount = renderStorySectionsInto(els.answerStoryCards, q);
      if (storyCount > 0) {
        els.answerStoryCards.hidden = false;
        els.answerBioBox.hidden = true;
      } else {
        els.answerStoryCards.hidden = true;
        els.answerBioHeading.textContent = "温かいミニ紹介";
        els.answerBio.textContent = q.answerBio || "";
        els.answerBioBox.hidden = false;
      }
    }

    const isLast = session.index + 1 >= session.questions.length;
    els.btnNextQuestion.textContent = isLast ? "結果発表を見る！ 🎉" : "次の問題へ →";

    els.answerCard.hidden = false;
    els.answerCard.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
  }

  function handleNextQuestion() {
    if (!session) return;
    if (session.index + 1 < session.questions.length) {
      session.index += 1;
      renderCurrentQuestion();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    } else {
      renderResultScreen();
    }
  }

  /* -------------------- Result Screen & LINE Copy -------------------- */
  function getRankTier(accuracyPct) {
    for (let i = 0; i < RANK_TIERS.length; i++) {
      if (accuracyPct >= RANK_TIERS[i].min) return RANK_TIERS[i];
    }
    return RANK_TIERS[RANK_TIERS.length - 1];
  }

  function buildShareText(diff, tier, accuracyPct, score100, correctCount, total, counts) {
    const emojiRow = session.history.map(function (h) {
      if (!h.isCorrect) return "⬜";
      if (h.hintLevel === 1) return "🏆";
      if (h.hintLevel === 2) return "🟢";
      return "🟡";
    }).join("");

    return [
      "🎉「この人だ〜れだ？ 10期生クイズ」結果発表！",
      "【難易度：" + diff.fullLabel + "】",
      "🏅 ランク：" + tier.rank + "【" + tier.title + "】",
      "✅ 正解率：" + accuracyPct + "%（" + correctCount + "/" + total + "問）",
      "💯 総合得点：" + score100 + "点 / 100点満点",
      "📊 内訳：ヒント1(" + counts.h1 + ") / ヒント2(" + counts.h2 + ") / ヒント3(" + counts.h3 + ") / 次回リベンジ(" + counts.ng + ")",
      emojiRow,
      "有明高専 機械工学科10期生のみなさんもぜひ挑戦してみてね！"
    ].join("\n");
  }

  function renderResultScreen() {
    showView("result");

    const diff = session.difficultyConfig || getDifficultyConfig(selectedDifficulty);
    const total = session.history.length;
    const correctCount = session.history.filter(function (h) { return h.isCorrect; }).length;
    const sumPoints = session.history.reduce(function (acc, h) { return acc + h.points; }, 0);
    const accuracyPct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const score100 = total > 0 ? Math.round(sumPoints / total) : 0;

    const counts = { h1: 0, h2: 0, h3: 0, ng: 0 };
    session.history.forEach(function (h) {
      if (!h.isCorrect) counts.ng += 1;
      else if (h.hintLevel === 1) counts.h1 += 1;
      else if (h.hintLevel === 2) counts.h2 += 1;
      else counts.h3 += 1;
    });

    const tier = getRankTier(accuracyPct);
    saveBestRecord(accuracyPct, score100);
    renderBestRecord();

    els.resultDifficultyBadge.className = "result-diff-badge result-diff-badge--" + diff.key;
    els.resultDifficultyBadge.textContent = "難易度：" + diff.fullLabel;
    els.rankBadge.className = "rank-badge rank-badge--" + tier.rank;
    els.rankBadge.textContent = tier.rank;
    els.resultTitle.textContent = tier.title;
    els.rankMessage.textContent = tier.message;

    els.resAccuracy.textContent = String(accuracyPct);
    els.resCorrectFraction.textContent = correctCount + " / " + total + " 問正解";
    els.resScore.textContent = String(score100);

    els.resBreakdown.innerHTML = "";
    [
      "ヒント1正解：" + counts.h1 + "問",
      "ヒント2正解：" + counts.h2 + "問",
      "ヒント3正解：" + counts.h3 + "問",
      "次回リベンジ：" + counts.ng + "問"
    ].forEach(function (txt) {
      const span = document.createElement("span");
      span.className = "bd-chip";
      span.textContent = txt;
      els.resBreakdown.appendChild(span);
    });

    const shareText = buildShareText(diff, tier, accuracyPct, score100, correctCount, total, counts);
    els.copyPreviewText.textContent = shareText;
    els.copyFeedback.hidden = true;

    // Render per-question review list with prominent ⭕/✕ badges & colored left border
    els.reviewList.innerHTML = "";
    session.history.forEach(function (h, i) {
      const q = h.question;
      const item = document.createElement("article");
      item.className = "review-item " + (
        q.isMemorial ? "review-item--memorial" : (h.isCorrect ? "review-item--ok" : "review-item--ng")
      );

      const head = document.createElement("div");
      head.className = "review-item-head";

      const mark = document.createElement("span");
      if (q.isMemorial) {
        mark.className = "review-mark review-mark--memorial";
        mark.textContent = "✿";
        mark.setAttribute("aria-label", "思い出");
      } else if (h.isCorrect) {
        mark.className = "review-mark review-mark--ok";
        mark.textContent = "⭕";
        mark.setAttribute("aria-label", "正解");
      } else {
        mark.className = "review-mark review-mark--ng";
        mark.textContent = "✕";
        mark.setAttribute("aria-label", "不正解");
      }
      head.appendChild(mark);

      if (q.answerImage) {
        const img = document.createElement("img");
        img.className = "review-thumb";
        img.src = q.answerImage;
        img.alt = q.name + "さん";
        img.loading = "lazy";
        head.appendChild(img);
      }

      const meta = document.createElement("div");
      meta.className = "review-meta";

      const badges = document.createElement("div");
      badges.className = "review-badges";

      const qnum = document.createElement("span");
      qnum.className = "review-qnum";
      qnum.textContent = "第" + (i + 1) + "問";

      const tag = document.createElement("span");
      if (q.isMemorial) {
        tag.className = "review-tag review-tag--memorial";
        tag.textContent = h.isCorrect ? "思い出正解（" + h.points + "点）" : "思い出を振り返り";
      } else if (h.isCorrect) {
        tag.className = "review-tag review-tag--ok";
        const otTxt = h.otetukiCount > 0 ? "（" + h.otetukiCount + "回おてつき）" : "";
        tag.textContent = "⭕ ヒント" + h.hintLevel + "で正解・" + h.points + "点" + otTxt;
      } else {
        tag.className = "review-tag review-tag--ng";
        tag.textContent = "✕ 不正解・0点";
      }

      badges.appendChild(qnum);
      badges.appendChild(tag);

      const nameEl = document.createElement("div");
      nameEl.className = "review-name";
      nameEl.textContent = q.name + " さん";

      const kanaEl = document.createElement("div");
      kanaEl.className = "review-kana";
      kanaEl.textContent = q.kana;

      meta.appendChild(badges);
      meta.appendChild(nameEl);
      meta.appendChild(kanaEl);

      head.appendChild(meta);
      item.appendChild(head);

      if (!q.isMemorial && q.revealNote) {
        const rev = document.createElement("p");
        rev.className = "review-reveal";
        rev.textContent = "💡 種明かし：" + q.revealNote;
        item.appendChild(rev);
      }

      const bio = document.createElement("p");
      bio.className = "review-bio";
      bio.textContent = q.isMemorial ? (q.memorialMessage || q.answerBio) : q.answerBio;
      item.appendChild(bio);

      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "review-open-btn";
      openBtn.textContent = q.isMemorial ? "🌸 思い出をくわしく見る →" : "📖 3段ストーリーをくわしく見る →";
      openBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        openStoryModal(q, { showReveal: true, triggerEl: openBtn });
      });
      item.appendChild(openBtn);

      item.classList.add("is-clickable");
      item.addEventListener("click", function () {
        openStoryModal(q, { showReveal: true, triggerEl: openBtn });
      });

      els.reviewList.appendChild(item);
    });

    if (tier.confetti !== "none") {
      playSound("fanfare");
      launchConfetti(tier.confetti);
    }
  }

  function copyResultToClipboard() {
    const text = els.copyPreviewText.textContent || "";
    const onSuccess = function () {
      els.copyFeedback.textContent = "✅ コピーしました！そのままLINEに貼り付けられます";
      els.copyFeedback.hidden = false;
    };
    const fallbackCopy = function () {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        onSuccess();
      } catch (_e) {
        els.copyFeedback.textContent = "下の「コピーされる文章を確認する」を開いて長押しコピーしてください。";
        els.copyFeedback.hidden = false;
      } finally {
        document.body.removeChild(ta);
      }
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(onSuccess).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  /* -------------------- 3段ストーリー詳細モーダル & 10期生ミニ図鑑 (v6) -------------------- */
  function openStoryModal(question, opts) {
    if (!question) return;
    const options = opts || {};
    const isMem = Boolean(question.isMemorial);
    modalTriggerEl = options.triggerEl || document.activeElement || null;

    els.storyModalHeaderTitle.textContent = isMem ? "🌸 大切な仲間の思い出" : "📖 仲間の3段ストーリー";

    // Load _ans.webp ONLY when the modal opens
    els.storyModalImgWrap.innerHTML = "";
    if (question.answerImage) {
      const img = document.createElement("img");
      img.id = "storyModalImg";
      img.className = "story-modal-img";
      img.src = question.answerImage;
      img.alt = question.name + "さんのスタンプ画像";
      img.width = 96;
      img.height = 96;
      els.storyModalImgWrap.appendChild(img);
      els.storyModalImgWrap.hidden = false;
    } else {
      els.storyModalImgWrap.hidden = true;
    }

    els.storyModalBadgeRow.innerHTML = "";
    const statusPill = document.createElement("span");
    if (isMem) {
      statusPill.className = "met-pill met-pill--memorial";
      statusPill.textContent = "🌸 思い出の仲間";
    } else if (metIds.has(question.id)) {
      statusPill.className = "met-pill met-pill--met";
      statusPill.textContent = "✓ クイズで出会い済み";
    } else {
      statusPill.className = "met-pill met-pill--unmet";
      statusPill.textContent = "まだクイズで未見";
    }
    els.storyModalBadgeRow.appendChild(statusPill);

    els.storyModalKana.textContent = question.kana || "";
    els.storyModalName.textContent = question.name + " さん";

    if (isMem) {
      els.storyModalCards.innerHTML = "";
      els.storyModalCards.hidden = true;
      els.storyModalMemorialText.textContent = question.memorialMessage || question.answerBio || "";
      els.storyModalMemorialBox.hidden = false;
      els.storyModalRevealBox.hidden = true;
    } else {
      els.storyModalMemorialBox.hidden = true;
      const cnt = renderStorySectionsInto(els.storyModalCards, question);
      if (cnt > 0) {
        els.storyModalCards.hidden = false;
      } else {
        els.storyModalCards.hidden = true;
        els.storyModalMemorialText.textContent = question.answerBio || "";
        els.storyModalMemorialBox.hidden = false;
      }

      if (options.showReveal && question.revealNote) {
        els.storyModalRevealNote.textContent = question.revealNote;
        els.storyModalRevealBox.hidden = false;
      } else {
        els.storyModalRevealNote.textContent = "";
        els.storyModalRevealBox.hidden = true;
      }
    }

    els.storyModal.hidden = false;
    document.body.classList.add("is-modal-open");
    if (els.btnStoryModalClose) {
      els.btnStoryModalClose.focus({ preventScroll: true });
    }
  }

  function closeStoryModal() {
    if (!els.storyModal || els.storyModal.hidden) return;
    els.storyModal.hidden = true;
    els.storyModalImgWrap.innerHTML = "";
    if (!els.confirmModal || els.confirmModal.hidden) {
      document.body.classList.remove("is-modal-open");
    }
    if (modalTriggerEl && typeof modalTriggerEl.focus === "function") {
      try {
        modalTriggerEl.focus({ preventScroll: true });
      } catch (_e) {}
    }
    modalTriggerEl = null;
  }

  function openConfirmModal(opts) {
    if (!els.confirmModal) return;
    confirmTriggerEl = opts.triggerEl || document.activeElement || null;
    confirmModalCallback = typeof opts.onConfirm === "function" ? opts.onConfirm : null;
    els.confirmModalTitle.textContent = opts.title || "ご確認ください";
    els.confirmModalMessage.textContent = opts.message || "";
    els.btnConfirmOk.textContent = opts.okLabel || "OK";
    els.btnConfirmOk.classList.toggle("confirm-modal-btn--danger", Boolean(opts.danger));
    els.confirmModal.hidden = false;
    document.body.classList.add("is-modal-open");
    if (els.btnConfirmCancel) {
      els.btnConfirmCancel.focus({ preventScroll: true });
    }
  }

  function closeConfirmModal() {
    if (!els.confirmModal || els.confirmModal.hidden) return;
    els.confirmModal.hidden = true;
    confirmModalCallback = null;
    if (!els.storyModal || els.storyModal.hidden) {
      document.body.classList.remove("is-modal-open");
    }
    if (confirmTriggerEl && typeof confirmTriggerEl.focus === "function") {
      try {
        confirmTriggerEl.focus({ preventScroll: true });
      } catch (_e) {}
    }
    confirmTriggerEl = null;
  }

  function getCatalogTeaser(q) {
    if (q.isMemorial) return q.memorialMessage || q.answerBio || "";
    const st = q.story || {};
    return st.now || st.career || st.school || q.answerBio || "";
  }

  function createCatalogCard(q) {
    const isMem = Boolean(q.isMemorial);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "catalog-card" + (isMem ? " catalog-card--memorial" : "");
    btn.dataset.memberId = q.id;

    if (q.answerImage) {
      const img = document.createElement("img");
      img.className = "catalog-card-thumb";
      img.src = q.answerImage;
      img.alt = q.name + "さん";
      img.loading = "lazy";
      img.width = 68;
      img.height = 68;
      btn.appendChild(img);
    }

    const body = document.createElement("div");
    body.className = "catalog-card-body";

    const top = document.createElement("div");
    top.className = "catalog-card-top";

    const nameEl = document.createElement("span");
    nameEl.className = "catalog-card-name";
    nameEl.textContent = q.name;
    top.appendChild(nameEl);

    const pill = document.createElement("span");
    if (isMem) {
      pill.className = "met-pill met-pill--memorial";
      pill.textContent = "思い出";
    } else if (metIds.has(q.id)) {
      pill.className = "met-pill met-pill--met";
      pill.textContent = "✓ 出会い済み";
    } else {
      pill.className = "met-pill met-pill--unmet";
      pill.textContent = "未見";
    }
    top.appendChild(pill);

    const kanaEl = document.createElement("div");
    kanaEl.className = "catalog-card-kana";
    kanaEl.textContent = q.kana || "";

    const teaser = document.createElement("p");
    teaser.className = "catalog-card-teaser";
    teaser.textContent = getCatalogTeaser(q);

    body.appendChild(top);
    body.appendChild(kanaEl);
    body.appendChild(teaser);

    const arrow = document.createElement("span");
    arrow.className = "catalog-card-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "›";

    btn.appendChild(body);
    btn.appendChild(arrow);

    btn.addEventListener("click", function () {
      openStoryModal(q, { showReveal: true, triggerEl: btn });
    });

    return btn;
  }

  function syncCatalogMetBadges() {
    Array.from(els.catalogGrid.querySelectorAll(".catalog-card")).forEach(function (card) {
      const id = card.dataset.memberId;
      const pill = card.querySelector(".met-pill");
      if (!pill || card.classList.contains("catalog-card--memorial")) return;
      if (metIds.has(id)) {
        pill.className = "met-pill met-pill--met";
        pill.textContent = "✓ 出会い済み";
      } else {
        pill.className = "met-pill met-pill--unmet";
        pill.textContent = "未見";
      }
    });
  }

  function buildCatalogCardsIfNeeded(datasetOverride) {
    if (Array.isArray(datasetOverride)) {
      catalogDatasetOverride = datasetOverride;
    }
    const src = Array.isArray(catalogDatasetOverride) ? catalogDatasetOverride : ALL_QUESTIONS;

    const regularMembers = src
      .filter(function (q) { return !q.isMemorial; })
      .sort(function (a, b) { return (a.kana || "").localeCompare(b.kana || "", "ja"); });
    const memorialMembers = src
      .filter(function (q) { return Boolean(q.isMemorial); })
      .sort(function (a, b) { return (a.kana || "").localeCompare(b.kana || "", "ja"); });

    els.catalogGrid.innerHTML = "";
    regularMembers.forEach(function (q) {
      const card = createCatalogCard(q);
      const st = q.story || {};
      card.dataset.kanaRow = getKanaRow(q.kana);
      card.dataset.searchHay = [q.name, q.kana, st.school, st.career, st.now, q.answerBio]
        .join(" ")
        .normalize("NFKC")
        .toLowerCase()
        .replace(/\s+/g, "");
      els.catalogGrid.appendChild(card);
    });

    els.catalogMemorialGrid.innerHTML = "";
    if (memorialMembers.length > 0) {
      memorialMembers.forEach(function (q) {
        els.catalogMemorialGrid.appendChild(createCatalogCard(q));
      });
      els.catalogMemorialSection.hidden = false;
    } else {
      els.catalogMemorialSection.hidden = true;
    }
  }

  function applyCatalogFilter() {
    updateMetProgressUI();
    syncCatalogMetBadges();

    const normQuery = catalogState.query.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
    if (els.btnCatalogClearSearch) {
      els.btnCatalogClearSearch.hidden = !catalogState.query.trim();
    }

    const cards = Array.from(els.catalogGrid.querySelectorAll(".catalog-card"));
    let visibleCount = 0;
    cards.forEach(function (card) {
      const id = card.dataset.memberId;
      let match = true;
      if (catalogState.status === "met" && !metIds.has(id)) match = false;
      if (catalogState.status === "unmet" && metIds.has(id)) match = false;
      if (match && catalogState.row !== "all" && card.dataset.kanaRow !== catalogState.row) match = false;
      if (match && normQuery && (card.dataset.searchHay || "").indexOf(normQuery) < 0) match = false;
      card.hidden = !match;
      if (match) visibleCount += 1;
    });

    els.catalogEmptyState.hidden = visibleCount > 0;
    els.catalogResultCount.textContent =
      visibleCount === cards.length
        ? "全 " + cards.length + " 名を50音順で表示中"
        : visibleCount + " / " + cards.length + " 名を表示中";
  }

  function renderCatalogList(datasetOverride) {
    if (Array.isArray(datasetOverride) || els.catalogGrid.children.length === 0) {
      buildCatalogCardsIfNeeded(datasetOverride);
    }
    applyCatalogFilter();
  }

  function openCatalogView(datasetOverride) {
    catalogDatasetOverride = Array.isArray(datasetOverride) ? datasetOverride : null;
    catalogState = { query: "", status: "all", row: "all" };
    if (els.catalogSearchInput) els.catalogSearchInput.value = "";
    if (els.resetMetFeedback) els.resetMetFeedback.hidden = true;
    Array.from(els.catalogStatusTabs.querySelectorAll(".filter-chip")).forEach(function (b) {
      const active = b.dataset.status === "all";
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    Array.from(els.catalogRowTabs.querySelectorAll(".filter-chip")).forEach(function (b) {
      const active = b.dataset.row === "all";
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    showView("catalog");
    buildCatalogCardsIfNeeded(catalogDatasetOverride);
    applyCatalogFilter();
  }

  /* -------------------- Event Wiring & Init -------------------- */
  function bindEvents() {
    els.btnSoundToggle.addEventListener("click", function () {
      soundEnabled = !soundEnabled;
      safeStorageSet(SOUND_KEY, soundEnabled ? "on" : "off");
      updateSoundUI();
      if (soundEnabled) playSound("hint");
    });

    els.btnHomeLogo.addEventListener("click", function () {
      if (!els.viewStart.hidden) return;
      if (session && !els.viewQuiz.hidden && session.history.length > 0 && session.history.length < session.questions.length) {
        openConfirmModal({
          title: "スタート画面にもどりますか？",
          message: "クイズの途中です。現在の問題を終了してスタート画面にもどります。",
          okLabel: "スタートにもどる",
          danger: false,
          triggerEl: els.btnHomeLogo,
          onConfirm: function () {
            showView("start");
          }
        });
        return;
      }
      showView("start");
    });

    els.diffBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const nextKey = btn.dataset.difficulty;
        if (!DIFFICULTIES[nextKey]) return;
        selectedDifficulty = nextKey;
        safeStorageSet(DIFF_KEY, selectedDifficulty);
        syncDifficultyButtons();
      });
    });

    els.countBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        selectedCount = btn.dataset.count || "10";
        els.countBtns.forEach(function (b) {
          const sel = b === btn;
          b.classList.toggle("is-selected", sel);
          b.setAttribute("aria-pressed", String(sel));
        });
      });
    });

    els.chkPreferUnmet.addEventListener("change", function () {
      preferUnmet = els.chkPreferUnmet.checked;
      safeStorageSet(PREFER_UNMET_KEY, preferUnmet ? "on" : "off");
    });

    els.chkIncludeMemorial.addEventListener("change", function () {
      includeMemorial = els.chkIncludeMemorial.checked;
      updateAllCountLabel(ALL_QUESTIONS);
      updateMetProgressUI();
    });

    els.btnStartQuiz.addEventListener("click", startQuiz);
    els.btnOpenCatalog.addEventListener("click", function () { openCatalogView(); });
    els.btnResultOpenCatalog.addEventListener("click", function () { openCatalogView(); });
    els.btnCatalogBack.addEventListener("click", function () { showView("start"); });
    els.btnNextHint.addEventListener("click", handleUnlockNextHint);
    els.btnNextQuestion.addEventListener("click", handleNextQuestion);
    els.btnCopyResult.addEventListener("click", copyResultToClipboard);
    els.btnPlayAgain.addEventListener("click", startQuiz);
    els.btnBackToStart.addEventListener("click", function () {
      showView("start");
    });

    // Catalog search & filter events
    els.catalogSearchInput.addEventListener("input", function () {
      catalogState.query = els.catalogSearchInput.value || "";
      renderCatalogList();
    });

    els.btnCatalogClearSearch.addEventListener("click", function () {
      els.catalogSearchInput.value = "";
      catalogState.query = "";
      renderCatalogList();
      els.catalogSearchInput.focus();
    });

    els.catalogStatusTabs.addEventListener("click", function (ev) {
      const btn = ev.target.closest(".filter-chip");
      if (!btn || !btn.dataset.status) return;
      catalogState.status = btn.dataset.status;
      Array.from(els.catalogStatusTabs.querySelectorAll(".filter-chip")).forEach(function (b) {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderCatalogList();
    });

    els.catalogRowTabs.addEventListener("click", function (ev) {
      const btn = ev.target.closest(".filter-chip");
      if (!btn || !btn.dataset.row) return;
      catalogState.row = btn.dataset.row;
      Array.from(els.catalogRowTabs.querySelectorAll(".filter-chip")).forEach(function (b) {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderCatalogList();
    });

    els.btnResetMetRecords.addEventListener("click", function () {
      openConfirmModal({
        title: "出会った記録をリセットしますか？",
        message: "この端末に保存されている「出会った仲間」の記録を 0 人にもどします。",
        okLabel: "リセットする",
        danger: true,
        triggerEl: els.btnResetMetRecords,
        onConfirm: function () {
          metIds = new Set();
          safeStorageRemove(MET_KEY);
          updateMetProgressUI();
          renderCatalogList();
          els.resetMetFeedback.textContent = "✅ 出会った記録をリセットしました（0 / " + ALL_QUESTIONS.length + " 人）";
          els.resetMetFeedback.hidden = false;
        }
      });
    });

    // Custom confirmation modal events (Cancel, OK, Backdrop tap, Escape key)
    els.btnConfirmCancel.addEventListener("click", closeConfirmModal);
    els.btnConfirmOk.addEventListener("click", function () {
      const cb = confirmModalCallback;
      closeConfirmModal();
      if (cb) cb();
    });
    els.confirmModal.addEventListener("click", function (ev) {
      if (ev.target === els.confirmModal) {
        closeConfirmModal();
      }
    });

    // Story detail modal close triggers (Top button, Bottom button, Backdrop tap, Escape key)
    els.btnStoryModalClose.addEventListener("click", closeStoryModal);
    els.btnStoryModalCloseBottom.addEventListener("click", closeStoryModal);
    els.storyModal.addEventListener("click", function (ev) {
      if (ev.target === els.storyModal) {
        closeStoryModal();
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Escape") return;
      if (els.confirmModal && !els.confirmModal.hidden) {
        closeConfirmModal();
        return;
      }
      if (els.storyModal && !els.storyModal.hidden) {
        closeStoryModal();
      }
    });
  }

  function registerServiceWorker() {
    try {
      if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
        navigator.serviceWorker.register("./sw.js").catch(function () {});
      }
    } catch (_e) {
      // Ignore SW errors inside sandboxed embeds
    }
  }

  function init() {
    // Sound defaults strictly to OFF unless previously enabled by user
    soundEnabled = safeStorageGet(SOUND_KEY) === "on";
    const savedDiff = safeStorageGet(DIFF_KEY);
    selectedDifficulty = DIFFICULTIES[savedDiff] ? savedDiff : "normal";
    const savedPreferUnmet = safeStorageGet(PREFER_UNMET_KEY);
    // Default ON unless explicitly turned off by user
    preferUnmet = savedPreferUnmet === null ? true : savedPreferUnmet === "on";
    els.chkPreferUnmet.checked = preferUnmet;

    metIds = loadMetIds();

    updateSoundUI();
    syncDifficultyButtons();
    syncMemorialToggleVisibility(ALL_QUESTIONS);
    updateMetProgressUI();
    renderBestRecord();
    bindEvents();
    registerServiceWorker();
  }

  // Expose pure helpers for automated verification (does not alter gameplay)
  window.__M10_QUIZ_TEST_API__ = {
    getSession: function () { return session; },
    getDifficultyConfig: getDifficultyConfig,
    resolveHintImage: resolveHintImage,
    buildChoices: buildChoices,
    buildMissFeedbackMessage: buildMissFeedbackMessage,
    syncMemorialToggleVisibility: syncMemorialToggleVisibility,
    getRankTier: getRankTier,
    getMetIds: function () { return Array.from(metIds); },
    selectSessionQuestions: selectSessionQuestions,
    openCatalogWithDataset: function (ds) { openCatalogView(ds); },
    startCustomSession: function (questionsArr, diffKey) {
      const diff = getDifficultyConfig(diffKey || selectedDifficulty);
      session = {
        difficulty: diff.key,
        difficultyConfig: diff,
        questions: questionsArr,
        index: 0,
        hintLevel: 1,
        answered: false,
        isTransitioning: false,
        wrongChoices: new Set(),
        lastWrongName: "",
        otetukiCount: 0,
        missFeedback: "",
        freshHintLevel: 0,
        currentChoices: [],
        history: []
      };
      els.quizDifficultyBadge.className = "diff-pill diff-pill--" + diff.key;
      els.quizDifficultyBadge.textContent = diff.fullLabel;
      showView("quiz");
      renderCurrentQuestion();
    }
  };

  init();
})();

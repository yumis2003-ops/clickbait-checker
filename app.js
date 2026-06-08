/**
 * Headline Analyzer - Clickbait Checker Application
 * 
 * Note: specific portal service names are entirely excluded from code and content.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ==========================================================================
  // 1. Initial Setup & State
  // ==========================================================================
  let history = JSON.parse(localStorage.getItem('headline_history')) || [];
  let apiKey = localStorage.getItem('gemini_api_key') || '';
  
  // DOM Elements
  const themeToggle = document.getElementById('theme-toggle');
  const themeIcon = document.getElementById('theme-icon');
  const headerDate = document.getElementById('header-date');
  const headlineInput = document.getElementById('headline-input');
  const charCurrent = document.getElementById('char-current');
  const clearBtn = document.getElementById('clear-btn');
  const analyzeBtn = document.getElementById('analyze-btn');
  const loadingSpinner = document.getElementById('loading-spinner');
  
  const resultCard = document.getElementById('result-card');
  const analysisTime = document.getElementById('analysis-time');
  const scoreVal = document.getElementById('score-val');
  const scoreProgress = document.getElementById('score-progress');
  const verdictTag = document.getElementById('verdict-tag');
  const verdictTitle = document.getElementById('verdict-title');
  const verdictDesc = document.getElementById('verdict-desc');
  
  const metricExaggerationVal = document.getElementById('metric-exaggeration-val');
  const metricExaggerationBar = document.getElementById('metric-exaggeration-bar');
  const metricSensationalismVal = document.getElementById('metric-sensationalism-val');
  const metricSensationalismBar = document.getElementById('metric-sensationalism-bar');
  const metricGapVal = document.getElementById('metric-gap-val');
  const metricGapBar = document.getElementById('metric-gap-bar');
  const metricPunctuationVal = document.getElementById('metric-punctuation-val');
  const metricPunctuationBar = document.getElementById('metric-punctuation-bar');
  
  const rewriteOriginal = document.getElementById('rewrite-original');
  const rewriteSuggested = document.getElementById('rewrite-suggested');
  const rewriteExplanation = document.getElementById('rewrite-explanation');
  const copySuggestedBtn = document.getElementById('copy-suggested-btn');
  const detectedKeywords = document.getElementById('detected-keywords');
  
  const engineModes = document.getElementsByName('engine-mode');
  const apiKeyContainer = document.getElementById('api-key-container');
  const apiKeyInput = document.getElementById('api-key-input');
  const toggleKeyVisibility = document.getElementById('toggle-key-visibility');
  const saveKeyBtn = document.getElementById('save-key-btn');
  
  const historyListElement = document.getElementById('history-list-element');
  const clearHistoryBtn = document.getElementById('clear-history-btn');
  const toastContainer = document.getElementById('toast-container');
  
  // Set Current Date in Header
  updateHeaderDate();
  
  // Load API Key
  if (apiKey) {
    apiKeyInput.value = apiKey;
  }
  
  // Initialize Lucide Icons
  if (window.lucide) {
    window.lucide.createIcons();
  }
  
  // Set Theme
  initTheme();
  
  // Render History on load
  renderHistory();

  // ==========================================================================
  // 2. Keyword Lists for Local Parsing
  // ==========================================================================
  const clickbaitKeywords = {
    exaggeration: [
      { word: 'ヤバすぎる', weight: 25 },
      { word: 'ヤバい', weight: 15 },
      { word: '衝撃の', weight: 20 },
      { word: '驚愕', weight: 25 },
      { word: '激震', weight: 20 },
      { word: '世界が', weight: 20 },
      { word: '全米が', weight: 25 },
      { word: '大炎上', weight: 20 },
      { word: '大炎上', weight: 20 },
      { word: '大絶賛', weight: 15 },
      { word: '絶賛', weight: 10 },
      { word: '電撃', weight: 15 },
      { word: '緊急', weight: 15 },
      { word: '史上初', weight: 20 },
      { word: 'ついに', weight: 10 },
      { word: '大暴露', weight: 25 },
      { word: '裏事情', weight: 20 },
      { word: '誰も知らない', weight: 20 }
    ],
    sensationalism: [
      { word: '涙腺崩壊', weight: 25 },
      { word: '号泣', weight: 20 },
      { word: '怒り爆発', weight: 25 },
      { word: 'ゾッとする', weight: 20 },
      { word: '恐怖の', weight: 15 },
      { word: '嘘だろ', weight: 25 },
      { word: '【悲報】', weight: 30 },
      { word: '【朗報】', weight: 20 },
      { word: '【衝撃】', weight: 30 },
      { word: '【悲報', weight: 25 },
      { word: '【朗報', weight: 15 },
      { word: '【衝撃', weight: 25 },
      { word: '閲覧注意', weight: 30 },
      { word: '拡散希望', weight: 20 },
      { word: '悲しすぎる', weight: 15 },
      { word: 'マジで', weight: 10 },
      { word: '本当にやばい', weight: 20 }
    ],
    gap: [
      { word: 'した結果', weight: 25 },
      { word: 'の正体とは', weight: 30 },
      { word: '正体は', weight: 20 },
      { word: '理由がやばい', weight: 25 },
      { word: 'まさかの展開', weight: 25 },
      { word: '驚きの理由', weight: 25 },
      { word: 'その理由とは', weight: 25 },
      { word: '方法とは', weight: 20 },
      { word: 'その驚きの内容', weight: 25 },
      { word: '真相とは', weight: 25 },
      { word: '意外な結末', weight: 20 }
    ]
  };

  const punctuationList = [
    { pattern: /[！？!\?]{2,}/g, score: 30, desc: '感嘆符・疑問符の多用' },
    { pattern: /[！？!\?]/g, score: 10, desc: '感嘆符・疑問符' },
    { pattern: /【[^】]+】/g, score: 25, desc: '隅付き括弧による強調' },
    { pattern: /「[^」]+」/g, score: 5, desc: '括弧引用' },
    { pattern: /…{2,}/g, score: 15, desc: '三点リーダによる余韻' },
    { pattern: /…/g, score: 5, desc: '三点リーダ' },
    { pattern: /[wWｗＷ]/g, score: 10, desc: 'ネットスラング記号' }
  ];

  // ==========================================================================
  // 3. Event Listeners & Input Control
  // ==========================================================================
  
  // Headline input character count
  headlineInput.addEventListener('input', () => {
    const len = headlineInput.value.length;
    charCurrent.textContent = len;
  });

  // Clear Input
  clearBtn.addEventListener('click', () => {
    headlineInput.value = '';
    charCurrent.textContent = '0';
    resultCard.classList.add('hidden');
    showToast('入力内容をクリアしました。', 'info');
  });

  // Mode changes
  engineModes.forEach(radio => {
    radio.addEventListener('change', (e) => {
      if (e.target.value === 'gemini') {
        apiKeyContainer.classList.remove('hidden');
      } else {
        apiKeyContainer.classList.add('hidden');
      }
    });
  });

  // Save API Key
  saveKeyBtn.addEventListener('click', () => {
    const val = apiKeyInput.value.trim();
    if (!val) {
      localStorage.removeItem('gemini_api_key');
      apiKey = '';
      showToast('APIキーを削除しました。高速ローカルモードで動作します。', 'warning');
    } else {
      localStorage.setItem('gemini_api_key', val);
      apiKey = val;
      showToast('APIキーを保存しました。高精度AIモードが利用可能です。', 'success');
    }
  });

  // Toggle API Key visibility
  toggleKeyVisibility.addEventListener('click', () => {
    const type = apiKeyInput.getAttribute('type') === 'password' ? 'text' : 'password';
    apiKeyInput.setAttribute('type', type);
    
    // Icon update
    const icon = toggleKeyVisibility.querySelector('i');
    if (type === 'text') {
      icon.setAttribute('data-lucide', 'eye-off');
    } else {
      icon.setAttribute('data-lucide', 'eye');
    }
    if (window.lucide) window.lucide.createIcons();
  });

  // Analyze Button click
  analyzeBtn.addEventListener('click', () => {
    const text = headlineInput.value.trim();
    if (!text) {
      showToast('見出しを入力してください。', 'warning');
      headlineInput.focus();
      return;
    }
    
    const selectedMode = document.querySelector('input[name="engine-mode"]:checked').value;
    runAnalysis(text, selectedMode);
  });

  // Copy Rewritten Headline
  copySuggestedBtn.addEventListener('click', () => {
    const text = rewriteSuggested.textContent;
    if (text && text !== 'リライト案がここに生成されます。') {
      navigator.clipboard.writeText(text)
        .then(() => showToast('リライト見出しをコピーしました！', 'success'))
        .catch(() => showToast('コピーに失敗しました。', 'error'));
    }
  });

  // Clear History
  clearHistoryBtn.addEventListener('click', () => {
    if (confirm('解析履歴をすべて削除しますか？')) {
      history = [];
      localStorage.removeItem('headline_history');
      renderHistory();
      showToast('履歴を削除しました。', 'success');
    }
  });

  // Theme Toggle click
  themeToggle.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('portal_theme', newTheme);
    updateThemeIcon(newTheme);
  });

  // ==========================================================================
  // 4. Analysis Logic (Local & Remote API)
  // ==========================================================================
  
  async function runAnalysis(headline, mode) {
    // Show Loading
    resultCard.classList.add('hidden');
    loadingSpinner.classList.remove('hidden');
    analyzeBtn.disabled = true;
    
    try {
      let result;
      if (mode === 'gemini') {
        if (!apiKey) {
          throw new Error('APIキーが保存されていません。判定モード設定でキーを入力して保存してください。');
        }
        result = await analyzeWithGemini(headline, apiKey);
      } else {
        // Fast Local analysis
        result = await analyzeLocally(headline);
      }
      
      // Update UI with result
      displayResults(headline, result);
      
      // Save to History
      saveToHistory(headline, result);
      
    } catch (error) {
      console.error(error);
      showToast(error.message || 'エラーが発生しました。', 'error');
    } finally {
      loadingSpinner.classList.add('hidden');
      analyzeBtn.disabled = false;
    }
  }

  /**
   * Run local matching engine for fast rule-based feedback
   */
  function analyzeLocally(headline) {
    return new Promise((resolve) => {
      // Artifically delay slightly for realistic feel
      setTimeout(() => {
        let scoreExaggeration = 0;
        let scoreSensationalism = 0;
        let scoreGap = 0;
        let scorePunctuation = 0;
        
        const detectedKeys = [];
        
        // 1. Exaggeration analysis
        clickbaitKeywords.exaggeration.forEach(item => {
          if (headline.includes(item.word)) {
            scoreExaggeration += item.weight;
            detectedKeys.push(item.word);
          }
        });
        scoreExaggeration = Math.min(scoreExaggeration, 100);

        // 2. Sensationalism analysis
        clickbaitKeywords.sensationalism.forEach(item => {
          if (headline.includes(item.word)) {
            scoreSensationalism += item.weight;
            detectedKeys.push(item.word);
          }
        });
        scoreSensationalism = Math.min(scoreSensationalism, 100);

        // 3. Clickbait Gap analysis
        clickbaitKeywords.gap.forEach(item => {
          if (headline.includes(item.word)) {
            scoreGap += item.weight;
            detectedKeys.push(item.word);
          }
        });
        scoreGap = Math.min(scoreGap, 100);

        // 4. Punctuation analysis
        let punctuationCount = 0;
        punctuationList.forEach(item => {
          const matches = headline.match(item.pattern);
          if (matches) {
            punctuationCount += matches.length * item.score;
            // Add custom tags for certain groups if matched
            if (item.desc === '隅付き括弧による強調' && !detectedKeys.includes('【】')) {
              detectedKeys.push('【】(飾り枠)');
            }
          }
        });
        scorePunctuation = Math.min(punctuationCount, 100);

        // 5. Total Score calculation
        const totalScore = Math.round(
          (scoreExaggeration * 0.35) + 
          (scoreSensationalism * 0.3) + 
          (scoreGap * 0.25) + 
          (scorePunctuation * 0.1)
        );

        // Verdict determination
        let verdict = { tag: '安全', title: '客観的な見出しです', desc: 'この見出しには極端な誇張や感情的アピールは見られません。読者に対して事実を冷静に伝える適切な表現です。' };
        if (totalScore > 30 && totalScore <= 60) {
          verdict = { tag: '注意', title: 'やや誇張表現が含まれます', desc: '読者の興味を引くための誇張語や、やや不確定なニュアンスの強調が含まれています。ニュースとしての客観性は低めです。' };
        } else if (totalScore > 60) {
          verdict = { tag: '警告', title: '強い「釣り見出し」の疑いがあります', desc: '注意を強く引くための記号、結論を不当に隠す表現、感情を大きく煽る言葉が集中して使われています。読者に事実誤認を与えるリスクが高い見出しです。' };
        }

        // Generate Rewrite (Local Parser rule base)
        const rewritten = generateLocalRewrite(headline);

        resolve({
          score: totalScore,
          verdictTitle: verdict.title,
          verdictDesc: verdict.desc,
          metrics: {
            exaggeration: scoreExaggeration,
            sensationalism: scoreSensationalism,
            gap: scoreGap,
            punctuation: scorePunctuation
          },
          suggestedHeadline: rewritten.headline,
          rewriteExplanation: rewritten.explanation,
          detectedKeywords: detectedKeys
        });
      }, 800);
    });
  }

  /**
   * Remove clickbait tags & sensational keywords locally
   */
  function generateLocalRewrite(original) {
    let text = original;
    
    // Remove brackets with content like 【超悲報】 or 【衝撃】
    text = text.replace(/【[^】]+】/g, '');
    text = text.replace(/\[[^\]]+\]/g, '');
    
    // Remove sensational keywords
    const removeWords = [
      'ヤバすぎる', 'ヤバい', '衝撃の', '驚愕', '激震', '裏事情', 
      '大炎上', '大絶賛', '電撃', '緊急', '史上初', 'ついに', 
      '涙腺崩壊', '号泣', '怒り爆発', 'ゾッとする', '恐怖の', 
      '嘘だろ', '閲覧注意', '拡散希望', '悲しすぎる', 'マジで', 
      '本当にやばい', '誰も知らない'
    ];
    
    removeWords.forEach(word => {
      // Use RegExp with global ignore-case just in case
      const regex = new RegExp(word, 'gi');
      text = text.replace(regex, '');
    });
    
    // Replace clickbait endings with normal endings
    // e.g. "その正体とは" -> "の実態"
    text = text.replace(/の正体とは|の正体は|その理由とは|驚きの理由/g, 'の詳細');
    text = text.replace(/した結果……?|した結果…/g, 'した内容');
    
    // Remove dangling punctuation
    text = text.replace(/[！？!\?…]+$/g, '');
    text = text.replace(/[！？!\?…]/g, '。');
    
    // General cleanup
    text = text.trim();
    if (text.endsWith('。') && text.length > 5) {
      text = text.slice(0, -1);
    }
    
    // Ensure first character isn't a symbol
    text = text.replace(/^[^a-zA-Z0-9ぁ-んァ-ヶ亜-熙]+/, '');

    // Add fallback in case too much is stripped out
    if (text.length < 5) {
      text = original.length > 25 ? original.substring(0, 25) + '...' : original;
    }

    return {
      headline: text + 'についての詳細と報道',
      explanation: '飾り括弧（【】等）や「ヤバすぎる」等の誇張語を削除し、内容を客観的な説明文へと簡略化しました。'
    };
  }

  /**
   * Gemini API client-side call
   */
  async function analyzeWithGemini(headline, apiKey) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    
    const prompt = `あなたはニュース見出しの誇張度合いや釣り度合いを判定する専門AIです。
以下の見出しを客観的・多角的に分析し、必ず指定のJSON形式で出力してください。

見出し: "${headline}"

出力形式は必ず以下のプロパティを含むJSONオブジェクトのみとしてください。JSON記法として正しくパースできるようにし、余計な説明文やmarkdownの\`\`\`jsonのような囲みは一切含めずに返してください。

{
  "score": 総合釣り度（0から100の数値）,
  "verdictTitle": 総合評価の結論タイトル（例：「誇張表現が目立ちます」「極めて客観的な見出しです」など）,
  "verdictDesc": 総合評価の詳細な解説（100〜150文字程度。なぜそのスコアになったかを論理的に説明）,
  "metrics": {
    "exaggeration": 誇張度（0から100の数値）,
    "sensationalism": 感情煽り度（0から100の数値）,
    "gap": 情報隠蔽度（0から100の数値）,
    "punctuation": 記号・誇張符度（0から100の数値）
  },
  "suggestedHeadline": 「釣り」や「感情煽り」を完全に排除し、ニュースバリューに基づいた客観的かつ真実のみを表現した新しいニュース見出し（35文字前後。元のニュースの主要情報を失わないよう工夫すること）,
  "rewriteExplanation": リライトにおける改善ポイントの解説（50文字以内）,
  "detectedKeywords": [検出された「釣り」を助長する要注意キーワードやフレーズの文字列配列。見出しないに含まれる特定の言葉を抜き出してください]
}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const errMsg = errData.error?.message || `HTTPステータス: ${response.status}`;
      throw new Error(`Gemini APIエラー: ${errMsg}`);
    }

    const data = await response.json();
    
    try {
      const responseText = data.contents[0].parts[0].text.trim();
      return JSON.parse(responseText);
    } catch (e) {
      console.error('JSON parsing error of API response:', e);
      throw new Error('AIのレスポンスデータを正しく処理できませんでした。再度お試しください。');
    }
  }

  // ==========================================================================
  // 5. UI Manipulation & Presentation
  // ==========================================================================
  
  function displayResults(originalHeadline, data) {
    // Show target elements
    resultCard.classList.remove('hidden');
    
    // Set Timestamp
    const now = new Date();
    analysisTime.textContent = `分析日時: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`;
    
    // Animate Score Gauge
    const score = data.score || 0;
    animateScoreGauge(score);
    
    // Update Verdict Badge & Styling
    updateVerdictStyling(score, data.verdictTitle, data.verdictDesc);
    
    // Detail Metrics update
    updateDetailMetric('exaggeration', data.metrics?.exaggeration || 0);
    updateDetailMetric('sensationalism', data.metrics?.sensationalism || 0);
    updateDetailMetric('gap', data.metrics?.gap || 0);
    updateDetailMetric('punctuation', data.metrics?.punctuation || 0);
    
    // Rewrite suggestion
    rewriteOriginal.textContent = originalHeadline;
    rewriteSuggested.textContent = data.suggestedHeadline || '判定に失敗しました。';
    rewriteExplanation.textContent = data.rewriteExplanation || '不要な誇張表現を取り除きました。';
    
    // Render Detected Keywords
    detectedKeywords.innerHTML = '';
    const keywords = data.detectedKeywords || [];
    if (keywords.length > 0) {
      keywords.forEach(kw => {
        const tag = document.createElement('span');
        tag.className = 'keyword-tag';
        tag.textContent = kw;
        detectedKeywords.appendChild(tag);
      });
    } else {
      detectedKeywords.innerHTML = '<span class="no-keywords">要注意表現は検出されませんでした</span>';
    }
    
    // Smooth scroll to results
    resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function animateScoreGauge(targetScore) {
    let current = 0;
    const duration = 1000; // 1s
    const stepTime = 16; // ~60fps
    const totalSteps = duration / stepTime;
    const stepIncrement = targetScore / totalSteps;
    
    const r = 54;
    const circumference = 2 * Math.PI * r; // ~339.29
    
    // Set Gauge color class based on score
    let color = 'var(--color-safe)';
    if (targetScore > 30 && targetScore <= 60) {
      color = 'var(--color-caution)';
    } else if (targetScore > 60) {
      color = 'var(--color-danger)';
    }
    scoreProgress.style.stroke = color;
    scoreVal.style.color = color;
    
    const timer = setInterval(() => {
      current += stepIncrement;
      if (current >= targetScore) {
        current = targetScore;
        clearInterval(timer);
      }
      
      const rounded = Math.round(current);
      scoreVal.textContent = rounded;
      
      // Update SVG Stroke Offset
      const offset = circumference - (current / 100) * circumference;
      scoreProgress.style.strokeDashoffset = offset;
    }, stepTime);
  }

  function updateVerdictStyling(score, title, desc) {
    verdictTitle.textContent = title;
    verdictDesc.textContent = desc;
    
    verdictTag.className = 'verdict-badge';
    
    if (score <= 30) {
      verdictTag.textContent = '安全';
      verdictTag.style.backgroundColor = 'var(--color-safe)';
    } else if (score <= 60) {
      verdictTag.textContent = '注意';
      verdictTag.style.backgroundColor = 'var(--color-caution)';
    } else {
      verdictTag.textContent = '警告';
      verdictTag.style.backgroundColor = 'var(--color-danger)';
    }
  }

  function updateDetailMetric(name, value) {
    const valEl = document.getElementById(`metric-${name}-val`);
    const barEl = document.getElementById(`metric-${name}-bar`);
    
    valEl.textContent = `${value}%`;
    barEl.style.width = `${value}%`;
    
    // Bar color tuning based on value
    if (value > 60) {
      barEl.style.backgroundColor = 'var(--color-danger)';
    } else if (value > 30) {
      barEl.style.backgroundColor = 'var(--color-caution)';
    } else {
      barEl.style.backgroundColor = 'var(--primary-color)';
    }
  }

  // ==========================================================================
  // 6. History Management
  // ==========================================================================
  
  function saveToHistory(headline, result) {
    // Check if it already exists to avoid duplication
    const index = history.findIndex(item => item.headline === headline);
    if (index > -1) {
      history.splice(index, 1); // Remove old record
    }
    
    // Insert at front
    history.unshift({
      id: Date.now(),
      headline: headline,
      score: result.score,
      date: new Date().toLocaleDateString('ja-JP', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
      resultData: result
    });
    
    // Cap history
    if (history.length > 20) {
      history.pop();
    }
    
    localStorage.setItem('headline_history', JSON.stringify(history));
    renderHistory();
  }

  function renderHistory() {
    historyListElement.innerHTML = '';
    
    if (history.length === 0) {
      historyListElement.innerHTML = '<li class="history-empty">履歴がありません</li>';
      return;
    }
    
    history.forEach(item => {
      const li = document.createElement('li');
      li.className = 'history-item';
      
      let badgeColor = 'var(--color-safe)';
      if (item.score > 30 && item.score <= 60) badgeColor = 'var(--color-caution)';
      else if (item.score > 60) badgeColor = 'var(--color-danger)';
      
      li.innerHTML = `
        <div class="history-info">
          <div class="history-headline" title="${item.headline}">${escapeHtml(item.headline)}</div>
          <div class="history-date">${item.date}</div>
        </div>
        <span class="history-score-badge" style="background-color: ${badgeColor}">${item.score}%</span>
      `;
      
      // Load selected history item
      li.addEventListener('click', () => {
        headlineInput.value = item.headline;
        charCurrent.textContent = item.headline.length;
        displayResults(item.headline, item.resultData);
        showToast('履歴から見出しを読み込みました。', 'info');
      });
      
      historyListElement.appendChild(li);
    });
  }

  // ==========================================================================
  // 7. Utility Functions
  // ==========================================================================
  
  function updateHeaderDate() {
    const days = ['日', '月', '火', '水', '木', '金', '土'];
    const now = new Date();
    const formatted = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日(${days[now.getDay()]})`;
    headerDate.textContent = formatted;
  }
  
  function initTheme() {
    const savedTheme = localStorage.getItem('portal_theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
  }
  
  function updateThemeIcon(theme) {
    if (theme === 'dark') {
      themeIcon.setAttribute('data-lucide', 'sun');
    } else {
      themeIcon.setAttribute('data-lucide', 'moon');
    }
    if (window.lucide) window.lucide.createIcons();
  }
  
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle';
    if (type === 'error') iconName = 'x-circle';
    if (type === 'warning') iconName = 'alert-triangle';
    
    toast.innerHTML = `<i data-lucide="${iconName}"></i> <span>${message}</span>`;
    toastContainer.appendChild(toast);
    
    if (window.lucide) window.lucide.createIcons();
    
    // Trigger slide-in animation
    setTimeout(() => toast.classList.add('show'), 50);
    
    // Remove after 3s
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }
  
  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
});

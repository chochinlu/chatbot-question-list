// ============================================================================
// Chat History Navigator - Content Script
// ============================================================================

// ============================================================================
// 網站配置
// ============================================================================

const SITE_CONFIGS = {
  'chatgpt.com': {
    name: 'ChatGPT',
    selectors: [
      'div[data-message-author-role="user"]',
      '.text-message.user-message',
      'main div.group:has(img[alt*="User"])',
      'div.flex.flex-col:has(> div.whitespace-pre-wrap)'
    ],
    containerSelector: 'main',
    scrollContainer: 'main'
  },
  'claude.ai': {
    name: 'Claude',
    selectors: [
      'div[data-testid="user-message"]',
      '.font-user-message',
      'div.group.bg-bg-300',
      'div.inline-flex.bg-bg-300'
    ],
    containerSelector: 'main',
    scrollContainer: 'main'
  },
  'grok.x.ai': {
    name: 'Grok',
    selectors: [
      '.message-bubble.bg-surface-l1',
      '.message-bubble.border-border-l1',
      'div.bg-surface-l1.border-border-l1',
      '.message-bubble:has(.response-content-markdown)'
    ],
    containerSelector: 'main',
    scrollContainer: 'main'
  },
  'grok.com': {
    name: 'Grok',
    selectors: [
      '.message-bubble.bg-surface-l1',
      '.message-bubble.border-border-l1',
      'div.bg-surface-l1.border-border-l1',
      '.message-bubble:has(.response-content-markdown)'
    ],
    containerSelector: 'main',
    scrollContainer: 'main'
  },
  'gemini.google.com': {
    name: 'Gemini',
    selectors: [
      '.user-query-bubble-with-background',
      'span.user-query-bubble-with-background',
      '.query-text',
      'div.query-text.gds-body-l'
    ],
    containerSelector: 'main',
    scrollContainer: 'main'
  }
};

// ============================================================================
// 工具函數
// ============================================================================

/**
 * 防抖函數
 */
function debounce(fn, delay) {
  let timer = null;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * 偵測當前網站
 */
function detectSite() {
  const hostname = window.location.hostname;
  return Object.keys(SITE_CONFIGS).find(key => hostname.includes(key));
}

/**
 * HTML 轉義
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ============================================================================
// QuestionParser 類 - 問題解析模組
// ============================================================================

class QuestionParser {
  constructor(config) {
    this.config = config;
    this.questions = new Map();
  }

  /**
   * 智能選擇器：嘗試所有 fallback
   */
  findUserMessages() {
    for (const selector of this.config.selectors) {
      try {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
          console.log(`[Chat Navigator] ✓ 使用選擇器: ${selector}`);
          return Array.from(elements);
        }
      } catch (e) {
        console.warn(`[Chat Navigator] 選擇器無效: ${selector}`, e);
      }
    }
    console.warn('[Chat Navigator] ⚠ 所有選擇器均無效');
    return [];
  }

  /**
   * 提取並驗證文字
   */
  extractText(element) {
    const clonedEl = element.cloneNode(true);
    clonedEl.querySelectorAll('button, svg').forEach(el => el.remove());

    let text = clonedEl.textContent.trim();

    if (text.length < 15) return null;
    if (this.isEmojiOnly(text)) return null;
    if (this.isPureLink(text)) return null;

    return text;
  }

  /**
   * 檢查是否只有 emoji
   */
  isEmojiOnly(text) {
    const emojiRegex = /^[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\s]+$/u;
    return emojiRegex.test(text);
  }

  /**
   * 檢查是否為純連結
   */
  isPureLink(text) {
    const urlRegex = /^https?:\/\/[^\s]+$/;
    return urlRegex.test(text);
  }

  /**
   * 生成唯一 ID
   */
  generateId(element, text) {
    const rect = element.getBoundingClientRect();
    const textSnippet = text.slice(0, 20).replace(/\s/g, '');
    return `${rect.top.toFixed(0)}-${textSnippet}`;
  }

  /**
   * 提取時間戳
   */
  extractTimestamp(element) {
    const timeEl = element.querySelector('time');
    if (timeEl && timeEl.dateTime) {
      return new Date(timeEl.dateTime).getTime();
    }
    return Date.now();
  }

  /**
   * 解析所有問題
   */
  parseQuestions() {
    const messages = this.findUserMessages();

    messages.forEach(element => {
      const text = this.extractText(element);
      if (!text) return;

      const id = this.generateId(element, text);

      if (!this.questions.has(id)) {
        this.questions.set(id, {
          id,
          text,
          element,
          timestamp: this.extractTimestamp(element),
          preview: text.length > 80 ? text.slice(0, 80) + '...' : text
        });
      }
    });

    return Array.from(this.questions.values()).sort((a, b) => a.timestamp - b.timestamp);
  }
}

// ============================================================================
// HistoryLoader 類 - 歷史載入模組
// ============================================================================

class HistoryLoader {
  constructor(parser, config, ui) {
    this.parser = parser;
    this.config = config;
    this.ui = ui;
    this.isLoading = false;
  }

  /**
   * 初始化監聽器
   */
  init() {
    this.setupScrollListener();
    this.setupMutationObserver();
  }

  /**
   * 設置滾動監聽
   */
  setupScrollListener() {
    const scrollContainer = document.querySelector(this.config.scrollContainer);
    if (!scrollContainer) {
      console.warn('[Chat Navigator] 滾動容器未找到');
      return;
    }

    const handleScroll = debounce(() => {
      if (scrollContainer.scrollTop < 100 && !this.isLoading) {
        this.isLoading = true;
        console.log('[Chat Navigator] 🔄 靠近頂部，觸發歷史載入');

        setTimeout(() => {
          this.parser.parseQuestions();
          this.ui.render();
          this.isLoading = false;
        }, 1000);
      }
    }, 500);

    scrollContainer.addEventListener('scroll', handleScroll);
  }

  /**
   * 設置 Mutation Observer
   */
  setupMutationObserver() {
    const targetNode = document.querySelector(this.config.containerSelector);
    if (!targetNode) {
      console.warn('[Chat Navigator] 觀察目標未找到');
      return;
    }

    const handleMutations = debounce((mutations) => {
      const hasNewMessages = mutations.some(mutation => {
        return Array.from(mutation.addedNodes).some(node => {
          if (node.nodeType !== Node.ELEMENT_NODE) return false;

          return this.config.selectors.some(selector => {
            try {
              return node.matches && (node.matches(selector) || node.querySelector(selector));
            } catch (e) {
              return false;
            }
          });
        });
      });

      if (hasNewMessages) {
        console.log('[Chat Navigator] 🆕 偵測到新訊息');
        this.parser.parseQuestions();
        this.ui.render();
      }
    }, 500);

    const observer = new MutationObserver(handleMutations);
    observer.observe(targetNode, {
      childList: true,
      subtree: true
    });
  }
}

// ============================================================================
// NavigatorUI 類 - UI 渲染模組
// ============================================================================

class NavigatorUI {
  constructor(parser) {
    this.parser = parser;
    this.isCollapsed = false;
    this.isHidden = false;
    this.container = null;
    this.shadowRoot = null;
  }

  /**
   * 初始化 UI
   */
  async init() {
    this.createShadowDOM();
    await this.loadVisibilityState();
    this.render();
    this.setupMessageListener();
  }

  /**
   * 建立 Shadow DOM
   */
  createShadowDOM() {
    this.container = document.createElement('div');
    this.container.id = 'chat-nav-extension-root';
    document.body.appendChild(this.container);

    this.shadowRoot = this.container.attachShadow({ mode: 'open' });

    const styleLink = document.createElement('link');
    styleLink.rel = 'stylesheet';
    styleLink.href = chrome.runtime.getURL('styles.css');
    this.shadowRoot.appendChild(styleLink);
  }

  /**
   * 從 chrome.storage 載入可見性狀態
   */
  async loadVisibilityState() {
    try {
      const result = await chrome.storage.sync.get(['sidebarVisible']);
      this.isHidden = result.sidebarVisible === false;
      console.log('[Navigator UI] 載入狀態:', this.isHidden ? '隱藏' : '顯示');
    } catch (error) {
      console.warn('[Navigator UI] 無法讀取狀態，使用預設值:', error);
      this.isHidden = false;
    }
  }

  /**
   * 設置訊息監聽器
   */
  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.type === 'TOGGLE_SIDEBAR') {
        console.log('[Navigator UI] 收到切換訊息:', message.visible);
        this.isHidden = !message.visible;
        this.updateVisibility();
        sendResponse({ success: true });
      }
    });
  }

  /**
   * 更新可見性（不重新渲染整個 UI）
   */
  updateVisibility() {
    const sidebar = this.shadowRoot.querySelector('.nav-sidebar');
    if (sidebar) {
      if (this.isHidden) {
        sidebar.classList.add('hidden');
      } else {
        sidebar.classList.remove('hidden');
      }
      console.log('[Navigator UI] 可見性已更新:', this.isHidden ? '隱藏' : '顯示');
    }
  }

  /**
   * 渲染 UI
   */
  render() {
    const questions = this.parser.parseQuestions();

    const sidebar = document.createElement('div');
    sidebar.className = `nav-sidebar ${this.isCollapsed ? 'collapsed' : ''} ${this.isHidden ? 'hidden' : ''}`;

    // 垂直標籤欄（收縮時顯示）
    const tabHTML = `
      <div class="nav-tab ${this.isCollapsed ? 'visible' : ''}">
        <button class="nav-tab-btn" title="展開側邊欄">
          <span class="nav-tab-icon">◀</span>
          <span class="nav-tab-text">問題導航</span>
        </button>
      </div>
    `;

    const headerHTML = `
      <div class="nav-header">
        <h3>問題導航（共 ${questions.length} 則）</h3>
        <div class="nav-controls">
          <button class="nav-btn refresh" title="刷新">🔄</button>
          <button class="nav-btn toggle" title="${this.isCollapsed ? '展開' : '收合'}">
            ${this.isCollapsed ? '◀' : '▶'}
          </button>
        </div>
      </div>
    `;

    const contentHTML = `
      <div class="nav-content">
        ${questions.length === 0 ?
          '<p class="no-questions">暫無問題</p>' :
          questions.map((q, i) => `
            <div class="question-item" data-id="${q.id}">
              <span class="question-index">${i + 1}</span>
              <span class="question-text">${escapeHtml(q.preview)}</span>
            </div>
          `).join('')
        }
      </div>
    `;

    sidebar.innerHTML = tabHTML + headerHTML + contentHTML;

    // 移除舊內容，只保留樣式連結
    const styleElement = this.shadowRoot.querySelector('link');
    this.shadowRoot.innerHTML = '';
    if (styleElement) {
      this.shadowRoot.appendChild(styleElement);
    }
    this.shadowRoot.appendChild(sidebar);

    this.attachEventListeners();
  }

  /**
   * 附加事件監聽器
   */
  attachEventListeners() {
    const toggleBtn = this.shadowRoot.querySelector('.toggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        this.isCollapsed = !this.isCollapsed;
        this.render();
      });
    }

    // 垂直標籤按鈕（展開用）
    const tabBtn = this.shadowRoot.querySelector('.nav-tab-btn');
    if (tabBtn) {
      tabBtn.addEventListener('click', () => {
        this.isCollapsed = false;
        this.render();
      });
    }

    const refreshBtn = this.shadowRoot.querySelector('.refresh');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        this.parser.questions.clear();
        this.render();
      });
    }

    this.shadowRoot.querySelectorAll('.question-item').forEach(item => {
      item.addEventListener('click', () => {
        const id = item.dataset.id;
        this.scrollToQuestion(id);
      });
    });
  }

  /**
   * 滾動至問題並高亮
   */
  scrollToQuestion(id) {
    const question = this.parser.questions.get(id);
    if (!question || !question.element) return;

    question.element.scrollIntoView({
      behavior: 'smooth',
      block: 'center'
    });

    // 柔和的高亮效果：左側邊框 + 微陰影 + 淡藍色背景
    const el = question.element;
    el.style.transition = 'all 0.3s ease';
    el.style.backgroundColor = 'rgba(59, 130, 246, 0.08)';
    el.style.borderLeft = '4px solid #3b82f6';
    el.style.boxShadow = '0 0 0 2px rgba(59, 130, 246, 0.2)';
    el.style.transform = 'scale(1.01)';

    setTimeout(() => {
      el.style.backgroundColor = '';
      el.style.borderLeft = '';
      el.style.boxShadow = '';
      el.style.transform = '';
    }, 3000);
  }
}

// ============================================================================
// 主初始化函數
// ============================================================================

(function initChatNavigator() {
  // 防止重複注入
  if (window.__chatNavigatorLoaded) {
    console.log('[Chat Navigator] 已載入，跳過');
    return;
  }
  window.__chatNavigatorLoaded = true;

  const siteKey = detectSite();
  if (!siteKey) {
    console.log('[Chat Navigator] 非支援網站');
    return;
  }

  console.log(`[Chat Navigator] 🚀 初始化：${SITE_CONFIGS[siteKey].name}`);

  const config = SITE_CONFIGS[siteKey];
  const parser = new QuestionParser(config);
  const ui = new NavigatorUI(parser);
  const loader = new HistoryLoader(parser, config, ui);

  // 等待 DOM 完全載入
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      loader.init();
      ui.init();
    });
  } else {
    loader.init();
    ui.init();
  }

  // 監聽 SPA 路由變更
  let lastUrl = location.href;
  new MutationObserver(() => {
    const currentUrl = location.href;
    if (currentUrl !== lastUrl) {
      lastUrl = currentUrl;
      console.log('[Chat Navigator] 🔄 路由變更，重新初始化');
      setTimeout(() => {
        parser.questions.clear();
        ui.render();
      }, 1000);
    }
  }).observe(document, { subtree: true, childList: true });

  // 除錯工具
  window.debugNavigator = {
    getQuestions: () => parser.questions,
    testSelectors: () => {
      config.selectors.forEach(sel => {
        const count = document.querySelectorAll(sel).length;
        console.log(`[Debug] ${sel} => ${count} 個元素`);
      });
    },
    reparse: () => {
      parser.parseQuestions();
      ui.render();
    }
  };
})();

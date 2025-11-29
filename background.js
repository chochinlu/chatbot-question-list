// ============================================================================
// Background Service Worker - 協調通訊與狀態管理
// ============================================================================

// 安裝時初始化預設值
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(['sidebarVisible'], (result) => {
    if (result.sidebarVisible === undefined) {
      chrome.storage.sync.set({ sidebarVisible: true });
      console.log('[Background] 初始化預設狀態: 顯示');
    }
  });
});

// 監聽 storage 變更，廣播到所有分頁
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes.sidebarVisible) {
    const newValue = changes.sidebarVisible.newValue;

    // 廣播到所有支援的分頁
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        if (isSupportedUrl(tab.url)) {
          chrome.tabs.sendMessage(tab.id, {
            type: 'TOGGLE_SIDEBAR',
            visible: newValue
          }, () => {
            // 忽略錯誤（content script 可能尚未注入）
            if (chrome.runtime.lastError) {
              // 靜默處理
            }
          });
        }
      });
    });

    console.log('[Background] 廣播狀態變更:', newValue);
  }
});

// 檢查是否為支援的網址
function isSupportedUrl(url) {
  if (!url) return false;
  const supportedDomains = [
    'chatgpt.com',
    'chat.openai.com',
    'claude.ai',
    'grok.x.ai',
    'grok.com',
    'x.com/grok',
    'gemini.google.com'
  ];
  return supportedDomains.some(domain => url.includes(domain));
}

// 監聽來自 content script 的訊息（未來擴充用）
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_SIDEBAR_STATE') {
    chrome.storage.sync.get(['sidebarVisible'], (result) => {
      sendResponse({ visible: result.sidebarVisible !== false });
    });
    return true; // 保持訊息通道開啟
  }
});

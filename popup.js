// ============================================================================
// Popup Script - 控制側邊欄顯示/隱藏
// ============================================================================

const sidebarToggle = document.getElementById('sidebarToggle');
const statusText = document.getElementById('statusText');

// 初始化：讀取當前狀態
async function initPopup() {
  try {
    // 從 chrome.storage 讀取當前狀態
    const result = await chrome.storage.sync.get(['sidebarVisible']);
    const isVisible = result.sidebarVisible !== false; // 預設為 true

    // 更新 UI
    sidebarToggle.checked = isVisible;
    updateStatusText(isVisible);

    console.log('[Popup] 初始狀態:', isVisible);
  } catch (error) {
    console.error('[Popup] 初始化失敗:', error);
    statusText.textContent = '載入失敗';
  }
}

// 更新狀態文字
function updateStatusText(isVisible) {
  statusText.textContent = isVisible ? '✓ 側邊欄已顯示' : '✗ 側邊欄已隱藏';
}

// 監聽開關變更
sidebarToggle.addEventListener('change', async (e) => {
  const isVisible = e.target.checked;

  try {
    // 1. 儲存到 chrome.storage（會自動跨分頁同步）
    await chrome.storage.sync.set({ sidebarVisible: isVisible });

    // 2. 通知當前活動分頁
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (tab?.id) {
      chrome.tabs.sendMessage(tab.id, {
        type: 'TOGGLE_SIDEBAR',
        visible: isVisible
      }, (response) => {
        // 忽略錯誤（可能分頁不支援）
        if (chrome.runtime.lastError) {
          console.log('[Popup] 分頁不支援:', chrome.runtime.lastError.message);
        }
      });
    }

    // 3. 更新 UI
    updateStatusText(isVisible);
    console.log('[Popup] 切換狀態:', isVisible);

  } catch (error) {
    console.error('[Popup] 切換失敗:', error);
    statusText.textContent = '操作失敗';
  }
});

// 監聽 storage 變更（其他分頁的修改）
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes.sidebarVisible) {
    const newValue = changes.sidebarVisible.newValue;
    sidebarToggle.checked = newValue;
    updateStatusText(newValue);
    console.log('[Popup] 狀態同步:', newValue);
  }
});

// 初始化
initPopup();

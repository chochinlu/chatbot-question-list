# Chat History Navigator

Chrome 擴充功能，在 ChatGPT、Claude、Grok 聊天網站上提供問題導航側邊欄。

## 安裝步驟

### 1. 生成圖示（必須）

**使用內建圖示生成器（推薦）：**

1. 用瀏覽器開啟 `icon-generator.html`
2. 點擊「下載所有圖示」按鈕
3. 將下載的三個 PNG 文件移至 `icons/` 資料夾

完成後 `icons/` 資料夾應包含：
- `icon16.png`
- `icon48.png`
- `icon128.png`

### 2. 載入擴充功能到 Chrome

1. 開啟 Chrome 瀏覽器
2. 訪問 `chrome://extensions/`
3. 啟用右上角的「開發人員模式」
4. 點擊「載入未封裝項目」
5. 選擇此專案資料夾

## 使用說明

擴充功能會自動在以下網站啟動：
- ChatGPT：https://chatgpt.com/
- Claude：https://claude.ai/
- Grok：https://grok.x.ai/

### 功能

- ✅ 自動解析所有使用者問題（≥15 字）
- ✅ 右側浮動側邊欄顯示問題列表
- ✅ 點擊問題滾動至對應位置並高亮 3 秒
- ✅ 自動載入歷史訊息
- ✅ 支援深色模式
- ✅ 完全本地處理，無外部請求

### 控制按鈕

- 🔄 **刷新**：重新解析當前對話
- ◀/▶ **收合/展開**：隱藏/顯示側邊欄

## 除錯

在瀏覽器控制台（F12）執行以下命令：

```javascript
// 查看當前解析的問題
debugNavigator.getQuestions()

// 測試所有選擇器
debugNavigator.testSelectors()

// 手動重新解析
debugNavigator.reparse()
```

## 技術規格

- Manifest V3
- 無外部依賴
- 完全本地處理
- Shadow DOM 樣式隔離
- 支援三個主流聊天網站

## 專案結構

```
chatbot-question-list/
├── manifest.json          # 擴充功能配置
├── content.js            # 核心邏輯（約 400 行）
├── styles.css            # 側邊欄樣式
├── icon.svg              # SVG 圖示源文件
└── icons/
    ├── icon16.png        # 16x16 圖示
    ├── icon48.png        # 48x48 圖示
    └── icon128.png       # 128x128 圖示
```

## 授權

MIT License

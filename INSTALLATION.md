# Chat History Navigator - 安裝指南

## 快速開始（3 步驟）

### 步驟 1：生成圖示
1. 用瀏覽器開啟 `icon-generator.html`
2. 點擊「下載所有圖示」按鈕
3. 將下載的 `icon16.png`、`icon48.png`、`icon128.png` 移至 `icons/` 資料夾

### 步驟 2：載入擴充功能
1. 開啟 Chrome 瀏覽器
2. 前往 `chrome://extensions/`
3. 啟用右上角的「開發人員模式」
4. 點擊「載入未封裝項目」
5. 選擇此專案資料夾

### 步驟 3：測試
訪問以下任一網站測試：
- https://chatgpt.com/
- https://claude.ai/
- https://grok.x.ai/

右側應該會出現問題導航側邊欄！

## 疑難排解

### 側邊欄沒有出現？
1. 開啟瀏覽器控制台（F12）
2. 查看是否有錯誤訊息
3. 執行 `debugNavigator.testSelectors()` 測試選擇器

### 沒有抓到問題？
- 確認問題文字長度 ≥ 15 字
- 檢查是否為使用者自己發出的訊息（非 AI 回應）

### 圖示沒有顯示？
- 確認 `icons/` 資料夾中有三個 PNG 文件
- 重新載入擴充功能

## 功能說明

### 自動功能
- ✅ 自動偵測支援的聊天網站
- ✅ 自動解析使用者問題（≥15 字）
- ✅ 自動載入歷史訊息（滾動至頂部時）
- ✅ 自動更新列表（偵測新訊息時）

### 手動操作
- 🔄 刷新按鈕：重新解析當前對話
- ◀/▶ 收合/展開：隱藏/顯示側邊欄
- 點擊問題：滾動至該訊息並高亮 3 秒

## 除錯命令

在瀏覽器控制台執行：

```javascript
// 查看所有問題
debugNavigator.getQuestions()

// 測試選擇器
debugNavigator.testSelectors()

// 手動重新解析
debugNavigator.reparse()
```

## 技術規格

- **版本**: 1.0.0
- **Manifest**: V3
- **權限**: activeTab（最小權限）
- **支援網站**: ChatGPT、Claude、Grok
- **隱私**: 完全本地處理，無外部請求

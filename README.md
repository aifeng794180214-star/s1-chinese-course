# 中一中文互動課程

給香港中學一年級學生使用的中文科學習網站。內容用繁體中文（香港用法）編寫，涵蓋語文基礎、修辭、記敘、描寫、抒情、說明、古詩與文言文、實用文、寫作和綜合閱讀，另有溫習清單。

每一節的結構都是：講解、例子、常見錯誤、小練習。練習會即時顯示對錯和解釋。學習進度保存在瀏覽器的 localStorage，不需要帳號，也沒有後端。

各校指定篇章和格式細則不同，網頁裏會提示以學校課本為準。

## 本地運行

```bash
npm install
npm test
npm run dev
```

建置靜態檔案：

```bash
npm run build
npm run preview
```

`dist` 可以用任何靜態網頁伺服器打開。這個儲存庫不會自動部署到公開網址。

雙擊即可離線打開的單檔（不需要 Node，也不需要伺服器）：

```bash
npm run build:single
```

完成後檔案在 `dist-single/中一中文課程.html`。用 Chrome 或 Edge 直接打開即可。進度存在這部電腦的 localStorage，朗讀使用瀏覽器自己的語音。

## 修改內容

課文在 `src/data/chapters/`，每章一個 TypeScript 檔。溫習清單在 `src/data/review.ts`。

每一節需要：

- `explanation`：淺白講解
- `examples`：例子和批註
- `mistakes`：錯誤例子必須放在 `wrong`，並在頁面上以「錯誤」標示
- `practice`：至少三題

實用文的版面放在 `formats`。題型可以是選擇、填充、辨識、改錯和排序。

## 朗讀

課文頁的「朗讀」使用瀏覽器內建的 Web Speech API，會優先選擇粵語（zh-HK）語音，否則改用繁體中文或其他中文語音。可以暫停或停止。沒有預先錄製的聲音檔。

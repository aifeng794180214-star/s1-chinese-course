# 產生粵語朗讀（在你自己的 Windows 電腦上跑）

這個網站不會在雲端產生聲音。你在自己的電腦用 `edge-tts` 產生 mp3，再推到新分支 `audio/hiugaai`。

聲音：`zh-HK-HiuGaaiNeural`  
清單：`audio/manifest.json`  
檔案：`public/audio/<id>.mp3`

## 1. 安裝（只要做一次）

在 PowerShell：

```powershell
py -3 -m pip install edge-tts
edge-tts --version
```

如果 `edge-tts` 找不到，腳本會改用 `py -3 -m edge_tts`。

## 2. 先試 5 句

在這個專案的資料夾：

```powershell
py -3 scripts/gen-audio.py --limit 5
```

成功的話，`public/audio` 會有 5 個 mp3。失敗會寫在 `audio/gen-audio-failures.log`。已經存在而且不是空檔的句子會跳過，所以可以中斷後再跑。

## 3. 產生全部

```powershell
py -3 scripts/gen-audio.py
py -3 scripts/check-audio.py
```

`check-audio.py` 要印 `missing 0` 才算齊。

## 4. 推到新分支（不要推到課程功能分支）

先更新這個 PR 的分支，再從它開 `audio/hiugaai`：

```powershell
git fetch origin
git checkout cursor/s1-chinese-course-ef1f
git pull origin cursor/s1-chinese-course-ef1f
git checkout -b audio/hiugaai
git add -f public/audio
git commit -m "Add Cantonese narration audio"
git push -u origin audio/hiugaai
```

`git add -f` 是因為這個 PR 分支忽略了 mp3，避免把很大的聲音檔混進功能改動。單檔離線版 `中一中文課程.html` 仍然不含這些 mp3，會繼續用瀏覽器朗讀。網站版（之後的 Cloudflare Pages）才會讀 `public/audio`。

# 小朋友下樓梯

🎮 線上遊玩：https://smartleo123.github.io/downstairs-game/

平台不停往上捲，頭頂是尖刺。往下跳、踩穩每一層，盡量活得久一點。

## 玩法

- 按住畫面左半邊 / 右半邊左右移動（鍵盤方向鍵或 A、D 也可以）
- 生命 12 點，落到新平台回 1 點；撞天花板尖刺扣 5 點，掉出畫面底部就結束
- 普通 / 困難兩種模式，困難捲速更快，還有尖刺板

## 樓梯種類

- 鋼板：安全站立
- 輸送帶：往箭頭方向拖行
- 跳板：固定高度彈射
- 鏽蝕板：踩上即將崩塌
- 尖刺板（僅困難）：踩上扣 5 點並被彈開

選單裡可以開關背景音樂與音效震動。BGM 會隨深度加壓，越往下越緊張。

直接開 `index.html` 就能玩。

## 專案結構

- `index.html` — 版面結構
- `css/style.css` — 樣式
- `js/config.js` — DOM 參照與遊戲參數
- `js/audio.js` — 音效與程序化 BGM
- `js/world.js` — 世界初始化、HUD、流程控制
- `js/input.js` — 多點觸控與鍵盤輸入
- `js/update.js` — 物理與遊戲邏輯更新
- `js/render.js` — Canvas 繪製
- `js/main.js` — 主迴圈
- `tools/split-single-file.py` — 把單檔版重新拆成上述結構的腳本

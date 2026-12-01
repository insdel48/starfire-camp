# 星火营地

给小学一年级孩子在平板上玩的像素风学科冒险游戏：拼音、数学、英语、科学、艺术。答对题，英雄就出招打怪；打赢关卡开宝箱，营地会多出新伙伴、宠物和摆件。

## 在平板上玩

1. 用平板浏览器打开游戏网址（iPad 用 Safari，安卓用 Chrome），把平板横过来。
2. iPad：点“分享” → “添加到主屏幕”；安卓：菜单里选“安装应用”或“添加到主屏幕”。
3. 从主屏幕图标打开一次，之后没网也能玩。进度只保存在这台平板上。

家长区：营地右上角齿轮按住 2 秒，答对一道乘法题进入。可以看各科正确率和常错知识点、调数学难度、关掉还没学到的内容。

## 改内容后

- `node tools/test-gen.mjs`：每科每区各出 300 题，核对答案、选项、语音和图片。
- `node tools/check-assets.mjs`：核对所有图片和语音文件都在。
- 加了新的读音文字后：`node tools/voice-list.mjs > tools/voice.json`，再用 `tools/tts.py` 生成（会自动用语音识别核对）。
- 换了图片：原图放 `raw/`，用 `python3 tools/process.py` 抠图压缩。
- 发布前：`node tools/build-sw.mjs` 更新离线缓存清单。

素材：图片由 Codex 图片模型生成；拼音字体 Andika（SIL Open Font License，见 assets/font/OFL.txt）；乐器采样来自 FluidR3_GM（gleitz/midi-js-soundfonts，MIT）。

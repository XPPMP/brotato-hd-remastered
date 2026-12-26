# 《土豆兄弟》高清重制版 — Google Flow（Veo）视频生成提示词与上传规范

本文档汇总全部 **3 支可选动态视频** 的完整制作规格、参考图链接、可直接复制的英文 Prompt 以及统一的 Google Drive 上传路径。

---

## 1. 视频总览与上传目录映射

> **统一上传文件夹**：[`Brotato/videos/`](https://drive.google.com/drive/folders/13EajEYHRaMz2TCd6RHjamHCukncH8X3h)（位于根目录 [`Brotato/`](https://drive.google.com/drive/folders/1PC0DdbDd5NJMMNdFL27DD876hVo2eEjR) 下，Folder ID：`13EajEYHRaMz2TCd6RHjamHCukncH8X3h`）

| # | 目标文件名 | 优先级 | 对应上传文件夹 | Google Flow 模式 | 画幅 / 分辨率 | 时长 | 音频要求 |
|---:|---|---|---|---|---|---|---|
| 1 | `title_bg_loop.mp4` | 强烈推荐 | [`Brotato/videos/`](https://drive.google.com/drive/folders/13EajEYHRaMz2TCd6RHjamHCukncH8X3h) | **Frames to Video（首尾帧模式）** | `16:9` / `1080p` | `6–8 秒` | 静音 / 仅微弱环境风声（**禁配乐、禁人声**） |
| 2 | `boss_w20_intro.mp4` | 强烈推荐 | [`Brotato/videos/`](https://drive.google.com/drive/folders/13EajEYHRaMz2TCd6RHjamHCukncH8X3h) | **Ingredients to Video（素材参考模式）** | `16:9` / `1080p` | `6–8 秒` | 仅怪兽低吼 / 虚空环境声（**禁配乐、禁人声**） |
| 3 | `victory_outro.mp4` | 可选彩蛋 | [`Brotato/videos/`](https://drive.google.com/drive/folders/13EajEYHRaMz2TCd6RHjamHCukncH8X3h) | **Ingredients to Video（素材参考模式）** | `16:9` / `1080p` | `6–8 秒` | 静音 / 微弱环境风声（**禁配乐、禁人声**） |

### 通用制作规范
- **格式**：`.mp4`（保持上方表中的**精确文件名**，区分大小写）。
- **画风底线**：严格保持 **2D 手绘粗黑墨线描边 + 暗黑颗粒厚涂水粉卡通质感**，禁止 3D 塑料渲染、禁止日漫风格、禁止画面内文字 / Logo / 水印 / 字幕。
- **音频说明**：游戏已内置 3 首 Lyria 4 48kHz 原创 BGM 与程序化音效，因此视频中**不要生成背景音乐或人声**。后续接入前端时，我们会用 `ffmpeg` 压制为网页秒播版本，并做好 `poster` 首帧防黑屏、独立音量控制与跳过按钮。

---

## 2. 参考图片索引表

| 参考图文件名 | Drive 所在目录 | 链接 | 使用视频 |
|---|---|---|---|
| `title_keyart.png` | `Brotato/style-bible/` | [打开 `title_keyart.png`](https://drive.google.com/file/d/1IWP1vu7wEUpSN5jcj3NFZIwPb0X9jLet/view) | 视频 1（首帧 + 尾帧）、视频 3（参考图） |
| `brotato_style_anchor.png` | `Brotato/style-bible/` | [打开 `brotato_style_anchor.png`](https://drive.google.com/file/d/1DN8YWCX6flo5_ZUc8TQwYf7Ll_B-qlYf/view) | 视频 2（画风锚点）、视频 3（画风锚点） |
| `boss_hive_overlord_move.png` | `Brotato/elites-bosses/` | [打开 `boss_hive_overlord_move.png`](https://drive.google.com/file/d/1J277bYvI7veJH7F2Etpi-sAT0Vlins49/view) | 视频 2（左侧 Boss 造型） |
| `boss_abyssal_leviathan_move.png` | `Brotato/elites-bosses/` | [打开 `boss_abyssal_leviathan_move.png`](https://drive.google.com/file/d/1yn_FKr8fHoP9pl4hGkX5t0qxYhFQCuHi/view) | 视频 2（右侧 Boss 造型） |

---

## 3. 逐支视频生成参数与完整 Prompt

### 视频 1：主界面无缝循环动态背景（强烈推荐）
- **目标文件名**：`title_bg_loop.mp4`
- **上传目录**：[`Brotato/videos/`](https://drive.google.com/drive/folders/13EajEYHRaMz2TCd6RHjamHCukncH8X3h)
- **Google Flow 模式**：**Frames to Video（首尾帧模式）**
- **画幅 / 时长**：`16:9`，`1080p`，`6–8 秒`
- **参考图设置**：
  - **Start Frame（首帧）**：[`Brotato/style-bible/title_keyart.png`](https://drive.google.com/file/d/1IWP1vu7wEUpSN5jcj3NFZIwPb0X9jLet/view)
  - **End Frame（尾帧）**：[`Brotato/style-bible/title_keyart.png`](https://drive.google.com/file/d/1IWP1vu7wEUpSN5jcj3NFZIwPb0X9jLet/view)（**首尾上传同一张图**以实现无缝循环）
- **前端接入行为**：首屏秒显静态 `title_keyart.png`，视频流就绪后零跳帧淡入并无限静音循环播放。

**完整英文 Prompt（直接复制粘贴）：**

```text
Seamless infinite loop 2D hand-drawn dark-comedy cartoon animation matching the exact thick black ink outline and gritty gouache painterly style of the start frame. Locked static camera with only subtle atmospheric depth drift—keep the overall composition and character positions rock-steady for UI readability. The badass bandana-wearing potato warrior breathes heavily in a heroic combat stance while his red headband tails whip briskly in the alien wind. Crackling cyan-blue electric arcs dance along his lightning dagger blade; flickering orange muzzle fire, glowing embers, and wispy gunsmoke rise continuously from his smoking shotgun barrel with brass shell casings catching warm sparks. Behind him, the grotesque multi-eyed alien monster horde snarls, pulses, and lunges subtly in the shadows while giant dark-purple abyssal tentacles sway sinuously through swirling violet cursed mist. Small glowing emerald crystals on the cracked alien ground pulse softly. Maintain strict 2D illustrated frame-by-frame hand-inked aesthetic, NO 3D plastic look, NO camera cuts, NO text, NO logos, NO subtitles, silent / ambient wind only, returning smoothly to the exact start frame for a perfect loop.
```

---

### 视频 2：第 20 波「双子首领降临」高燃过场短片（强烈推荐）
- **目标文件名**：`boss_w20_intro.mp4`
- **上传目录**：[`Brotato/videos/`](https://drive.google.com/drive/folders/13EajEYHRaMz2TCd6RHjamHCukncH8X3h)
- **Google Flow 模式**：**Ingredients to Video（素材参考模式）**
- **画幅 / 时长**：`16:9`，`1080p`，`6–8 秒`
- **参考图设置**（按顺序挂载以下 3 张）：
  1. [`Brotato/style-bible/brotato_style_anchor.png`](https://drive.google.com/file/d/1DN8YWCX6flo5_ZUc8TQwYf7Ll_B-qlYf/view)（锁定全游戏粗黑描边手绘暗黑卡通画风）
  2. [`Brotato/elites-bosses/boss_hive_overlord_move.png`](https://drive.google.com/file/d/1J277bYvI7veJH7F2Etpi-sAT0Vlins49/view)（异形蜂巢领主造型参考）
  3. [`Brotato/elites-bosses/boss_abyssal_leviathan_move.png`](https://drive.google.com/file/d/1yn_FKr8fHoP9pl4hGkX5t0qxYhFQCuHi/view)（深渊触手巨兽造型参考）
- **前端接入行为**：玩家进入第 20 波时全屏播放 4~5 秒，右下角提供「按任意键 / 点击跳过」，且在设置面板中提供过场动画开关，不打断冲榜体验。

**完整英文 Prompt（直接复制粘贴）：**

```text
Dramatic 6-second 2D hand-drawn dark-comedy indie roguelike boss entrance cutscene in the exact thick black hand-inked outline and gritty painterly gouache cartoon style of the style reference (strictly 2D hand-drawn animation, NOT 3D CGI, NOT anime). Ignore any grid layout in the boss reference sheets—render only ONE single Hive Overlord boss on the left and ONE single Abyssal Leviathan boss on the right as massive towering monsters. Scene opens on a dark cracked alien wasteland arena as glowing magenta-purple cursed fissures violently tear open across the soil, blasting dust, pebbles, and swirling violet mist upward. On the left, the giant armored Hive Overlord erupts from the dark swarm, buzzing menacingly as its multiple eyes flare crimson and toxic spores burst out. On the right, the colossal Abyssal Leviathan surges out of a glowing purple void rift, whipping massive suction-cup tentacles dripping with cursed violet fire. Dynamic cinematic push-in with brief dramatic impact shake as both twin bosses roar side-by-side framing the center of the screen in an intense final-wave showdown silhouette. High-contrast dark lighting with vibrant purple cursed flames and emerald crystal highlights. NO text, NO HUD, NO title cards, NO watermarks, NO music, roaring monster rumble and crackling void ambience only.
```

---

### 视频 3：第 20 波通关胜利结算动态背景（可选彩蛋）
- **目标文件名**：`victory_outro.mp4`
- **上传目录**：[`Brotato/videos/`](https://drive.google.com/drive/folders/13EajEYHRaMz2TCd6RHjamHCukncH8X3h)
- **Google Flow 模式**：**Ingredients to Video（素材参考模式）**
- **画幅 / 时长**：`16:9`，`1080p`，`6–8 秒`
- **参考图设置**（挂载以下 2 张）：
  1. [`Brotato/style-bible/title_keyart.png`](https://drive.google.com/file/d/1IWP1vu7wEUpSN5jcj3NFZIwPb0X9jLet/view)（主角形象与异星荒原氛围）
  2. [`Brotato/style-bible/brotato_style_anchor.png`](https://drive.google.com/file/d/1DN8YWCX6flo5_ZUc8TQwYf7Ll_B-qlYf/view)（统一手绘粗描边质感）
- **前端接入行为**：第 20 波通关胜利结算界面底层循环播放，右侧预留较暗空间承载战绩面板与「继续无尽模式 / 提交排行榜」按钮。

**完整英文 Prompt（直接复制粘贴）：**

```text
Triumphant 6-second 2D hand-drawn dark-comedy indie roguelike victory loop in the exact thick black hand-inked outline and gritty painterly gouache style of the reference images (strictly 2D cartoon illustration, NO 3D rendering). As dark purple alien storm clouds finally part across the ruined wasteland, warm golden-amber shafts of light break through onto a glittering mound of emerald material crystals and smoking alien monster loot. Center-left, the battle-scarred potato warrior in his red bandana and dark sunglasses stands proudly atop the glowing crystal pile with arms crossed and a smug triumphant grin, his bandana tails fluttering gently in the breeze while tiny celebratory embers, golden dust motes, and emerald sparkles drift upward. Slow gentle cinematic drift, leaving clean darker space on the right side for victory UI overlays. NO text, NO logos, NO subtitles, NO music.
```

---

## 4. 一句话发给 Gemini 的整理指令

> 请读取我 Google Drive `Brotato/` 根目录里的 `google_flow_video_prompts.md`，严格按照文档中的参考图链接、Google Flow 模式（视频 1 用 Frames to Video 首尾同图，视频 2/3 用 Ingredients to Video）、`16:9` `1080p` `6–8 秒` 无配乐无文字要求以及英文 Prompt 生成全部 3 支视频（`title_bg_loop.mp4`、`boss_w20_intro.mp4`、`victory_outro.mp4`），并按精确文件名全部上传保存到 Google Drive 的 `Brotato/videos/` 文件夹中。

---

## 5. 上传完成后

全部（或先传其中 1–2 支）放入 [`Brotato/videos/`](https://drive.google.com/drive/folders/13EajEYHRaMz2TCd6RHjamHCukncH8X3h) 后，直接回复 **「视频传好了，接入」** 即可自动拉取、审片、用 `ffmpeg` 压制网页秒播版本，并完成前端无缝接入、GitHub 推送与 Cloud Run 重新部署！

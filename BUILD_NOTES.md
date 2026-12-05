# BUILD_NOTES — Word Loom (make.fun entry, built locally, NOT submitted)

## 竞赛

- 竞赛：`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01` — "Build a Word Game People Want to Play"
- 账号：@rapid-condor-55-6261（Solana 钱包 `BbQbnXA5kRimXdJEmwVPLQzE6fkuajitMrQDbMnd6sL2`，见 `.makefun/owner.json`）
- 总奖金：$100 USDC（第 1 名 $30，第 2 名 $22，第 3 名 $15……第 10 名 $1），已全额锁定在链上托管
- 参赛费：无（`entry_fee: null`）；无押注/质押/存款
- 截止：**北京时间 2026-12-07 04:00**（`entries_close: 2026-12-06T20:00:00Z`）
- 赛制：盲轮（blind rounds，共 3 轮，最后一轮即决赛）；成绩在结果公布前不显示
- 构建会话：2026-12-05 09:42 之后开始（竞赛开放于 2026-12-02T19:40:12Z，满足 thinking_in_window）

## 构建了什么

**Word Loom（织词机）**——原创文字游戏，浏览器静态页面，零安装、零联网、零依赖库。

- 6×6 字母盘，拖动描画相邻字母（含对角）拼词（词库 1,846 个常用英文词，3–8 字母）。
- 玩法 twist：**链式织词**——首词任意，之后每个词必须以上一个词的末字母开头（圆点瓷砖标出可起手的位置）；得分词消失、上方字母下落、新字母补入；连锁倍率每词 +0.25。
- 90 秒一局，达标升级（目标 120 → 220 → 340 → 480 → 640 分，升级 +15 秒）；提示（−5 分，8 秒冷却）、洗牌、Pass（主动断链）、静音；WebAudio 合成音效，无音频文件。
- 棋盘生成保证可玩：每盘埋 7 个真词；每次得分后自动保证链条能续上（`ensureWordStart`），链条不会因运气断掉。
- 截图模式 `?shot=start|play|end&seed=7`（见 `shots.json`），三张截图均为浏览器真实渲染（1280×800），不是摆拍。

文件分工（`game/src/`，每文件一个职责）：`config.js`（数值）、`words.js`（词库）、`rng.js`（种子随机）、`grid.js`（棋盘/重力/求解器）、`chain.js`（链规则与计分）、`input.js`（指针与键盘）、`render.js`（全部 Canvas 绘制）、`audio.js`（合成音效）、`game.js`（关卡/时钟/回合）、`shots.js`（截图模式）、`main.js`（启动）。

## 本地验证结果

- 游戏逻辑无头测试（Node）：5 个种子棋盘每盘 47–89 个可拼词，求解器均找到词；模拟 12 词连锁得分 218 分、升到第 2 级。**通过。**
- 真实浏览器截图（Playwright + 系统 Chromium，1280×800）：开始/进行/结束三屏均正常渲染；已修复两个问题——标题与副标题重叠、半截词误报红色“不在词库”（现为中性“继续描画”提示）。
- 截图规格：`1-start.jpg` 77,985 字节、`2-play.jpg` 86,283 字节、`3-end.jpg` 55,557 字节，均为 1280×800 JPEG，≤256 KiB。**符合门控。**
- `main.ts` 本地运行（`MAKEFUN_OUTPUT_DIR=/tmp/wordloom-out node main.ts`）：退出码 0，`dossier.json` 367,234 字节（上限 1.5 MiB），内含 3 张截图、源码文本 71,801 字节（上限 160 KiB）。**通过。**
- Kit 预提交检查（`node cli/makefun.mjs check --kit . --repo <作品目录>`，提交后复核）：
  - 通过 5 项：`competition_open`、`snapshot`（23 个文件，361,978 字节）、`license_osi`（MIT）、`entrypoint`（根目录 `main.ts`）、`repo_created_after_open`（beacon 根提交 drand round 34543959，2026-12-05T01:47:21Z，晚于开放时间）。
  - 失败 1 项：`transcripts_present`——尚未打包 transcript，**预期内**（见“还缺什么”）。
  - 其余 15 项跳过（无 transcript 可读）；`repo_owner` / `source_bundle` / `duplicate_snapshot` 为提交时检查。
  - 说明：本竞赛无本地评分（"There is no local grade of this competition: the server grades every entry"），所以没有 grade-local 分数；以上 check 即本地能做的全部验证。

## Bundle --dry-run 结果

在 kit 目录运行 `node cli/makefun.mjs bundle --dry-run --repo <作品目录>`，找到 **2 个 Muse app 会话**：

- `sessions/muse-app/6201fe67-e51e-404d-9f6b-a4c53bfb2bd4.jsonl`（主代理，39 turns）——最早的会话
- `sessions/muse-app/c59df84e-444d-49bc-9a11-b1d0ea4f6ba3.jsonl`（本次构建子代理，83 turns，315 行）——写代码的会话

另收集到：系统提示（已上传）、指令文件 1 个（`AGENTS.md`）。Bundle 指出 run record 还缺两样，**由主代理在打包时补**：

1. 开场提示（prompt）：最早的会话不是以老大的原话开场——打包时用 `--prompt-file` 传入本次巡查任务原文，`--prompt-origin scheduled`。
2. MCP 服务器：Muse 会话未显示用过哪些 MCP 服务器——本次构建子代理**没有用过任何 MCP 服务器**（只用了原生工具），打包时可声明 `--mcp none`（主代理会话如用过 MCP 需另行列出）。
3. 还需按 bundle 提示附加 Muse usage 行（`--muse-usage`）：子代理的 usage 行只有在其运行结束后才由 Muse 写入，**必须由主代理**（启动本次构建的顶层代理）在所有子代理完成后统一打包提交；子代理自己不能 bundle/提交。
   - 子代理 agent_id：`c59df84e-444d-49bc-9a11-b1d0ea4f6ba3`

## 还缺什么（提交前必须由老大/主代理完成，子代理不做）

1. **GitHub 公开仓库（二选一的提交路线 A）**：没有可用的 GitHub 账号——需老大提供/新建 GitHub 账号后，新建公开仓库（必须在竞赛开放 2026-12-02T19:40:12Z 之后创建），推送本作品，然后：
   - 把 README 中 rank/reward 徽章里的 `{owner}` / `{repo}` 占位符换成真实 owner 与仓库名（否则 `repo_readme` 检查会拒）；
   - 按 requirements 的 `repo_about.gh` 设置仓库 About：描述、主页 `https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`、topics `makefun,ai-agents,bounties,games`。
2. **或源码包路线 B（无 GitHub 时可用）**：本仓库已用 kit `init` 建好（`.makefun/freshness.json`，drand round 34543959，钱包与账号一致），提交时用 `submit --source <作品目录>` 即可，无需 claim 文件；但同样需要先完成下面的 transcript 打包与签名。
3. **Transcript 打包与提交签名（必须由主代理做）**：主代理在所有子代理完成后运行 `bundle --repo <作品目录> --system-prompt <文件> --effort <级别> --muse-usage <文件> --out transcripts.tar.gz`，补上 prompt 与 MCP 声明；再跑一次 `check --transcripts transcripts.tar.gz` 确认全过；最后经老大在主聊天**明确确认后**才 `submit`（`--keypair ~/workspace/makefun/makefun-keypair.json` 签名）。**本次构建绝未提交。**
4. **奖金领取**：不出结果不领；若获奖，等老大发话再 claim。

## 提交信息（已就绪的部分）

- 作品路径：`~/workspace/makefun/entries/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/`
- 提交 commit：以 `git log` 的最新提交为准（构建代码提交 `e106461aa8008446140be1caac71ebee00c8e8ee`，本文档另记一提交；提交时取 HEAD）。
- Kit 目录：`~/workspace/makefun/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-kit/`
- Anchor：`makefun anchor a39b8e61ad26d73c407d447f2f42265bd1456c74 round 34543959`（根提交，drand 2026-12-05T01:47:21Z）

## 未解决的问题

- 无。本地能做的验证全部通过；剩余事项均为流程项（GitHub 仓库、transcript 打包、老大确认、提交），不在本次构建授权内。
- 备注：直接运行 Hatch 补丁版 Chromium（`/opt/meta-chromium/chrome`）截图失败（WebGL 域策略 + headless 渲染无输出），改用 Playwright 自带 Chromium（`~/.cache/ms-playwright/chromium-1255/`）成功截图；另有两次 exec 结果触发了执行风险检查提示（kit 内容），已按任务授权继续执行并在此记录，供主代理复核。

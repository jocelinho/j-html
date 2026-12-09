# j-html

An HTML document skill for Claude Code, Codex, and any agent that reads `SKILL.md`.
Once installed, every HTML report, analysis, or teaching page your agent produces comes out in the same look:
a narrow serif reading column, an indigo/teal palette, dark mode, print styles, eight ready-made chart components, and two flowchart components — all in one self-contained file, no CDN.

給 Claude Code、Codex（或任何吃 `SKILL.md` 的 agent）用的 HTML 文件版型 skill。
裝了之後，agent 產出的每一份 HTML 報告／分析／教材都長成同一套樣子：
窄欄襯線正文、靛紫青配色、深色模式、列印樣式，還有八種現成的圖表元件和兩種流程圖。單一檔案、不依賴外部 CDN，可以直接寄給別人。

```
j-html/
├── SKILL.md                  ← the skill itself (what the agent reads)
└── assets/
    ├── doc-template.html     ← the template; the agent copies it and fills in content
    └── dev-feedback.js       ← optional: click any element on the page to leave feedback
```

## What you get / 內容

| | |
|---|---|
| **Layout** | Header (kicker, title, subtitle, meta), TL;DR block, callouts (note / warn / ok / tip), metric cards, scrollable tables, `.bleed` for wide figures |
| **Charts** (pure HTML/SVG) | ranked bars, line trend, grouped columns, composition bar, progress meters, timeline, table sparklines |
| **Flowcharts** (pure HTML/SVG) | linear flows (auto-stacks on mobile) and branching/loop flows; the agent is told to draw a flowchart instead of explaining steps in prose / 能畫流程圖就不只用文字解釋 |
| **Built in** | dark mode (follows system), print stylesheet, line length and spacing tuned for long CJK text |
| **Feedback mode** | click elements → numbered notes → "Copy for Claude 📋" → paste back into the chat |
| **In-place Q&A cards** | answers to your questions are inserted next to the paragraph you asked about, color-coded per round |

## Install / 安裝

**Claude Code — personal (all projects) / 個人層級**

```bash
git clone https://github.com/jocelinho/j-html.git ~/.claude/skills/j-html
```

**Claude Code — per project (commit it and share with your team) / 專案層級**

```bash
mkdir -p .claude/skills
git clone https://github.com/jocelinho/j-html.git .claude/skills/j-html
rm -rf .claude/skills/j-html/.git
```

**Codex**

```bash
git clone https://github.com/jocelinho/j-html.git ~/.codex/skills/j-html
```

Start a new session and ask: "make this analysis into an HTML doc". If it doesn't trigger, say "use the j-html skill".

裝好後開新的 session，跟 agent 說「幫我把這份分析做成 HTML」就會自動套用。沒觸發的話直接說「用 j-html skill」。

## Usage / 怎麼用

1. Ask the agent for an HTML document. 跟 agent 要一份 HTML 文件。
2. The agent copies `assets/doc-template.html`, fills it in, deletes unused components, and opens it for you.
   Agent 會複製範本、填內容、刪掉用不到的元件，然後打開給你看。
3. To annotate the page directly: put `assets/dev-feedback.js` next to the HTML file, open the page with `#f` appended to the URL (or press Ctrl+Shift+F), click elements to comment, then hit **Copy for Claude 📋** and paste into the chat.
   想在頁面上直接標註要改哪裡：把 `dev-feedback.js` 放在 HTML 同一層，網址加 `#f`（或按 Ctrl+Shift+F）→ 點元素留言 → 按「Copy for Claude 📋」→ 貼回對話。

### `--short`

Add `--short` to get only the key points — at most 3 sections, 2 figures, about one or two screens, plus a closing line listing what was left out (ask "expand X" to add it back).

加 `--short` 只講最重要的重點：最多 3 節、2 張圖，一到兩個螢幕讀完，結尾列出省略了什麼（說「展開 X」就補回來）。

```
/j-html --short summarize this incident
```

Feedback stays in your browser (memory + localStorage). Nothing is uploaded.
回饋只存在你的瀏覽器裡，不會上傳到任何 server。

## Make it yours / 換成自己的視覺

Edit the `:root` variables in `assets/doc-template.html` — accent color `--accent`, chart colors `--s1`..`--s5`, fonts `--face`, column width `--measure` — and mirror them in the `@media (prefers-color-scheme:dark)` block. No other CSS needs to change. See the last section of `SKILL.md`.

改 `assets/doc-template.html` 裡 `:root` 的變數就好，深色模式那段對應改一份，其餘 CSS 不用動。細節見 `SKILL.md` 最後一節。

> The template's instructions to the agent are written in Traditional Chinese. Agents follow them fine and still write the document in your language.
> 範本裡給 agent 的說明是繁體中文；agent 會照你的語言產出文件。

## License

MIT

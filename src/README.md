# 源码

- `app.src.js`：主程序（含 three.js）。原始源码丢失后，从压缩版整理恢复，变量名是短名，对照表见 `extra.js` 开头。
- `stories.js`：讲故事（家里人在手机上录音，用微信发过来）和听故事（stories/stories.json 里登记的录音，在对应地方显示 🎧）。
- `play.js`：互动——点压水井压水、点鸡鸭撒米喂食、点家里人搭话、「👦 小时候」小孩视角。
- `play2.js`：互动（二）——烧锅添柴、摇果树捡果子、堆雪人打雪仗、大黄狗跟着走、小时候的游戏（跳房子/滚铁环/抽陀螺/打弹珠）、院子里找东西。
- `people.js`：人物和家禽家畜重做（五官、发型、四季衣服、弯胳膊弯膝盖、眨眼、说话）。每个人的样子在 LOOK 表里改。
- `polish.js`：远近房子、庄稼野草、地面、晾的衣服、影子、菜单收拢、开场镜头。
- `vdata.js`：整个村子的平面数据（房子、院坝、路、田、水塘、树、砖坯场），照 2010 年 11 月的卫星图描的，真实比例，由 `tools/conv10.py` 生成：`python3 conv10.py ../vdata.js`。描的坐标都在 `tools/geo10.py`（单位米，改房子、改路就改这里），漏描的小房子在 `tools/hx10.json`，补的偏房、院坝、灌木在 `tools/auto10.json`，树在 `tools/trees10.json`，`tools/net.py` 把各条路接起来、路口倒圆角（要用到 `roads.py`）。
- `village.js`：按 `vdata.js` 把村子盖起来——地势（`HILL`：路口往西的小下坡、出村的长上坡）、地面底色（随季节重画）、路、水塘和土坡、六百多栋大小房子、各家各户的灯（按时间亮灭）、院墙、树、灌木、砖坯场、沙盘底板、「全村」视角、开场从高处飞到院子。
- `life.js`：村里的人和牲口（下地的、挑担的、老人、小孩、骑车的、拉架子车推独轮车的、手扶拖拉机、牵牛的、鸡鸭狗），沿着路网走，互相让路；几点出门在 `WANT` 里改。还有全村的雨雪、落叶、屋檐滴水、炊烟、晾的衣服、塘边水草、荷叶。
- `extra.js`：2026-12 新加的增强包（远景、树叶、墙面岁月感、水洼、夜晚、按季节穿衣、走路摆手、村子背景声、脚步声、进屋变闷、自动画质）。构建时插进主程序末尾。

构建（在仓库根目录）：

```
npm i esbuild
node src/build.mjs src/app.src.js src/vdata.js src/extra.js src/stories.js src/play.js src/play2.js src/people.js src/village.js src/life.js src/polish.js app.js
python3 src/stamp.py .
```

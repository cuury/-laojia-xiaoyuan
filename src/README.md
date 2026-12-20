# 源码

- `app.src.js`：主程序（含 three.js）。原始源码丢失后，从压缩版整理恢复，变量名是短名，对照表见 `extra.js` 开头。
- `extra.js`：2026-12 新加的增强包（远景、树叶、墙面岁月感、水洼、夜晚、按季节穿衣、走路摆手、村子背景声、脚步声、进屋变闷、自动画质）。构建时插进主程序末尾。

构建（在仓库根目录）：

```
npm i esbuild
node src/build.mjs src/app.src.js src/extra.js app.js
python3 src/stamp.py .
```

// 构建：node build.mjs app.src.js extra.js stories.js … app.js（主程序 + 若干增强文件 → 压缩后的 app.js）
import fs from "fs";
import { transformSync } from "esbuild";
const args = process.argv.slice(2);
const src = args[0], out = args[args.length - 1], extras = args.slice(1, -1);
let a = fs.readFileSync(src, "utf8");
const e = extras.map((f) => fs.readFileSync(f, "utf8")).join("\n");
const mark = 'document.getElementById("boot").style.display = "none";\n})();';
if (!a.includes(mark)) throw new Error("end marker not found");
a = a.replace(mark, 'document.getElementById("boot").style.display = "none";\n' + e + "\n})();");
const r = transformSync(a, { minify: !process.env.DEV, target: "es2018", legalComments: "eof" });
fs.writeFileSync(out, r.code);
console.log("app.js", (r.code.length / 1024) | 0, "KB");

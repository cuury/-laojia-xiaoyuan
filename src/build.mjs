// 构建：src/app.src.js + src/extra.js → dist/app.js（压缩）
import fs from "fs";
import { transformSync } from "esbuild";
const [src, extra, out] = process.argv.slice(2);
let a = fs.readFileSync(src, "utf8");
const e = fs.readFileSync(extra, "utf8");
const mark = 'document.getElementById("boot").style.display = "none";\n})();';
if (!a.includes(mark)) throw new Error("end marker not found");
a = a.replace(mark, 'document.getElementById("boot").style.display = "none";\n' + e + "\n})();");
const r = transformSync(a, { minify: !process.env.DEV, target: "es2018", legalComments: "eof" });
fs.writeFileSync(out, r.code);
console.log("app.js", (r.code.length / 1024) | 0, "KB");

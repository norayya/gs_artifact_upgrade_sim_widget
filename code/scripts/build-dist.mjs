import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import JavaScriptObfuscator from "javascript-obfuscator";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "..");
const workspaceRoot = path.resolve(projectRoot, "..");
const inputHtmlPath = path.join(projectRoot, "dist", "index.html");
const outputDir = path.join(workspaceRoot, "dist");
const outputHtmlPath = path.join(outputDir, "index.html");

if (!fs.existsSync(inputHtmlPath)) {
  throw new Error(`Input HTML not found: ${inputHtmlPath}. Run "vite build" first.`);
}

const rawHtml = fs.readFileSync(inputHtmlPath, "utf8");

let scriptCount = 0;
const transformedHtml = rawHtml.replace(
  /(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi,
  (fullMatch, openTag, code, closeTag) => {
    if (!code.trim()) {
      return fullMatch;
    }

    scriptCount += 1;
    const obfuscated = JavaScriptObfuscator.obfuscate(code, {
      compact: true,
      identifierNamesGenerator: "hexadecimal",
      renameGlobals: false,
      simplify: true,
      stringArray: true,
      stringArrayRotate: true,
      stringArrayShuffle: true,
      stringArrayThreshold: 0.75,
      splitStrings: false,
      controlFlowFlattening: false,
      deadCodeInjection: false,
      selfDefending: false,
      target: "browser",
    }).getObfuscatedCode();

    return `${openTag}${obfuscated}${closeTag}`;
  }
);

if (scriptCount === 0) {
  throw new Error("No inline <script> blocks found in dist/index.html");
}

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(outputHtmlPath, transformedHtml, "utf8");

const inputSize = Buffer.byteLength(rawHtml, "utf8");
const outputSize = Buffer.byteLength(transformedHtml, "utf8");
console.log(`Obfuscated ${scriptCount} inline script block(s).`);
console.log(`Input : ${inputHtmlPath} (${(inputSize / 1024).toFixed(2)} kB)`);
console.log(`Output: ${outputHtmlPath} (${(outputSize / 1024).toFixed(2)} kB)`);

// Gera tokens.css a partir do ODS (Orbity Design System) no repositório Orbity.
// Uso: node scripts/sync-ods.mjs [caminho-do-repo-Orbity]
// Padrão: ../Orbity (repositórios lado a lado). O arquivo gerado é versionado
// para que o GitHub Pages publique o site sem etapa de build.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";

const root = resolve(import.meta.dirname, "..");
const orbity = resolve(process.argv[2] ?? resolve(root, "../Orbity"));
const require = createRequire(resolve(orbity, "package.json"));
const ts = require("typescript");

const source = readFileSync(resolve(orbity, "src/view/theme/tokens.ts"), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
const ods = {};
runInNewContext(compiled.outputText, { exports: ods });

const theme = ods.themes.cosmic;
const c = ods.cosmicColors;
const base = theme.font.body.fontSize;
const rem = (value) => `${value / base}rem`;
const ms = (value) => `${value}ms`;

const tokens = {};
// Cores semânticas do tema cósmico (02-tokens.md, seção 2).
for (const [key, value] of Object.entries(theme.color)) tokens[`color-${key}`] = value;
// Variante cósmica (cosmicTokens.*).
for (const [key, value] of Object.entries(c)) tokens[`cosmic-${key}`] = value;
for (const [key, value] of Object.entries(ods.cosmicBorders)) tokens[`cosmic-border-${key}`] = value;
for (const [key, [from, to]] of Object.entries(ods.cosmicGradients)) {
  tokens[`gradient-${key}`] = `linear-gradient(180deg, ${from}, ${to})`;
}
for (const [key, value] of Object.entries(ods.planetColors)) tokens[`planet-${key}`] = value;
// Espaço.
for (const step of [4, 8, 16, 24, 32]) tokens[`space-${step}`] = rem(ods.primitives[`space-${step}`]);
for (const [key, value] of Object.entries(theme.space)) tokens[`space-${key}`] = rem(value);
// Tipografia.
for (const [key, font] of Object.entries(theme.font)) {
  tokens[`font-${key}-size`] = rem(font.fontSize);
  tokens[`font-${key}-weight`] = font.fontWeight;
  tokens[`font-${key}-line-height`] = String(font.lineHeight / font.fontSize);
}
tokens["font-family"] = `"${theme.font.body.fontFamily}", system-ui, -apple-system, "Segoe UI", sans-serif`;
// Forma, alvo, foco e bordas.
for (const [key, value] of Object.entries(ods.sharedTokens.radius)) tokens[`radius-${key}`] = rem(value);
tokens["target-min-size"] = rem(ods.accessibilityTokens.target.minSize);
tokens["focus-ring-width"] = rem(ods.accessibilityTokens.focus.ringWidth);
tokens["focus-ring-offset"] = rem(ods.accessibilityTokens.focus.ringOffset);
tokens["border-width-thin"] = `${ods.borderTokens.widthThin}px`;
for (const [key, value] of Object.entries(ods.sizeTokens)) {
  if (typeof value === "number") tokens[`size-${key}`] = rem(value);
}
// Sombras (1.2: só o planeta tem brilho colorido).
for (const [key, value] of Object.entries(ods.shadowTokens)) tokens[`shadow-${key}`] = value;
// Movimento.
const m = ods.motionTokens;
tokens["motion-duration-short"] = ms(m.durationShort);
tokens["motion-duration-medium"] = ms(m.durationMedium);
tokens["motion-easing-standard"] = `cubic-bezier(${m.easingStandard.join(", ")})`;
tokens["motion-scale-pressed"] = String(m.scalePressed);
tokens["motion-opacity-pressed"] = String(m.opacityPressed);
tokens["motion-planet-rotation"] = ms(m.planetRotation);
tokens["motion-planet-pulse"] = ms(m.planetPulse);
tokens["motion-twinkle-min"] = ms(m.ambientTwinkleMin);
tokens["motion-twinkle-max"] = ms(m.ambientTwinkleMax);
tokens["motion-planet-ring-orbit"] = ms(m.planetRingOrbit);
tokens["motion-ambient-star-cell"] = String(m.ambientStarCell);
tokens["motion-ambient-shooting-every"] = ms(m.ambientShootingEvery);
tokens["motion-ambient-shooting-duration"] = ms(m.ambientShootingDuration);
tokens["motion-toast-visible"] = ms(m.toastVisible);

// Tokens de componente do tema cósmico (02-tokens.md, seção 3): button, navbar, sheet, progress, achievement.
for (const group of ["button", "navbar", "sheet", "progress", "achievement"]) {
  for (const [key, value] of Object.entries(theme[group])) {
    if (typeof value === "string") tokens[`${group}-${key}`] = value;
    else if (typeof value === "number") {
      tokens[`${group}-${key}`] = /opacity|scale/i.test(key) ? String(value) : rem(value);
    }
  }
}

const name = (key) => key.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const css = `/* Gerado do ODS (Orbity/src/view/theme/tokens.ts, tema cósmico) por scripts/sync-ods.mjs; não editar. */\n:root {\n${Object.entries(tokens)
  .map(([key, value]) => `  --${name(key)}: ${value};`)
  .join("\n")}\n}\n`;
writeFileSync(resolve(root, "tokens.css"), css);

mkdirSync(resolve(root, "assets"), { recursive: true });
for (const file of ["orbity-symbol.svg", "orbity-logo.svg", "orbity-symbol-on-background.png"]) {
  copyFileSync(resolve(orbity, "design-system/images/brand", file), resolve(root, "assets", file));
}
// Planeta recortado (sem a margem do símbolo): mesmo enquadramento que o logo do ODS usa.
const symbol = readFileSync(resolve(orbity, "design-system/images/brand/orbity-symbol.svg"), "utf8");
const crop = symbol.replace(/<svg([^>]*?)width="1024" height="1024" viewBox="0 0 1024 1024"/, '<svg$1width="538" height="360.5" viewBox="243 331.75 538 360.5"');
if (crop === symbol) throw new Error("não consegui recortar orbity-symbol.svg");
writeFileSync(resolve(root, "assets", "orbity-planet.svg"), crop);
// Favicon: quadrado justo em volta do planeta com anel (o símbolo inteiro tem ~45% de margem e fica minúsculo na aba).
const favicon = symbol.replace(/<svg([^>]*?)width="1024" height="1024" viewBox="0 0 1024 1024"/, '<svg$1width="64" height="64" viewBox="236 236 552 552"');
writeFileSync(resolve(root, "assets", "favicon.svg"), favicon);

console.log(`tokens.css gerado com ${Object.keys(tokens).length} tokens de ${orbity}`);

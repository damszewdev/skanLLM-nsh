import { expect, open, test } from "nsh/test";

async function openMain() {
  return open("./App.tsx", {
    width: 1440,
    height: 900,
    platform: "linux",
    storage: { setup_done: "true", settings: JSON.stringify({ language: "pl" }) },
    locale: "pl-PL",
  });
}

test("renders the Qt-like two-column layout with tabs, groups and actions", async () => {
  const app = await openMain();
  expect(app.texts()).toContain("skanllm");
  expect(app.texts()).toContain("Dokumenty wejściowe");
  expect(app.texts()).toContain("Eksport");
  expect(app.texts()).toContain("Postęp");
  expect(app.texts()).toContain("Wynik");
  expect(app.texts()).toContain("Pełny przebieg");
  expect(app.texts()).toContain("Uruchom OCR");
  expect(app.texts()).toContain("Pauza");
  expect(app.texts()).toContain("Ustawienia");
  expect(app.texts()).toContain("Import do OCR");
  expect(app.texts()).toContain("Gotowy OCR (HTML/DocLang)");
  expect(app.texts()).toContain("Wybierz sesję");
});

test("switches input tabs and opens the metadata dialog", async () => {
  const app = await openMain();
  await app.press("role:tab[Gotowy OCR (HTML/DocLang)]");
  expect(app.texts()).toContain("Brak gotowych plików OCR\nDodaj HTML lub DocLang (.dclg).");
  await app.press("role:tab[Wybierz sesję]");
  expect(app.texts()).toContain("Nie wybrano sesji.");
  await app.press("role:tab[Import do OCR]");
  await app.press("Wypełnij");
  expect(app.texts()).toContain("Metadane dokumentu");
  expect(app.texts()).toContain("Pierwsza strona skanu");
  await app.press("Anuluj");
  expect(app.texts()).not.toContain("Metadane dokumentu");
});

test("metadata dialog saves values into the summary", async () => {
  const app = await openMain();
  await app.press("Wypełnij");
  await app.type("id:metadata-title", "Rumo");
  await app.type("id:metadata-author", "Walter Moers");
  await app.press("id:metadata-apply");
  expect(app.texts()).toContain("Rumo · Walter Moers");
  expect(app.texts()).not.toContain("Metadane dokumentu");
});

test("opens settings and fixes dialogs", async () => {
  const app = await openMain();
  await app.press("Ustawienia");
  expect(app.texts()).toContain("Ustawienia skanllm");
  expect(app.texts()).toContain("Rozpoznawanie OCR");
  expect(app.texts()).toContain("Redakcja AI i poprawki");
  expect(app.texts()).toContain("Interfejs, eksport i aplikacja");
  await app.press("Poprawki po OCR…");
  expect(app.texts()).toContain("Poprawki po OCR");
  expect(app.texts()).toContain("Włącz wszystkie");
  await app.press("id:fixes-cancel");
  expect(app.texts()).not.toContain("Włącz wszystkie");
  await app.press("id:settings-close");
  expect(app.texts()).not.toContain("Ustawienia skanllm");
});

test("fixes dialog changes are kept when settings are saved", async () => {
  const app = await openMain();
  await app.press("Ustawienia");
  await app.press("Poprawki po OCR…");
  await app.press("Wyłącz wszystkie");
  await app.press("id:fixes-apply");
  expect(app.texts()).not.toContain("Wyłącz wszystkie");
  await app.press("id:settings-save");
  const saved = JSON.parse(app.storage().settings);
  expect(saved.fixes.strip_tokens).toBe(false);
  expect(saved.fixes.llm_headings).toBe(false);
});

test("switches language in settings and persists it", async () => {
  const app = await openMain();
  await app.press("Ustawienia");
  await app.press("id:settings-language");
  await app.press("English");
  await app.press("id:settings-save");
  expect(app.texts()).toContain("Run OCR");
  expect(app.texts()).toContain("Input documents");
  expect(app.storage().settings).toContain('"language":"en"');
});

test("opens the model manager dialog from settings", async () => {
  const app = await openMain();
  await app.press("Ustawienia");
  await app.press("Modele…");
  expect(app.texts()).toContain("Modele OCR i redaktora");
  await app.press("id:models-close");
  expect(app.texts()).not.toContain("Modele OCR i redaktora");
  await app.press("id:settings-close");
});

test("shows the first-run setup dialog on a fresh profile", async () => {
  const app = await open("./App.tsx", {
    width: 1440,
    height: 900,
    platform: "linux",
    locale: "pl-PL",
  });
  const texts = app.texts();
  const polish = texts.includes("Witamy w skanLLM");
  expect(polish || texts.includes("Welcome to skanLLM")).toBe(true);
  expect(polish ? texts.includes("Wykryty sprzęt") : texts.includes("Detected hardware")).toBe(true);
  await app.press(polish ? "Pomiń" : "Skip");
  expect(app.texts()).not.toContain(polish ? "Witamy w skanLLM" : "Welcome to skanLLM");
  expect(app.storage().setup_done).toBe("true");
});
test("detects the system appearance and persists the theme preference", async () => {
  const app = await openMain();
  await app.setColorScheme("dark");
  await app.press("Ustawienia");
  expect(app.texts()).toContain("Motyw");
  await app.press("id:settings-theme");
  expect(app.texts()).toContain("Systemowy");
  expect(app.texts()).toContain("Jasny");
  expect(app.texts()).toContain("Ciemny");
  await app.press("Ciemny");
  await app.press("id:settings-save");
  const saved = JSON.parse(app.storage().settings);
  expect(saved.theme).toBe("dark");
});

test("restores the previous theme when settings are cancelled", async () => {
  const app = await openMain();
  await app.press("Ustawienia");
  await app.press("id:settings-theme");
  await app.press("Ciemny");
  await app.press("id:settings-close");
  expect(JSON.parse(app.storage().settings).theme).toBeUndefined();
  await app.press("Ustawienia");
  await app.press("id:settings-theme");
  await app.press("Systemowy");
  await app.press("id:settings-save");
  expect(JSON.parse(app.storage().settings).theme).toBe("system");
});
test("persists forced OCR on missed pages", async () => {
  const app = await openMain();
  await app.press("Ustawienia");
  expect(app.texts()).toContain("Wymuś OCR na pominiętych stronach");
  await app.press("id:settings-force-missed-ocr");
  await app.press("id:settings-save");
  const saved = JSON.parse(app.storage().settings);
  expect(saved.force_missed_ocr).toBe(true);
});


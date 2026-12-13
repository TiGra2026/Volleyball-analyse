# Volleyball-Analyse Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Offline-Web-App für Tablets, mit der ein Trainer live Punkte/Eigenfehler pro Spieler:in erfasst und Spiel- sowie Saisonauswertungen (Rangliste, Grafiken, Exporte) erhält.

**Architecture:** Statische Seite aus reinem HTML/CSS/JS (ES-Module, kein Build). Reine Logik (Spielstand, Statistik, Export) in eigenen Modulen ohne DOM, getestet mit `node --test`. UI-Views rendern in ein `<main>`; Zustand wird nach jeder Änderung in IndexedDB gespeichert; ein Service Worker cached alle Dateien für den Offline-Betrieb.

**Tech Stack:** HTML, CSS, JavaScript (ES2022-Module), IndexedDB, Service Worker, SVG, Canvas, Web Share API. Tests: `node --test` (Node ≥ 20), Playwright (vorinstalliert) für einen End-to-End-Durchlauf.

**Spec:** `docs/2026-12-13-volleyball-analyse-design.md`

## Global Constraints

- Keine Laufzeit-Abhängigkeiten, keine CDNs; alles muss nach dem ersten Aufruf offline laufen.
- Oberfläche komplett auf Deutsch, Texte genau wie im Spec: „+ Punkt“, „– Fehler“, „Punkt Gegner“, „🎁 Gegnerfehler“, „Rückgängig“.
- Punktarten: `attack`=„Angriff“, `block`=„Block“, `ace`=„Aufschlag-Ass“.
- Fehlerarten: `attack`=„Angriff“, `serve`=„Aufschlag“, `reception`=„Annahme“, `other`=„Sonstige“.
- Art ist immer optional (`type: null` = „ohne Angabe“).
- Satzregel: Sätze 1–4 bis 25, Satz 5 bis 15, jeweils 2 Punkte Vorsprung; Spielende bei 3 gewonnenen Sätzen; Satz/Spiel manuell beendbar.
- Touch-Ziele ≥ 56 px; Layout für Tablet quer und hoch, nutzbar auf Smartphone.
- Bilanz = Punkte − Fehler.
- Exportformat JSON mit Feld `version: 1`.

## Review Focus

1. **Rückgängig über eine Satzgrenze**: Undo direkt nach Satzende öffnet den Satz wieder mit dem alten Stand (Test in Task 2).
2. **Tablet neu geladen / App geschlossen mitten im Spiel**: beim Öffnen läuft das Spiel mit korrektem Stand weiter (Test in Task 4 und E2E in Task 9).
3. **Ungültige oder fremde Importdatei**: wird mit Meldung abgelehnt, vorhandene Daten bleiben unverändert (Test in Task 5).
4. **Deaktivierte Spieler:in**: erscheint weiter mit Namen in alten Spielen und der Saison, aber nicht mehr als Knopf in neuen Spielen (Tests in Task 3 und Task 6).
5. **Namen mit Komma, Anführungszeichen oder Umlauten im CSV**: korrekt maskiert, UTF-8 mit BOM, damit Excel Umlaute richtig zeigt (Test in Task 5).

---

## Dateistruktur

```
volleyball-app/
  index.html                 App-Hülle, <nav>, <main id="app">
  manifest.webmanifest       Installierbarkeit
  sw.js                      Service Worker (Cache-first)
  icons/icon.svg, icon-192.png, icon-512.png
  css/app.css
  js/
    constants.js             Arten, Labels, Satzregeln
    model.js                 Erzeugen/Ändern von Zustand (rein)
    scoring.js               Spielstand aus Aktionen (rein)
    stats.js                 Ranglisten & Aufschlüsselungen (rein)
    exportImport.js          JSON-Export/Import, CSV (rein)
    charts.js                SVG-Grafiken als Strings (rein)
    store.js                 IndexedDB laden/speichern
    report.js                Spieler-Bericht → PNG, Teilen
    app.js                   Start, Router, Zustand + autosave
    views/roster.js, matchSetup.js, live.js, actions.js,
          analysis.js, season.js, backup.js
  tests/*.test.js            node --test
  tests/e2e/smoke.mjs        Playwright
  package.json               nur Skripte: "test", "e2e", "serve"
```

## Datenmodell (gilt für alle Tasks)

```js
State = {
  version: 1,
  seasons: [{ id, name, createdAt }],
  activeSeasonId,
  players: [{ id, name, number, active: true }],
  matches: [{
    id, seasonId, opponent, date /* 'YYYY-MM-DD' */, home /* true|false|null */,
    playerIds: [id],
    actions: [{ id, t /* ms */, kind, playerId /* oder null */, type /* oder null */ }],
    finished: false
  }],
  lastExportAt /* ms oder null */
}
kind ∈ 'point' | 'error' | 'oppPoint' | 'oppError' | 'endSet' | 'endMatch'
```

Sätze werden nicht gespeichert, sondern aus `endSet`-Markern in `actions` berechnet; damit funktionieren Rückgängig und Korrekturen ohne Sonderfälle.

---

### Task 1: Projektgerüst, Konstanten, Modell

**Files:**
- Create: `package.json`, `js/constants.js`, `js/model.js`, `tests/model.test.js`

**Interfaces:**
- Produces:
  - `POINT_TYPES`, `ERROR_TYPES`: `{key: label}` laut Global Constraints; `setTarget(setNumber) -> 25|15`.
  - `createState() -> State` (mit einer Saison „Saison 1“, aktiv)
  - `addSeason(state, name) -> State` (neue Saison wird aktiv)
  - `addPlayer(state, {name, number}) -> State`, `updatePlayer(state, id, patch) -> State`
  - `createMatch(state, {opponent, date, home, playerIds}) -> {state, matchId}`
  - `addAction(state, matchId, {kind, playerId=null, type=null}) -> State`
  - `undoLast(state, matchId) -> State`
  - `updateAction(state, matchId, actionId, patch) -> State`, `deleteAction(state, matchId, actionId) -> State`
  - `finishMatch(state, matchId) -> State`
  - Alle Funktionen sind unveränderlich (geben neuen Zustand zurück); IDs über `crypto.randomUUID()`.

- [ ] **Step 1:** `git init`; `package.json` mit `"type":"module"` und Skripten `test: node --test tests/`, `serve: npx --yes http-server -c-1 -p 8080 .`, `e2e: node tests/e2e/smoke.mjs`.
- [ ] **Step 2: Failing tests** in `tests/model.test.js`:
  - `createState` hat genau eine aktive Saison, leere Spieler/Spiele, `version === 1`.
  - `addAction` hängt Aktion an; Ursprungszustand unverändert.
  - `undoLast` entfernt die letzte Aktion; bei leerer Liste unverändert.
  - `addAction` mit `kind:'point'` und unbekanntem `type: 'foo'` wirft Fehler; `type:null` erlaubt.
  - `updatePlayer(..., {active:false})` lässt Spieler im Zustand.
  - `createMatch` setzt `seasonId = activeSeasonId`.
- [ ] **Step 3:** Run `npm test` → FAIL.
- [ ] **Step 4:** `constants.js` und `model.js` implementieren.
- [ ] **Step 5:** Run `npm test` → PASS.
- [ ] **Step 6:** Commit „Grundmodell und Konstanten“.

### Task 2: Spielstand-Berechnung

**Files:**
- Create: `js/scoring.js`, `tests/scoring.test.js`

**Interfaces:**
- Consumes: `setTarget` aus `constants.js`.
- Produces:
  - `isSetWon(us, them, setNumber) -> 'us'|'them'|null`
  - `computeScore(match) -> { sets: [{us, them, winner /* 'us'|'them'|null */, closed: bool}], current: {setNumber, us, them}, setsWon: {us, them}, setWonPending: 'us'|'them'|null, matchOver: bool }`
  - Punkt für uns: `point`, `oppError`; für Gegner: `error`, `oppPoint`. `endSet` schließt den laufenden Satz (Gewinner = wer vorne liegt, bei Gleichstand null). `setWonPending` ist gesetzt, wenn der laufende Satz nach Regel gewonnen, aber noch nicht per `endSet` bestätigt ist. `matchOver` bei 3 gewonnenen Sätzen oder `endMatch`.

- [ ] **Step 1: Failing tests:**
  - `isSetWon(25,23,1)==='us'`, `isSetWon(25,24,1)===null`, `isSetWon(27,25,1)==='us'`, `isSetWon(15,13,5)==='us'`, `isSetWon(15,13,4)===null`, `isSetWon(10,15,5)==='them'`.
  - 25 `point`-Aktionen → `setWonPending==='us'`, `current.us===25`; nach `endSet` → `sets[0].closed`, `current.setNumber===2`, `current.us===0`.
  - `oppError` zählt für uns, `error` und `oppPoint` für Gegner.
  - **Undo über Satzgrenze:** 25 Punkte + `endSet`, dann `undoLast` → `current.setNumber===1`, `current.us===25`, `setWonPending==='us'`.
  - Drei Sätze mit `endSet` für uns → `matchOver===true`; `endMatch` nach 1 Satz → `matchOver===true`.
- [ ] **Step 2:** Run `npm test` → FAIL.
- [ ] **Step 3:** Implementieren.
- [ ] **Step 4:** Run `npm test` → PASS.
- [ ] **Step 5:** Commit „Spielstand-Berechnung“.

### Task 3: Statistik & Ranglisten

**Files:**
- Create: `js/stats.js`, `tests/stats.test.js`

**Interfaces:**
- Consumes: `POINT_TYPES`, `ERROR_TYPES`.
- Produces:
  - `playerLine(matches, player) -> { playerId, name, number, matches /* Anzahl Spiele mit player in playerIds */, points, errors, balance, pointsByType: {attack, block, ace, none}, errorsByType: {attack, serve, reception, other, none}, avgPoints, avgErrors, avgBalance }`
  - `ranking(matches, players, sortKey='balance', dir='desc') -> playerLine[]` – enthält jede:n Spieler:in, die in mindestens einem der `matches` in `playerIds` steht (auch inaktive), sortiert; Gleichstand nach `points` desc, dann `number` asc.
  - `teamBreakdown(matches) -> { ownPoints, giftPoints /* oppError */, ownErrors, oppPoints, errorsByType, pointsByType }`
  - `scoreProgression(match) -> [{ setNumber, points: [{us, them}] }]` (Stand nach jeder Punkt-Aktion)
  - `playerTrend(matches, playerId) -> [{ matchId, date, opponent, points, errors, balance }]` nach Datum aufsteigend, nur Spiele mit Spieler:in.

- [ ] **Step 1: Failing tests:**
  - Zwei Spieler, Aktionen mit und ohne Art → korrekte Summen, `none` zählt fehlende Arten, `balance = points - errors`.
  - Spieler:in im Spiel ohne Aktion steht mit 0/0/0 in der Rangliste; Spieler:in nicht in `playerIds` fehlt.
  - `avgPoints` teilt nur durch Spiele, in denen die Person dabei war.
  - Inaktive:r Spieler:in erscheint in `ranking` alter Spiele.
  - Sortierung nach `errors` asc; Gleichstand-Regel.
  - `teamBreakdown`: `giftPoints` zählt `oppError`, `oppPoints` zählt `oppPoint`.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implementieren. **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit „Statistik und Ranglisten“.

### Task 4: Speicherung & App-Hülle

**Files:**
- Create: `js/store.js`, `js/app.js`, `index.html`, `css/app.css`, `tests/store.test.js`

**Interfaces:**
- Consumes: `createState`.
- Produces:
  - `store.js`: `loadState(backend) -> Promise<State>` (liefert `createState()` wenn leer), `saveState(backend, state) -> Promise<void>`, `idbBackend()` (IndexedDB, DB „volleyball“, Store „state“, Schlüssel „main“), `memoryBackend()` für Tests. Backend-Schnittstelle: `{ get(): Promise<string|null>, set(str): Promise<void> }`.
  - `app.js`: `getState()`, `setState(next)` (speichert sofort), `navigate(route, params)`; Routen `#/kader`, `#/spiel/neu`, `#/live/:id`, `#/aktionen/:id`, `#/auswertung/:id`, `#/saison`, `#/sicherung`. Beim Start: läuft ein Spiel mit `finished:false`, direkt `#/live/:id` öffnen.
  - Views exportieren `render(root, ctx)` mit `ctx = { state, setState, navigate, params }`.

- [ ] **Step 1: Failing test:** `saveState` → `loadState` mit `memoryBackend` liefert gleichen Zustand (inkl. laufendem Spiel mit Aktionen); leeres Backend → `createState()`-Form.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implementieren; `index.html` mit Navigation (Kader, Neues Spiel, Saison, Sicherung) und `css/app.css` (große Touch-Ziele, hoher Kontrast). **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit „Speicherung und App-Hülle“.

### Task 5: Export, Import, CSV

**Files:**
- Create: `js/exportImport.js`, `tests/exportImport.test.js`

**Interfaces:**
- Consumes: `playerLine`, `playerTrend`.
- Produces:
  - `exportAll(state) -> string` (JSON, `{app:'volleyball-analyse', version:1, exportedAt, data: State}`)
  - `importAll(text) -> {ok:true, state} | {ok:false, error /* deutscher Text */}`
  - `playerCsv(matches, player) -> string` – eine Zeile pro Spiel: `Datum;Gegner;Punkte;Fehler;Bilanz;` + je Art eine Spalte, Semikolon-getrennt, UTF-8-BOM `﻿` am Anfang.
  - `downloadOrShare(filename, mime, content)` – Web Share API mit Datei, sonst Download.

- [ ] **Step 1: Failing tests:**
  - `importAll(exportAll(s)).state` deep-equals `s`.
  - Kein JSON, falsches `app`, `version: 99`, fehlende `players` → `ok:false` mit Meldung.
  - CSV beginnt mit BOM; Gegner `Müller, "Die Netten"` wird als `"Müller, ""Die Netten"""` maskiert.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implementieren. **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit „Export, Import, CSV“.

### Task 6: Kader & Spiel anlegen

**Files:**
- Create: `js/views/roster.js`, `js/views/matchSetup.js`

**Interfaces:**
- Consumes: `addPlayer`, `updatePlayer`, `addSeason`, `createMatch`.
- Produces: Views `roster` (Liste, Hinzufügen Name + Nummer, Bearbeiten, Aktiv-Schalter, neue Saison beginnen) und `matchSetup` (Gegner, Datum vorbelegt heute, Heim/Auswärts optional, Häkchen nur für aktive Spieler:innen, alle vorausgewählt; „Spiel starten“ → `#/live/:id`).

- [ ] **Step 1:** Implementieren.
- [ ] **Step 2:** Manuell prüfen mit `npm run serve` und Playwright-Screenshot (Tablet 1024×768): Spieler anlegen, deaktivieren, in Spiel-Anlage nicht mehr sichtbar.
- [ ] **Step 3:** Commit „Kader und Spielanlage“.

### Task 7: Live-Erfassung & Aktionsliste

**Files:**
- Create: `js/views/live.js`, `js/views/actions.js`

**Interfaces:**
- Consumes: `addAction`, `undoLast`, `updateAction`, `deleteAction`, `finishMatch`, `computeScore`, `POINT_TYPES`, `ERROR_TYPES`.
- Produces:
  - `live`: Kopfzeile mit Satz, Stand „WIR x : y GEGNER“, Sätze, „Rückgängig“. Spielerkacheln (`#Nr Name`, nach Nummer). Nach Auswahl: „+ Punkt“ / „– Fehler“. Danach Art-Leiste für 5 s (Antippen setzt `type` der eben angelegten Aktion per `updateAction`; neue Eingabe schließt sie). Unten „🎁 Gegnerfehler“ und „Punkt Gegner“. Bei `setWonPending`: Dialog „Satz beendet? x:y“ → Bestätigen fügt `endSet` an, „Weiter spielen“ nicht. Menü: „Satz beenden“, „Spiel beenden“ (→ `endMatch` + `finishMatch` → `#/auswertung/:id`, danach Hinweis „Daten sichern?“), „Aktionsliste“.
  - `actions`: chronologische Liste mit Satz, Stand, Spieler:in, Art; je Eintrag Art ändern, Spieler:in ändern, löschen.

- [ ] **Step 1:** Implementieren.
- [ ] **Step 2:** Manuell mit Playwright (1024×768 und 768×1024): 2-Tap-Eingabe, Art-Leiste, Gegnerfehler zählt für uns, Undo, Satzende-Dialog, Reload mitten im Spiel öffnet Live-Ansicht mit gleichem Stand.
- [ ] **Step 3:** Commit „Live-Erfassung und Aktionsliste“.

### Task 8: Grafiken, Auswertungen, Spieler-Bericht, Sicherung

**Files:**
- Create: `js/charts.js`, `tests/charts.test.js`, `js/views/analysis.js`, `js/views/season.js`, `js/views/backup.js`, `js/report.js`

**Interfaces:**
- Consumes: alles aus `stats.js`, `exportImport.js`.
- Produces:
  - `charts.js`: `stackedBars(rows: [{label, segments:[{value, color, label}]}], opts) -> string` (SVG), `lineChart(series: [{label, color, values:number[]}], xLabels, opts) -> string`, `donut(parts: [{label, value, color}]) -> string`. Jede Grafik mit Achsenbeschriftung und Legende; leere Daten → SVG mit Text „Noch keine Daten“.
  - `analysis`: Rangliste (Spalten #, Name, Punkte, Fehler, Bilanz; Spaltenkopf tippen sortiert), Balken Punkte/Fehler pro Spieler:in gestapelt nach Art, Fehlerverteilung nach Art, Herkunft Gegnerpunkte (Eigenfehler vs. Punkt Gegner), Herkunft unserer Punkte (selbst erspielt vs. 🎁 geschenkt), Spielstandsverlauf je Satz.
  - `season`: Saison-Auswahl (aktive vorausgewählt, alte einsehbar), Liste der Spiele der Saison (Tippen → `#/auswertung/:id`), Saison-Rangliste mit Summen und Ø pro Spiel; Tippen auf Spieler:in → Verlauf `lineChart` und Aufschlüsselung nach Art; Knopf „Bericht teilen“.
  - `report.js`: `renderPlayerReport(player, matches, scope /* 'match'|'season' */) -> Promise<Blob /* image/png */>` – SVG → Image → Canvas 1080×1350, mit Name, Nummer, Kennzahlen, Grafik; `sharePlayerReport(...)` nutzt `downloadOrShare`, zusätzlich „CSV“.
  - `backup`: „Alle Daten exportieren“, „Daten importieren“ (Rückfrage vor dem Ersetzen, Fehlermeldung bei ungültiger Datei), Anzeige „Zuletzt gesichert: …“ bzw. Warnung „Noch nie gesichert“; setzt `lastExportAt`.

- [ ] **Step 1: Failing tests** `charts.test.js`: Ausgabe beginnt mit `<svg`, enthält Legendentext, leere Daten enthalten „Noch keine Daten“.
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** `charts.js` implementieren. **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Views und Bericht implementieren; manuell mit Playwright: Auswertung nach Testspiel, Sortierung, PNG wird erzeugt (Download im Headless-Browser), Import einer ungültigen Datei zeigt Meldung.
- [ ] **Step 6:** Commit „Auswertungen, Bericht, Sicherung“.

### Task 9: Offline, Installierbarkeit, End-to-End-Test

**Files:**
- Create: `sw.js`, `manifest.webmanifest`, `icons/*`, `tests/e2e/smoke.mjs`
- Modify: `index.html` (Manifest, SW-Registrierung)

**Interfaces:**
- Produces: Service Worker mit Cache-Name `vb-v1` und Liste aller App-Dateien; Cache-first, neue Version beim Ändern des Cache-Namens.

- [ ] **Step 1:** `tests/e2e/smoke.mjs` (Playwright, 1024×768): Spieler anlegen → Spiel starten → 25× „+ Punkt“ → Satzende bestätigen → 1 Fehler mit Art „Aufschlag“, 1 „🎁 Gegnerfehler“ → Seite neu laden → Stand „WIR 1 : 1“ in Satz 2 sichtbar → Spiel beenden → Rangliste zeigt Spieler:in mit 25/1/24 → Offline-Modus (`context.setOffline(true)`) und Reload → App lädt.
- [ ] **Step 2:** Run `npm run serve` (Hintergrund) und `npm run e2e` → FAIL (kein SW).
- [ ] **Step 3:** `sw.js`, Manifest, Icons, Registrierung umsetzen.
- [ ] **Step 4:** `npm test && npm run e2e` → alles PASS.
- [ ] **Step 5:** Commit „Offline-Betrieb und E2E-Test“.

### Task 10: Bereitstellung

- [ ] **Step 1:** Mit dem Trainer klären: GitHub Pages (Repo-Name) oder anderer Ort.
- [ ] **Step 2:** Veröffentlichen; Adresse auf dem Tablet öffnen, „Zum Startbildschirm hinzufügen“, Flugmodus-Test.
- [ ] **Step 3:** Kurze Anleitung `README.md` (Installieren, Sichern, Neue Saison).

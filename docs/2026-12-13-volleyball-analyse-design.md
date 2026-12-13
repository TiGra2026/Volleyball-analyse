# Volleyball-Analyse – Design

Stand: 13.12.2026 · Status: freigegeben

## 1. Zweck

Ein Trainer erfasst **während des Spiels am Spielfeldrand** auf einem Tablet,
welche Spieler:innen Punkte machen und Eigenfehler begehen. Nach dem Spiel
und über die Saison hinweg zeigt die App **Ranglisten und Grafiken**, damit
der Trainer erkennt, wer wie punktet und wo Fehler entstehen. Einzelne
Spieler:innen bekommen ihre eigenen Daten zugeschickt.

## 2. Ziele

- Eingabe im Spiel in **1–2 Taps**, ohne den Blick lange vom Feld zu nehmen.
- **Saison-Daten**: Kader einmal anlegen, alle Spiele bleiben gespeichert.
- Auswertung pro Spiel und pro Saison: Rangliste + Grafiken.
- **Läuft offline** in der Halle.
- **Export/Import** der gesamten Daten (Sicherung, Gerätewechsel).
- **Spieler-Export**: individueller Bericht für eine:n Spieler:in zum Verschicken.

## 3. Nicht-Ziele

- Keine Videoanalyse, keine Positions-/Rotationsverfolgung, keine Feldskizzen.
- Kein Login, kein Server, keine Synchronisierung zwischen Geräten.
- Keine Statistik für den Gegner außer dem Gegnerpunkt.
- Keine Wechsel-/Einsatzzeiterfassung.

## 4. Anti-Ziele (wäre ein Fehlschlag, auch wenn es „funktioniert“)

- Die Eingabe ist so langsam oder fummelig, dass der Trainer Ballwechsel verpasst.
- Ein Fehltipp lässt sich nicht schnell korrigieren.
- Daten gehen unbemerkt verloren.

## 5. Rahmenbedingungen

- Gerät: **Tablet im Browser** (quer und hoch nutzbar), auch Smartphone soll funktionieren.
- Offline-fähig; keine externen Bibliotheken/CDNs zur Laufzeit.
- Daten enthalten Namen von Spieler:innen → bleiben lokal auf dem Gerät.

## 6. Ansätze (entschieden)

| Ansatz | Vorteile | Nachteile |
|---|---|---|
| **A) Offline-Web-App, Daten lokal, Export/Import** ✅ gewählt | kein Login/Server/Kosten, schnell umgesetzt, offline | Datenverlust bei gelöschten Browserdaten ohne Export |
| B) Web-App mit Server, Login, Sync | mehrere Geräte/Personen, kein Datenverlust | Server, Konten, Datenschutz, Sync-Probleme, Kosten |
| Native App | – | vom Trainer ausgeschlossen (Browser gewünscht) |

Gewählt wurde A, weil ein Trainer mit einem Tablet keinen Server braucht
und A sich später zu B ausbauen lässt. Das Risiko „Datenverlust“ wird
durch Export-Erinnerungen abgefedert.

## 7. Was die App macht

### 7.1 Kader & Saison
- Saison anlegen (Name, z. B. „Saison 2026/27“). Eine Saison ist aktiv; neue
  Saison kann begonnen werden, alte bleiben einsehbar.
- Spieler:innen: Name, Rückennummer. Bearbeiten, deaktivieren (statt löschen,
  damit alte Spiele erhalten bleiben).

### 7.2 Spiel anlegen
- Gegner, Datum, Heim/Auswärts (optional).
- Auswahl, welche Spieler:innen aus dem Kader dabei sind (Standard: alle aktiven).

### 7.3 Live-Erfassung (Kernbildschirm)

```
┌──────────────────────────────────────────────────────────┐
│ Satz 2   WIR 14 : 12 GEGNER        Sätze 1:0   [↶ Rückg.] │
├──────────────────────────────────────────────────────────┤
│ [#3 Mia ] [#5 Tom ] [#7 Lena] [#9 Ali ] [#11 Jo ] [#12 Sam]│
│ [#14 Kim] [#17 Ben] ...                                    │
├──────────────────────────────────────────────────────────┤
│  ausgewählt: #7 Lena                                       │
│  [   + PUNKT   ]            [   – FEHLER   ]               │
├──────────────────────────────────────────────────────────┤
│   [ 🎁 GEGNERFEHLER ]          [ PUNKT GEGNER ]            │
└──────────────────────────────────────────────────────────┘
```

- Spieler:in antippen → **+ Punkt** oder **– Fehler**. Fertig (2 Taps).
- Danach erscheint für einige Sekunden eine **optionale Art-Leiste**:
  - Punkt: `Angriff | Block | Aufschlag-Ass`
  - Fehler: `Angriff | Aufschlag | Annahme | Sonstige`
  Ignoriert man sie, bleibt die Art „ohne Angabe“.
- **Punkt Gegner**: Gegner erhält einen Punkt, niemand wird belastet.
- **🎁 Gegnerfehler** (Geschenk-Symbol): wir erhalten einen Punkt durch einen
  Fehler des Gegners, niemand wird gutgeschrieben.
- Spielstand: **+ Punkt** und **Gegnerfehler** → Punkt für uns;
  **– Fehler** und **Punkt Gegner** → Punkt für Gegner.
- **Rückgängig** nimmt die letzte Aktion zurück (mehrfach möglich).
- Satzende automatisch nach Volleyball-Regeln (25, im 5. Satz 15, je 2 Punkte
  Vorsprung); Satzwechsel wird bestätigt, Spielende bei 3 gewonnenen Sätzen.
  Satz/Spiel kann auch manuell beendet werden (z. B. Freundschaftsspiel).
- **Aktionsliste**: alle Aktionen des Spiels; dort Art nachtragen, Spieler:in
  korrigieren oder Aktion löschen.
- Jeder Tap wird sofort gespeichert (Absturz/Akku leer → nichts verloren).

### 7.4 Auswertung Spiel
- **Rangliste** pro Spieler:in: Punkte, Fehler, **Bilanz (Punkte − Fehler)**;
  sortierbar nach jeder Spalte.
- Grafiken:
  - Balken pro Spieler:in: Punkte und Fehler, gestapelt nach Art.
  - Fehlerverteilung der Mannschaft nach Art.
  - Spielstandsverlauf je Satz (Linie).
  - Woher die Gegnerpunkte kommen: durch unsere Eigenfehler vs. durch
    gutes Spiel des Gegners (Gegnerpunkt-Knopf).
  - Woher unsere Punkte kommen: selbst erspielt vs. geschenkt (Gegnerfehler).

### 7.5 Auswertung Saison
- Saison-Rangliste (Summen und Ø pro Spiel) über alle Spiele.
- Pro Spieler:in: Verlauf Punkte/Fehler/Bilanz über die Spiele (Linie),
  Aufschlüsselung nach Art.

### 7.6 Export / Import
- **Gesamtexport** als Datei (JSON) über Teilen/Herunterladen; **Import**
  ersetzt nach Rückfrage die Daten auf dem Gerät.
- Nach jedem Spielende Hinweis „Daten sichern?“; in der Übersicht steht,
  wann zuletzt gesichert wurde.
- **Spieler-Export**: pro Spieler:in ein Bericht (Spiel oder Saison) mit Zahlen
  und Grafik, als **Bild (PNG)** über das Teilen-Menü des Tablets
  (WhatsApp, Mail, …). Zusätzlich als **CSV** für Tabellenprogramme.

## 8. Entscheidungen zum Bau (vom Trainer gesetzt)
- Offline-Web-App im Browser, installierbar auf dem Startbildschirm.
- Daten nur lokal, Export/Import als Datei.

## 9. Meine Entscheidungen (bitte prüfen)
- Punktarten Angriff/Block/Aufschlag-Ass (Fehlerarten vom Trainer vorgegeben).
- Bilanz = Punkte − Fehler als Hauptkennzahl der Rangliste.
- Spieler-Export als PNG-Bild (lässt sich am einfachsten per Messenger
  verschicken) plus CSV.
- Satzregeln Standard (Best of 5), manuell übersteuerbar.
- Technik: reines HTML/CSS/JavaScript ohne Build-Schritt, Grafiken selbst als
  SVG gezeichnet (keine Fremdbibliotheken → sicher offline), Speicherung im
  Browser (IndexedDB), Service Worker für Offline-Betrieb.

## 10. Dem Bauenden überlassen
- Farben/Gestaltung (große Touch-Ziele ≥ 56 px, gut lesbar in heller Halle).
- Dauer der Art-Leiste, genaue Formulierungen.
- Datenformat des Exports (mit Versionsnummer für spätere Änderungen).

## 11. Offen: Bereitstellung
Eine installierbare Offline-Web-App muss einmal über eine HTTPS-Adresse
geöffnet werden. Vorschlag: kostenlos über **GitHub Pages**. Alternativen
werden beim Planen geklärt.

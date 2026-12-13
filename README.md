# Volleyball-Analyse

Offline-Web-App für Trainer:innen: Punkte und Eigenfehler pro Spieler:in live am Spielfeldrand erfassen,
danach Rangliste, Grafiken, Saison-Verlauf und Einzelberichte.

## Benutzen
- Lokal testen: `npm run serve` und `http://localhost:8080` öffnen.
- Auf dem Tablet: Adresse einmal mit Internet öffnen, dann „Zum Startbildschirm hinzufügen“. Danach läuft die App auch ohne Netz.
- Daten liegen nur im Browser des Geräts. Regelmäßig unter **Sicherung** exportieren (Datei in Cloud/Mail).
- Neue Saison: unter **Kader** „Neue Saison beginnen“. Alte Saisons bleiben unter **Saison** einsehbar.

## Entwickeln
- `npm test` – Logik-Tests (Node ≥ 20)
- `npm run e2e` – kompletter Durchlauf im Browser inkl. Offline-Test (Playwright)
- Nach Änderungen an App-Dateien in `sw.js` den Wert `CACHE` erhöhen, sonst sehen Geräte die alte Version.

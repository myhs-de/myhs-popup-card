# MYHS Popup Card

Eigenständige Popup-Engine für Home Assistant. MYHS Navigation Bar stellt weiterhin den Header und die Navigation bereit; die Popup-Engine, Layout, Farbverläufe und Menü-Historie liegen jetzt hier.

## Installation / Migration

1. In HACS dieses Repository `https://github.com/myhs-de/myhs-popup-card` als **Dashboard**-Repository hinzufügen und installieren.
2. In den Lovelace-Ressourcen sicherstellen, dass `/hacsfiles/myhs-popup-card/myhs-popup-card.js` als JavaScript-Modul geladen wird.
3. Anschließend MYHS Navigation Bar **1.66.3**, MYHS Entity Card **1.158.8** und MYHS Control Card **1.18.3** installieren. Die bisherige Navigation enthält die ältere Popup-Engine; erst nach dem gemeinsamen Update wird ausschließlich diese Engine verwendet. Browser/App vollständig neu laden.
4. Bestehende `custom:myhs-popup-card`-Konfigurationen, Hashes und Aktionen bleiben erhalten. Keine Umbenennung der YAML erforderlich.

## Referenzlayout

- 16 px Außenabstand, 12 px Kachelabstand, 140 px Zweispalten-Auswahlkacheln, 65 px Standardzeilen.
- 56 px Bedienleiste, 67 px Randbuttons, 44 px Zeilenaktionen.
- Hell-/Dunkel-Palette und verlaufende Licht-, Heizungs-, Klima- und Medien-Hintergründe.
- Heizungs- und Klimadetails mit tatsächlicher Ist-Temperatur (wenn vom Climate-Entity bereitgestellt), Status und unveränderten Modus-Kacheln. Bei der fünfteiligen Heizungsleiste bleibt der Sollwert mit den bestehenden Minus/Plus-Aktionen erhalten; kein erfundener Zeitplan.
- Referenzmodi gelten für das Referenztheme. Bestehende explizite Kartenstile, Automationen und Aktionen bleiben erhalten.

## Beispiel

```yaml
type: custom:myhs-popup-card
hash: '#licht'
cards:
  - type: custom:myhs-header-card
    title: Licht
    button: close
```

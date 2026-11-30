# Obelisk voor Stellar Studio

Je Obelisk-websites beheren vanuit Stellar Studio: bezoekers, inzendingen, verstuurde mails, abonnees, pagina's, media, redirects, SEO- en kwaliteitsrapporten en taken.

## Installeren

Open **Extensies** in Stellar Studio, zoek **Obelisk** van **Ster-Software** en kies **Installeren**.

Voor handmatige installatie: pak het bronarchief van een release uit in `~/.stellar/extensions/@ster-software/obelisk/`, met `manifest.json` direct in die map.

## Gebruik

Klik op het Obelisk-icoon in de activiteitenbalk en log in met je Obelisk-account (met tweestapsverificatie als die aanstaat). Kies bovenin een website door in het websiteveld te typen.

- **Website:** dashboard, inzendingen (zoeken, per formulier, exporteren), verstuurde mails (de mislukte apart) en abonnees.
- **Inhoud:** pagina's (een concept publiceren of weggooien), media en redirects.
- **Onderhoud:** SEO- en kwaliteitsrapporten starten, en taken nu uitvoeren.

Een inzending kun je in een nieuwe chat bespreken. Bij een nieuwe inzending op de gekozen website krijg je een melding, en bij **Automatiseringen** staat de trigger **Nieuwe inzending op een Obelisk-website**.

Het serveradres staat in de instellingen van de extensie (standaard `https://obelisk.stersoftware.com`).

## Vereisten en toegang

Stellar Studio 2.0 of nieuwer en een Obelisk-account dat websites beheert. De extensie praat met de API van Obelisk; het token van je sessie blijft in de opslag van de extensie op je eigen computer. Exports komen in je map Downloads. Toegangsrechten zijn informatief; extensies draaien met de rechten van Stellar.

Broncode: https://github.com/Ster-Software/stellar-obelisk

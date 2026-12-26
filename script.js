// ========================================
// INSTELLINGEN
// ========================================

const FEEST_DUUR = 25000;
const GELUID_VOLUME = 0.35;

const MUZIEK = {
    levels: "audio/levels.mp3",
    titanium: "audio/titanium.mp3",
    finalcountdown: "audio/finalcountdown.mp3",
    happynewyear: "audio/happynewyear.mp3"
};

const LENGTES = {
    levels: 338,
    titanium: 248,
    finalcountdown: 301
};

const STILTE_DUUR = 10;

// ========================================
// WEBSITE STARTEN
// ========================================

function startWebsite() {

    const klok = document.getElementById("klok");
    const titel = document.getElementById("titel");
    const subtitel = document.getElementById("subtitel");
    const bericht = document.getElementById("bericht");

    const canvas = document.getElementById("animaties");
    const sterren = document.getElementById("sterren");
    const inhoud = document.querySelector(".inhoud");

    if (!klok) {
        console.error("Het element met id klok ontbreekt.");
        return;
    }

    // ========================================
    // VARIABELEN
    // ========================================

    let feestBezig = false;
    let testBezig = false;
    let geluidToegestaan = false;

    let testNummer = 0;
    let testEinde = 0;
    let feestTimer = null;

    let actiefNummer = null;
    let muziekMiddernacht = null;

    let vuurwerk = [];
    let confetti = [];
    let laatsteVuurwerk = 0;

    const audioSpelers = {};

    for (const naam of Object.keys(MUZIEK)) {
        const speler = new Audio(MUZIEK[naam]);
        speler.preload = "auto";
        audioSpelers[naam] = speler;
    }

    const vuurwerkGeluid = new Audio("audio/vuurwerk.mp3");
    vuurwerkGeluid.preload = "auto";
    vuurwerkGeluid.volume = GELUID_VOLUME;

    // ========================================
    // BELGISCHE TIJD
    // ========================================

    const belgischeTijd = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Brussels",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23"
    });

    function belgischJaar() {
        const delen = belgischeTijd.formatToParts(new Date());

        return Number(
            delen.find(deel => deel.type === "year").value
        );
    }

    function belgischeDatum(jaar, maand, dag, uur, minuut, seconde) {
        const gewenst = Date.UTC(
            jaar, maand - 1, dag, uur, minuut, seconde
        );

        let gok = gewenst;

        for (let i = 0; i < 4; i++) {
            const delen = belgischeTijd.formatToParts(new Date(gok));
            const waarden = {};

            for (const deel of delen) {
                waarden[deel.type] = Number(deel.value);
            }

            const waargenomen = Date.UTC(
                waarden.year,
                waarden.month - 1,
                waarden.day,
                waarden.hour,
                waarden.minute,
                waarden.second
            );

            gok += gewenst - waargenomen;
        }

        return new Date(gok);
    }

    function volgendNieuwjaar() {
        return belgischeDatum(
            belgischJaar() + 1, 1, 1, 0, 0, 0
        );
    }

    let doelDatum = volgendNieuwjaar();

    // ========================================
    // COUNTDOWN
    // ========================================

    function formatKlok(milliseconden) {
        const totaal = Math.max(
            0, Math.ceil(milliseconden / 1000)
        );

        const dagen = Math.floor(totaal / 86400);
        const uren = Math.floor((totaal % 86400) / 3600);
        const minuten = Math.floor((totaal % 3600) / 60);
        const seconden = totaal % 60;

        return [
            dagen,
            uren,
            minuten,
            seconden
        ].map(getal => String(getal).padStart(2, "0")).join(" : ");
    }

    function updateKlok() {
        if (feestBezig) return;

        if (testBezig) {
            klok.textContent = formatKlok(testEinde - Date.now());
            return;
        }

        const verschil = doelDatum.getTime() - Date.now();

        if (verschil <= 0) {
            startFeest(doelDatum, false);
            return;
        }

        klok.textContent = formatKlok(verschil);
    }

    updateKlok();
    setInterval(updateKlok, 100);

    // ========================================
    // MUZIEKSCHEMA ECHTE NIEUWJAAR
    // ========================================

    function maakMuziekschema(middernacht) {
        const nieuwjaar = middernacht.getTime();

        const eindeFinal = nieuwjaar - STILTE_DUUR * 1000;
        const startFinal = eindeFinal - LENGTES.finalcountdown * 1000;
        const startTitanium = startFinal - LENGTES.titanium * 1000;
        const startLevels = startTitanium - LENGTES.levels * 1000;

        return [
            {
                naam: "levels",
                start: startLevels,
                einde: startTitanium
            },
            {
                naam: "titanium",
                start: startTitanium,
                einde: startFinal
            },
            {
                naam: "finalcountdown",
                start: startFinal,
                einde: eindeFinal
            },
            {
                naam: "happynewyear",
                start: nieuwjaar,
                einde: nieuwjaar + 3600000
            }
        ];
    }

    // ========================================
    // MUZIEK AFSPELEN
    // ========================================

    function stopAlleMuziek() {
        for (const speler of Object.values(audioSpelers)) {
            speler.pause();
        }

        actiefNummer = null;
    }

    function stopVuurwerkGeluid() {
        vuurwerkGeluid.pause();
        vuurwerkGeluid.currentTime = 0;
    }

    function speelNummer(naam, startTijd) {
        if (!geluidToegestaan) return;
        if (actiefNummer === naam) return;

        stopAlleMuziek();

        const speler = audioSpelers[naam];

        if (!speler) return;

        actiefNummer = naam;

        const verstreken = Math.max(
            0, (Date.now() - startTijd) / 1000
        );

        try {
            speler.currentTime = verstreken;

            speler.play().catch(fout => {
                console.error("Muziek kon niet starten:", naam, fout);
            });

        } catch (fout) {
            console.error(fout);
        }
    }

    function controleerMuziek() {
        if (!geluidToegestaan || testBezig) return;

        const nu = Date.now();

        let middernacht = doelDatum;

        if (
            muziekMiddernacht &&
            nu < muziekMiddernacht.getTime() + 3600000
        ) {
            middernacht = muziekMiddernacht;
        }

        const huidig = maakMuziekschema(middernacht).find(
            nummer => nu >= nummer.start && nu < nummer.einde
        );

        if (huidig) {
            speelNummer(huidig.naam, huidig.start);
        } else if (actiefNummer !== null) {
            stopAlleMuziek();
        }
    }

    function startVuurwerkGeluid() {
        if (!geluidToegestaan) return;

        vuurwerkGeluid.currentTime = 0;
        vuurwerkGeluid.volume = GELUID_VOLUME;

        vuurwerkGeluid.play().catch(fout => {
            console.error("Vuurwerkgeluid:", fout);
        });
    }

    // ========================================
    // GELUID TOESTAAN
    // ========================================

    if (inhoud) {
        const knop = document.createElement("button");

        knop.type = "button";
        knop.id = "geluidToestemmingKnop";
        knop.textContent = "🔊 Geluid toestaan voor nieuwjaar";

        knop.style.marginTop = "15px";
        knop.style.padding = "12px 20px";
        knop.style.borderRadius = "30px";
        knop.style.border = "none";
        knop.style.cursor = "pointer";
        knop.style.position = "relative";
        knop.style.zIndex = "20";

        inhoud.appendChild(knop);

        knop.addEventListener("click", async function () {
            knop.disabled = true;

            const spelers = [
                ...Object.values(audioSpelers),
                vuurwerkGeluid
            ];

            try {
                const pogingen = spelers.map(speler => {
                    speler.muted = true;
                    return speler.play();
                });

                const resultaten = await Promise.allSettled(pogingen);

                for (const speler of spelers) {
                    speler.pause();
                    speler.currentTime = 0;
                    speler.muted = false;
                }

                if (resultaten.some(r => r.status === "rejected")) {
                    throw new Error("Een audiobestand kon niet starten.");
                }

                geluidToegestaan = true;
                knop.textContent = "✓ Geluid ingesteld voor nieuwjaar";

                controleerMuziek();

            } catch (fout) {
                for (const speler of spelers) {
                    speler.pause();
                    speler.muted = false;
                }

                knop.textContent = "Probeer opnieuw geluid toe te staan";
                knop.disabled = false;
                console.error(fout);
            }
        });
    }

    // ========================================
    // TESTPANEEL
    // ========================================

    const parameters = new URLSearchParams(window.location.search);
    let status = null;

    function testStatus(tekst) {
        if (status) {
            status.textContent = tekst;
        }
    }

    function maakKnop(paneel, tekst, actie) {
        const knop = document.createElement("button");

        knop.type = "button";
        knop.textContent = tekst;
        knop.style.padding = "12px 16px";
        knop.style.margin = "5px";
        knop.style.borderRadius = "12px";
        knop.style.border = "none";
        knop.style.cursor = "pointer";

        knop.addEventListener("click", actie);
        paneel.appendChild(knop);
    }

    function maakTestpaneel() {
        if (!inhoud) return;

        if (
            parameters.get("nieuwjaarstest") !== "1" &&
            parameters.get("muziektest") !== "1"
        ) {
            return;
        }

        const paneel = document.createElement("div");

        paneel.style.marginTop = "20px";
        paneel.style.padding = "15px";
        paneel.style.background = "rgba(255,255,255,0.12)";
        paneel.style.borderRadius = "15px";
        paneel.style.position = "relative";
        paneel.style.zIndex = "30";

        const kop = document.createElement("h3");
        kop.textContent = "🎵 Nieuwjaarstest";
        paneel.appendChild(kop);

        maakKnop(paneel, "▶ Test alle nummers", function () {
            startTest("muziek");
        });

        maakKnop(paneel, "🎆 Versnelde test", function () {
            startTest("snel");
        });

        maakKnop(paneel, "🕛 Volledige nieuwjaarstest", function () {
            startTest("volledig");
        });

        maakKnop(paneel, "⏹ Stop test", stopTest);

        status = document.createElement("p");
        status.textContent = "Klaar om te testen.";
        paneel.appendChild(status);

        inhoud.appendChild(paneel);
    }

    // ========================================
    // TEST STOPPEN
    // ========================================

    function herstelTekst() {
        if (titel) titel.textContent = "Nieuwjaarscountdown";
        if (subtitel) subtitel.textContent = "Niet te zot, wel te zat 🍺 🍺";
        if (bericht) bericht.textContent = "Het is bijna zover...!!";
    }

    function stopTest() {
        testNummer++;
        testBezig = false;

        if (feestTimer !== null) {
            clearTimeout(feestTimer);
            feestTimer = null;
        }

        feestBezig = false;
        vuurwerk = [];
        confetti = [];

        stopAlleMuziek();
        stopVuurwerkGeluid();
        herstelTekst();

        updateKlok();
        controleerMuziek();

        testStatus("⏹ Test gestopt.");
    }

    function wachtTot(tijdstip, huidigeTest) {
        return new Promise(resolve => {
            function controleer() {
                if (huidigeTest !== testNummer) {
                    resolve(false);
                    return;
                }

                const resterend = tijdstip - Date.now();

                if (resterend <= 0) {
                    resolve(true);
                    return;
                }

                setTimeout(controleer, Math.min(100, resterend));
            }

            controleer();
        });
    }

    // ========================================
    // TEST UITVOEREN
    // ========================================

    async function startTest(modus) {
        if (!geluidToegestaan) {
            testStatus("Klik eerst op geluid toestaan.");
            return;
        }

        stopTest();

        testBezig = true;

        const huidigeTest = testNummer;
        const volledig = modus === "volledig";

        const nummers = [
            ["levels", "Levels – Avicii"],
            ["titanium", "Titanium – David Guetta"],
            ["finalcountdown", "The Final Countdown – Europe"]
        ];

        if (modus === "muziek") {
            nummers.push(["happynewyear", "Happy New Year – ABBA"]);
        }

        // De totale tijd wordt automatisch berekend.
        const duurPerNummer = naam => volledig ? LENGTES[naam] : 8;

        const stilteSeconden = volledig ? STILTE_DUUR : 3;

        const totaleMuziekDuur = nummers.reduce(
            (totaal, nummer) => totaal + duurPerNummer(nummer[0]),
            0
        );

        const totaleDuur = totaleMuziekDuur +
            (modus === "muziek" ? 0 : stilteSeconden);

        testEinde = Date.now() + totaleDuur * 1000;

        let volgendTijdstip = testEinde - totaleDuur * 1000;

        updateKlok();

        for (const [naam, naamNummer] of nummers) {
            if (huidigeTest !== testNummer) return;

            stopAlleMuziek();

            const speler = audioSpelers[naam];
            const duur = duurPerNummer(naam);

            speler.currentTime = 0;
            actiefNummer = naam;

            testStatus("🎵 Nu speelt: " + naamNummer);

            try {
                await speler.play();
            } catch (fout) {
                if (huidigeTest !== testNummer) return;

                stopTest();
                testStatus("Fout bij " + naamNummer);
                console.error(fout);
                return;
            }

            if (huidigeTest !== testNummer) return;

            volgendTijdstip += duur * 1000;

            const gelukt = await wachtTot(
                volgendTijdstip, huidigeTest
            );

            if (!gelukt) return;

            speler.pause();
            speler.currentTime = 0;
        }

        stopAlleMuziek();

        if (modus === "muziek") {
            testBezig = false;
            testStatus("✓ Muziektest afgerond.");
            updateKlok();
            controleerMuziek();
            return;
        }

        // Na The Final Countdown volgt de stilte.
        while (Date.now() < testEinde) {
            if (huidigeTest !== testNummer) return;

            const resterend = testEinde - Date.now();

            testStatus(
                "🤫 Stilte: " +
                Math.ceil(resterend / 1000) +
                " seconden..."
            );

            updateKlok();

            const gelukt = await wachtTot(
                Math.min(Date.now() + 100, testEinde),
                huidigeTest
            );

            if (!gelukt) return;
        }

        if (huidigeTest !== testNummer) return;

        klok.textContent = "00 : 00 : 00 : 00";

        testStatus("🎆 Gelukkig nieuwjaar! ABBA en vuurwerk.");

        startFeest(new Date(), true);

        const gelukt = await wachtTot(
            Date.now() + FEEST_DUUR,
            huidigeTest
        );

        if (!gelukt) return;

        testBezig = false;
        testStatus("✓ Test afgerond! ABBA blijft spelen.");

        updateKlok();
    }

    // ========================================
    // STERREN
    // ========================================

    function maakSterren() {
        if (!sterren) return;

        for (let i = 0; i < 130; i++) {
            const ster = document.createElement("span");

            ster.textContent = Math.random() > 0.5 ? "✦" : "·";
            ster.style.position = "absolute";
            ster.style.left = Math.random() * 100 + "%";
            ster.style.top = Math.random() * 100 + "%";
            ster.style.fontSize = (Math.random() * 12 + 5) + "px";
            ster.style.opacity = Math.random() * 0.7 + 0.2;
            ster.style.color = "#ffffff";

            sterren.appendChild(ster);
        }
    }

    // ========================================
    // CANVAS
    // ========================================

    const ctx = canvas ? canvas.getContext("2d") : null;

    function pasCanvasAan() {
        if (!canvas || !ctx) return;

        const verhouding = window.devicePixelRatio || 1;

        canvas.width = window.innerWidth * verhouding;
        canvas.height = window.innerHeight * verhouding;

        canvas.style.width = window.innerWidth + "px";
        canvas.style.height = window.innerHeight + "px";

        ctx.setTransform(
            verhouding, 0, 0, verhouding, 0, 0
        );
    }

    window.addEventListener("resize", pasCanvasAan);

    const kleuren = [
        "#ff3333",
        "#ffd700",
        "#00ff99",
        "#3399ff",
        "#ff66ff",
        "#ffffff",
        "#ff8800"
    ];

    function willekeurigeKleur() {
        return kleuren[
            Math.floor(Math.random() * kleuren.length)
        ];
    }

    function maakVuurwerk(x, y) {
        const kleur = willekeurigeKleur();

        for (let i = 0; i < 85; i++) {
            const hoek = Math.random() * Math.PI * 2;
            const snelheid = Math.random() * 5 + 1;

            vuurwerk.push({
                x: x,
                y: y,
                vx: Math.cos(hoek) * snelheid,
                vy: Math.sin(hoek) * snelheid,
                leven: 100,
                kleur: kleur,
                grootte: Math.random() * 3 + 1
            });
        }
    }

    function maakConfetti() {
        for (let i = 0; i < 5; i++) {
            confetti.push({
                x: Math.random() * window.innerWidth,
                y: -20,
                vx: Math.random() * 4 - 2,
                vy: Math.random() * 4 + 2,
                grootte: Math.random() * 7 + 4,
                draaiing: Math.random() * 360,
                kleur: willekeurigeKleur()
            });
        }
    }

    function tekenAnimaties() {
        if (!ctx) return;

        ctx.clearRect(
            0, 0, window.innerWidth, window.innerHeight
        );

        for (let i = vuurwerk.length - 1; i >= 0; i--) {
            const p = vuurwerk[i];

            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.035;
            p.vx *= 0.99;
            p.vy *= 0.99;
            p.leven -= 1.5;

            ctx.globalAlpha = Math.max(0, p.leven / 100);
            ctx.fillStyle = p.kleur;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.grootte, 0, Math.PI * 2);
            ctx.fill();

            if (p.leven <= 0) {
                vuurwerk.splice(i, 1);
            }
        }

        ctx.globalAlpha = 1;

        for (let i = confetti.length - 1; i >= 0; i--) {
            const c = confetti[i];

            c.x += c.vx;
            c.y += c.vy;
            c.vy += 0.025;
            c.draaiing += 4;

            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.rotate(c.draaiing * Math.PI / 180);
            ctx.fillStyle = c.kleur;

            ctx.fillRect(
                -c.grootte / 2,
                -c.grootte / 2,
                c.grootte,
                c.grootte
            );

            ctx.restore();

            if (c.y > window.innerHeight + 30) {
                confetti.splice(i, 1);
            }
        }

        requestAnimationFrame(tekenAnimaties);
    }

    // ========================================
    // NIEUWJAARSFEEST
    // ========================================

    function startFeest(middernacht, test) {
        if (feestBezig) return;

        feestBezig = true;

        if (!test) {
            muziekMiddernacht = middernacht;
        }

        if (titel) {
            titel.textContent = "✨ GELUKKIG NIEUWJAAR!! ✨";
        }

        if (subtitel) {
            subtitel.textContent =
                "🥂 Ik wens iedereen een gelukkig jaar en een goede gezondheid! 🥂";
        }

        klok.textContent = "00 : 00 : 00 : 00";

        if (bericht) {
            bericht.textContent =
                "🎉🍺 'zolang er bier is, is er hoop' 🍺🎉";
        }

        for (let i = 0; i < 12; i++) {
            maakVuurwerk(
                Math.random() * window.innerWidth,
                Math.random() * window.innerHeight * 0.75
            );
        }

        laatsteVuurwerk = Date.now();

        if (geluidToegestaan) {
            if (test) {
                stopAlleMuziek();

                const abba = audioSpelers.happynewyear;
                abba.currentTime = 0;
                actiefNummer = "happynewyear";

                abba.play().catch(fout => {
                    console.error("ABBA:", fout);
                });

            } else {
                controleerMuziek();
            }

            startVuurwerkGeluid();
        }

        const resterend = Math.max(
            0,
            middernacht.getTime() + FEEST_DUUR - Date.now()
        );

        feestTimer = setTimeout(function () {
            feestTimer = null;

            stopVuurwerkGeluid();

            feestBezig = false;
            vuurwerk = [];
            confetti = [];

            herstelTekst();

            if (!test) {
                doelDatum = volgendNieuwjaar();
            }

            updateKlok();

        }, resterend);
    }

    function animatieLoop() {
        if (feestBezig) {
            const nu = Date.now();

            if (nu - laatsteVuurwerk > 350) {
                maakVuurwerk(
                    Math.random() * window.innerWidth,
                    Math.random() * window.innerHeight * 0.65
                );

                laatsteVuurwerk = nu;
            }

            maakConfetti();
        }

        requestAnimationFrame(animatieLoop);
    }

    // ========================================
    // ALLES ACTIVEREN
    // ========================================

    const middernacht = belgischeDatum(
        belgischJaar(), 1, 1, 0, 0, 0
    );

    const verschil = Date.now() - middernacht.getTime();

    if (verschil >= 0 && verschil < FEEST_DUUR) {
        startFeest(middernacht, false);
    }

    setInterval(controleerMuziek, 100);

    maakTestpaneel();
    maakSterren();
    pasCanvasAan();
    tekenAnimaties();
    animatieLoop();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startWebsite);
} else {
    startWebsite();
}
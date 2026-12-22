// ============================================================
//  VIEWS/DIDYOUKNOW-MOBILE.JS
//  Home "Did you know?" card, as on the mobile app
//  (mobile components/DidYouKnowCard.tsx): tinted by the fact's
//  topic, a headline and a line of detail, a picture well, a progress
//  bar for the 9-second autoplay, and previous / next buttons.
//  The facts are the phone's own list, copied as-is.
// ============================================================

(function () {
    const AUTOPLAY_MS = 9000;
    const FACTS = [
        {
            "text": "Heavy evening storms are one of the most common causes of local outages.",
            "detail": "Wind and lightning trip lines and transformers. Charge your phone before the rain starts.",
            "icon": "storm",
            "tag": {
                "label": "Local",
                "color": "#4A90D9"
            }
        },
        {
            "text": "Reporting an outage the moment it starts helps power get restored faster.",
            "detail": "Early reports from several homes help pinpoint where the fault is.",
            "icon": "report",
            "tag": {
                "label": "Community",
                "color": "#34d399"
            }
        },
        {
            "text": "Electricity demand usually peaks between 6PM and 9PM.",
            "detail": "Run heavy appliances like irons and washing machines outside those hours to ease the load.",
            "icon": "demand",
            "tag": {
                "label": "Timing",
                "color": "#D6A24A"
            }
        },
        {
            "text": "A closed fridge keeps food cold for about 4 hours during an outage.",
            "detail": "A full freezer can stay frozen for around 48 hours. Keep the doors shut as much as you can.",
            "icon": "fridge",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "A surge protector can save your appliances when power suddenly returns.",
            "detail": "Voltage often spikes the moment supply is restored, which is hard on TVs, fridges and laptops.",
            "icon": "surge",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "The more neighbours who report, the faster LightWatch can flag an outage.",
            "detail": "Confirmations from different people turn a single report into a trusted status for your area.",
            "icon": "community",
            "tag": {
                "label": "Community",
                "color": "#34d399"
            }
        },
        {
            "text": "“Dumsor” comes from Akan: “dum” means off and “sɔ” means on.",
            "detail": "The word became the everyday name for Ghana’s on-and-off power cuts.",
            "icon": "bulb",
            "tag": {
                "label": "Local",
                "color": "#4A90D9"
            }
        },
        {
            "text": "ECG supplies electricity in southern Ghana, while NEDCO serves the north.",
            "detail": "Knowing your provider helps you find the right office or notice when your area is affected.",
            "icon": "dam",
            "tag": {
                "label": "The grid",
                "color": "#8B7CF6"
            }
        },
        {
            "text": "The Akosombo Dam on the Volta is Ghana’s largest single source of hydroelectric power.",
            "detail": "When water levels on Lake Volta drop, less hydropower is available for the grid.",
            "icon": "water",
            "tag": {
                "label": "The grid",
                "color": "#8B7CF6"
            }
        },
        {
            "text": "Never run a generator indoors, in a garage or under an open window.",
            "detail": "Generator exhaust contains carbon monoxide, an odourless gas that can kill within minutes.",
            "icon": "generator",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "Unplug sensitive electronics when the lights go off.",
            "detail": "Leave one lamp switched on so you know when power is back, then plug things in one by one.",
            "icon": "surge",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "Switching off several big appliances at once can cut your bill noticeably.",
            "detail": "Air conditioners, water heaters and electric irons are usually the biggest power users at home.",
            "icon": "bulb",
            "tag": {
                "label": "Save power",
                "color": "#2FBF9F"
            }
        },
        {
            "text": "LED bulbs use far less electricity than old incandescent bulbs.",
            "detail": "They last much longer too, and many rechargeable LED lamps double as outage lights.",
            "icon": "bulb",
            "tag": {
                "label": "Save power",
                "color": "#2FBF9F"
            }
        },
        {
            "text": "Setting your AC to around 24–25°C saves energy without much loss of comfort.",
            "detail": "Each degree cooler makes the compressor work harder and run longer.",
            "icon": "demand",
            "tag": {
                "label": "Save power",
                "color": "#2FBF9F"
            }
        },
        {
            "text": "Keep a small outage kit ready: torch, power bank and spare batteries.",
            "detail": "Store it somewhere you can reach easily in the dark.",
            "icon": "phone",
            "tag": {
                "label": "Be prepared",
                "color": "#F59E0B"
            }
        },
        {
            "text": "Keep power banks charged and your phone on low-power mode during long outages.",
            "detail": "Lowering screen brightness and closing background apps can stretch your battery for hours.",
            "icon": "phone",
            "tag": {
                "label": "Be prepared",
                "color": "#F59E0B"
            }
        },
        {
            "text": "Planned maintenance outages are usually announced ahead of time.",
            "detail": "Check the announcements on your Home screen. LightWatch shows notices for your town and region.",
            "icon": "report",
            "tag": {
                "label": "Timing",
                "color": "#D6A24A"
            }
        },
        {
            "text": "Stay well away from fallen or sagging power lines and report them right away.",
            "detail": "Treat every downed line as live, even if your own lights are off.",
            "icon": "storm",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "In Ghana, “light” is everyday speech for electricity, as in “light is off”.",
            "detail": "That is why LightWatch talks about the light: it is how most people describe their power.",
            "icon": "bulb",
            "tag": {
                "label": "Local",
                "color": "#4A90D9"
            }
        },
        {
            "text": "GRIDCo runs Ghana’s high-voltage transmission network.",
            "detail": "It carries power from the plants to the substations, where ECG and NEDCO take it on to homes.",
            "icon": "dam",
            "tag": {
                "label": "The grid",
                "color": "#8B7CF6"
            }
        },
        {
            "text": "The Bui Dam on the Black Volta is Ghana’s second-largest hydro plant.",
            "detail": "Together with Akosombo and Kpong, it makes up most of the country’s hydropower.",
            "icon": "water",
            "tag": {
                "label": "The grid",
                "color": "#8B7CF6"
            }
        },
        {
            "text": "Most of Ghana’s electricity now comes from thermal plants, not dams.",
            "detail": "They burn gas or liquid fuel, so fuel supply problems can affect power as much as water levels do.",
            "icon": "generator",
            "tag": {
                "label": "The grid",
                "color": "#8B7CF6"
            }
        },
        {
            "text": "The West African Gas Pipeline brings natural gas from Nigeria to Ghana.",
            "detail": "When that supply is interrupted, gas-fired plants can lose output and cuts become more likely.",
            "icon": "dam",
            "tag": {
                "label": "The grid",
                "color": "#8B7CF6"
            }
        },
        {
            "text": "Ghana also sells electricity to neighbours such as Togo, Benin and Burkina Faso.",
            "detail": "The West African grid links several countries, so power can flow across borders.",
            "icon": "community",
            "tag": {
                "label": "The grid",
                "color": "#8B7CF6"
            }
        },
        {
            "text": "Household power in Ghana is 230 volts at 50 hertz.",
            "detail": "Appliances bought abroad for 110–120 V need a proper converter, not just a plug adapter.",
            "icon": "plug",
            "tag": {
                "label": "The grid",
                "color": "#8B7CF6"
            }
        },
        {
            "text": "Power is usually restored area by area, not everywhere at once.",
            "detail": "So a street nearby can get light back a few minutes before yours. Report when yours returns too.",
            "icon": "report",
            "tag": {
                "label": "Timing",
                "color": "#D6A24A"
            }
        },
        {
            "text": "Lights often flicker for a few minutes while power is being restored.",
            "detail": "Wait until supply settles before switching on fridges, ACs and other big appliances.",
            "icon": "surge",
            "tag": {
                "label": "Timing",
                "color": "#D6A24A"
            }
        },
        {
            "text": "The main rainy season in southern Ghana runs roughly from April to July.",
            "detail": "Storm-related faults rise in those months, so keep your outage kit topped up.",
            "icon": "storm",
            "tag": {
                "label": "Timing",
                "color": "#D6A24A"
            }
        },
        {
            "text": "Harmattan dust settles on solar panels and cuts how much power they make.",
            "detail": "A gentle wipe with water every week or two during the dry season keeps them working well.",
            "icon": "sun",
            "tag": {
                "label": "Timing",
                "color": "#D6A24A"
            }
        },
        {
            "text": "Reporting that power is back matters as much as reporting an outage.",
            "detail": "It closes the outage on the map and tells neighbours it is safe to plan again.",
            "icon": "community",
            "tag": {
                "label": "Community",
                "color": "#34d399"
            }
        },
        {
            "text": "A short note with your report, like “transformer sparked”, helps everyone.",
            "detail": "Details help neighbours and crews tell a local fault from a wider cut.",
            "icon": "report",
            "tag": {
                "label": "Community",
                "color": "#34d399"
            }
        },
        {
            "text": "Dimming or flickering lights can mean low voltage, which is hard on motors.",
            "detail": "Fridges, freezers and ACs suffer most. A voltage guard switches them off until supply is safe.",
            "icon": "fridge",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "Overloaded extension boards are a common cause of house fires.",
            "detail": "Do not plug one board into another, and keep heaters and irons on a wall socket.",
            "icon": "plug",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "Candles left burning are a leading cause of fires during outages.",
            "detail": "Rechargeable LED lamps are safer and brighter. Never leave a flame unattended.",
            "icon": "bulb",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "Never fly kites or climb trees near power lines.",
            "detail": "Electricity can jump through damp string or branches even without touching the wire.",
            "icon": "storm",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "Keep switches and sockets away from wet hands and spills.",
            "detail": "Water conducts electricity. Dry your hands first and wipe up spills near outlets.",
            "icon": "plug",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "If you see a sparking pole or smell burning from a meter, keep away and report it.",
            "detail": "Call your provider’s emergency line and warn others nearby. Never try to fix it yourself.",
            "icon": "report",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "Food in a fridge above 4°C for more than 2 hours may no longer be safe.",
            "detail": "Meat, fish, milk and cooked food are the riskiest. When in doubt, throw it out.",
            "icon": "fridge",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "Only charge a phone from a car with the engine running, outdoors.",
            "detail": "Charging with the engine off can drain the car battery, and running it indoors is deadly.",
            "icon": "phone",
            "tag": {
                "label": "Safety",
                "color": "#f2555c"
            }
        },
        {
            "text": "Devices on standby still draw power around the clock.",
            "detail": "Switching TVs, decoders and chargers off at the socket can trim your monthly bill.",
            "icon": "plug",
            "tag": {
                "label": "Save power",
                "color": "#2FBF9F"
            }
        },
        {
            "text": "A ceiling fan uses a small fraction of the power an air conditioner needs.",
            "detail": "On mild evenings, a fan alone can keep a room comfortable for much less.",
            "icon": "demand",
            "tag": {
                "label": "Save power",
                "color": "#2FBF9F"
            }
        },
        {
            "text": "Ironing clothes in one batch uses less power than ironing a piece at a time.",
            "detail": "The iron spends most of its energy heating up, so make every warm-up count.",
            "icon": "bulb",
            "tag": {
                "label": "Save power",
                "color": "#2FBF9F"
            }
        },
        {
            "text": "Boil only the water you need in an electric kettle.",
            "detail": "Heating a full kettle for one cup wastes power every single time.",
            "icon": "water",
            "tag": {
                "label": "Save power",
                "color": "#2FBF9F"
            }
        },
        {
            "text": "A fridge next to a cooker or in direct sun works harder and costs more to run.",
            "detail": "Leave a gap behind it for air to flow, and keep it in a cool, shaded spot.",
            "icon": "fridge",
            "tag": {
                "label": "Save power",
                "color": "#2FBF9F"
            }
        },
        {
            "text": "A worn fridge door seal leaks cold air all day.",
            "detail": "Close the door on a sheet of paper. If it slides out easily, the seal needs replacing.",
            "icon": "fridge",
            "tag": {
                "label": "Save power",
                "color": "#2FBF9F"
            }
        },
        {
            "text": "Drying clothes in the sun is free. An electric dryer is one of the hungriest appliances.",
            "detail": "Ghana’s sunshine does the job in a few hours on most days.",
            "icon": "sun",
            "tag": {
                "label": "Save power",
                "color": "#2FBF9F"
            }
        },
        {
            "text": "Ghana gets strong sunshine all year, which suits small solar kits.",
            "detail": "Even a small panel and battery can keep lights and phones going through a long outage.",
            "icon": "sun",
            "tag": {
                "label": "Be prepared",
                "color": "#F59E0B"
            }
        },
        {
            "text": "Freeze a few bottles of water to keep your fridge cold during outages.",
            "detail": "They act like ice packs and buy your food extra hours when the power goes.",
            "icon": "fridge",
            "tag": {
                "label": "Be prepared",
                "color": "#F59E0B"
            }
        },
        {
            "text": "Fill water containers before a planned outage if you rely on an electric pump.",
            "detail": "Borehole and tank pumps stop when the power does, so store enough for cooking and washing.",
            "icon": "water",
            "tag": {
                "label": "Be prepared",
                "color": "#F59E0B"
            }
        },
        {
            "text": "A small UPS can keep your Wi-Fi router online through short outages.",
            "detail": "Routers use little power, so even a modest unit can last a few hours.",
            "icon": "plug",
            "tag": {
                "label": "Be prepared",
                "color": "#F59E0B"
            }
        },
        {
            "text": "If you use prepaid power, top up before weekends and holidays.",
            "detail": "Vending can be slower or harder to reach when offices are closed.",
            "icon": "phone",
            "tag": {
                "label": "Be prepared",
                "color": "#F59E0B"
            }
        },
        {
            "text": "Write your meter number and your provider’s fault line somewhere offline.",
            "detail": "When the power and your phone battery are both low, you will still have them.",
            "icon": "report",
            "tag": {
                "label": "Be prepared",
                "color": "#F59E0B"
            }
        }
    ];
    const P = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
    const ILLO = {
        storm: '<path d="M7 15a4 4 0 1 1 .8-7.9A5 5 0 0 1 17.500 9a3 3 0 0 1 .5 6"/><path d="m12 13-2 4h3l-1.500 3.500"/>',
        report: '<path d="M5 5h14v10H10l-4 4v-4H5z"/><path d="M12 8v3M12 13.200v.100"/>',
        demand: '<path d="M4 19h16M7 19v-6M12 19V8M17 19v-9"/><path d="m5 9 5-4 4 3 5-4"/>',
        fridge: '<rect x="7" y="3.500" width="10" height="17" rx="2"/><path d="M7 10h10M10 6.500v1.500M10 12.500v2.500"/>',
        surge: '<path d="M13 3 6 13h5l-1 8 8-11h-5z"/>',
        community: '<circle cx="9" cy="9" r="3"/><circle cx="16.500" cy="10" r="2.300"/><path d="M3.500 19c.500-3 2.600-4.800 5.500-4.800s5 1.800 5.500 4.800M15 14.600c2.600-.300 4.800 1.200 5.500 4"/>',
        generator: '<rect x="4" y="8" width="16" height="9" rx="2"/><path d="M8 8V6h5v2M7 17v2M17 17v2M9 12.500h3M15.500 11v3"/>',
        phone: '<rect x="8" y="3.500" width="8" height="17" rx="2"/><path d="m12.600 8-1.800 3.200h2.400L11.400 14.500"/>',
        bulb: '<path d="M9 17h6M10 20h4M8.500 14a5.500 5.500 0 1 1 7 0c-.700.600-1 1.300-1 2h-5c0-.700-.300-1.400-1-2Z"/>',
        dam: '<path d="M4 19 7 6h10l3 13z"/><path d="M9.500 19v-5M12 19v-7M14.500 19v-5M3 19h18"/>',
        water: '<path d="M12 3.500s6 6.300 6 10.500a6 6 0 0 1-12 0c0-4.200 6-10.500 6-10.500Z"/><path d="M9.500 14.500a2.600 2.600 0 0 0 2.500 2.500"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>',
        plug: '<path d="M9 3.500v4M15 3.500v4M7 7.500h10v3a5 5 0 0 1-10 0zM12 15.500v5"/>',
    };
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    function mount() {
        const old = document.getElementById('lwxDidYouKnowCard');
        if (!old || document.getElementById('lwDidYouKnow')) return;
        const card = document.createElement('div');
        card.id = 'lwDidYouKnow';
        card.className = 'dyk';
        card.setAttribute('role', 'region');
        card.setAttribute('aria-label', 'Did you know?');
        card.innerHTML = `
            <div class="dyk__head"><span class="dyk__headicon"><svg viewBox="0 0 24 24" width="16" height="16" ${P}>${ILLO.bulb}</svg></span>
                <strong>Did you know?</strong><span class="dyk__tag"></span></div>
            <div class="dyk__body"><div class="dyk__fact" aria-live="polite"><p class="dyk__text"></p><p class="dyk__detail"></p></div>
                <span class="dyk__well"><svg viewBox="0 0 24 24" width="30" height="30" ${P}></svg></span></div>
            <div class="dyk__foot"><span class="dyk__track"><i></i></span>
                <button type="button" class="dyk__nav" data-step="-1" aria-label="Previous fact"><svg viewBox="0 0 24 24" width="14" height="14" ${P} stroke-width="2.200"><path d="m14.500 6-6 6 6 6"/></svg></button>
                <button type="button" class="dyk__nav dyk__nav--next" data-step="1" aria-label="Next fact"><svg viewBox="0 0 24 24" width="14" height="14" ${P} stroke-width="2.200"><path d="m9.500 6 6 6-6 6"/></svg></button></div>`;
        // Phone order: right under the status / announcements / weather
        // block. (The old card's own row is hidden along with the Home
        // news strip, so the new card must not be left inside it.)
        const top = document.querySelector('#realPageContent .lwx-row--top');
        (top || old).insertAdjacentElement('afterend', card);
        old.hidden = true;
        old.style.display = 'none';

        let index = Math.floor(Math.random() * FACTS.length);
        let timer = null;
        const fact = card.querySelector('.dyk__fact');
        const bar = card.querySelector('.dyk__track i');
        const still = () => document.documentElement.classList.contains('lw-reduce-motion') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
        function show(next, direction) {
            index = (next + FACTS.length) % FACTS.length;
            const f = FACTS[index];
            card.style.setProperty('--dyk', f.tag.color);
            card.querySelector('.dyk__tag').textContent = f.tag.label;
            card.querySelector('.dyk__text').textContent = f.text;
            card.querySelector('.dyk__detail').textContent = f.detail;
            card.querySelector('.dyk__well svg').innerHTML = ILLO[f.icon] || ILLO.bulb;
            fact.style.setProperty('--from', `${(direction || 1) * 14}px`);
            fact.classList.remove('is-in'); void fact.offsetWidth; fact.classList.add('is-in');
            bar.style.animation = 'none'; void bar.offsetWidth;
            bar.style.animation = still() ? 'none' : `dyk-run ${AUTOPLAY_MS}ms linear forwards`;
            clearTimeout(timer);
            if (!still()) timer = setTimeout(() => { if (document.hidden || !card.offsetParent) show(index, 1); else show(index + 1, 1); }, AUTOPLAY_MS);
        }
        card.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-step]');
            if (btn) show(index + Number(btn.dataset.step), Number(btn.dataset.step));
        });
        // Swipe left / right, as on the phone.
        let startX = null;
        fact.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
        fact.addEventListener('touchend', (e) => {
            if (startX === null) return;
            const dx = e.changedTouches[0].clientX - startX;
            startX = null;
            if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
        }, { passive: true });
        show(index, 1);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
    else mount();
})();

# UI check

Targets: http://localhost:8787/dashboard.html, http://localhost:8787/remote.html, http://localhost:8787/cameras.html

| Page | Check | Result | Detail |
|---|---|---|---|
| localhost-8787-dashboard-html 360 light | craft: body text on a phone | WARN | 1 of 1 long text runs are under 16 px. |
| localhost-8787-dashboard-html 360 light | lab LCP <= 2.5s | PASS | 92 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-dashboard-html 360 light | lab CLS <= 0.1 | WARN | 0.101 |
| localhost-8787-dashboard-html 360 light | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 360 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-dashboard-html 360 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-dashboard-html 360 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-dashboard-html 360 light | axe serious/critical | PASS | 0 violations |
| localhost-8787-dashboard-html 360 light | tap targets >= 24px | PASS | ok |
| localhost-8787-dashboard-html 360 dark | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 360 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-dashboard-html 360 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-dashboard-html 360 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-dashboard-html 360 dark | axe serious/critical | PASS | 0 violations |
| localhost-8787-dashboard-html 390 light | craft: body text on a phone | WARN | 1 of 1 long text runs are under 16 px. |
| localhost-8787-dashboard-html 390 light | lab LCP <= 2.5s | PASS | 40 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-dashboard-html 390 light | lab CLS <= 0.1 | PASS | 0.094 |
| localhost-8787-dashboard-html 390 light | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 390 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-dashboard-html 390 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-dashboard-html 390 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-dashboard-html 390 light | axe serious/critical | PASS | 0 violations |
| localhost-8787-dashboard-html 390 light | tap targets >= 24px | PASS | ok |
| localhost-8787-dashboard-html 390 dark | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 390 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-dashboard-html 390 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-dashboard-html 390 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-dashboard-html 390 dark | axe serious/critical | PASS | 0 violations |
| localhost-8787-dashboard-html 768 light | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 768 light | axe serious/critical | PASS | 0 violations |
| localhost-8787-dashboard-html 768 light | tap targets >= 24px | PASS | ok |
| localhost-8787-dashboard-html 768 dark | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 768 dark | axe serious/critical | PASS | 0 violations |
| localhost-8787-dashboard-html 1440 light | craft checks | PASS | nothing flagged |
| localhost-8787-dashboard-html 1440 light | lab LCP <= 2.5s | PASS | 48 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-dashboard-html 1440 light | lab CLS <= 0.1 | PASS | 0.033 |
| localhost-8787-dashboard-html 1440 light | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 1440 light | axe serious/critical | PASS | 0 violations |
| localhost-8787-dashboard-html 1440 light | tap targets >= 24px | PASS | ok |
| localhost-8787-dashboard-html 1440 light | html lang | PASS | en |
| localhost-8787-dashboard-html 1440 light | visible focus ring | PASS | first 12 Tab stops show a ring |
| localhost-8787-dashboard-html 1440 dark | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 1440 dark | axe serious/critical | PASS | 0 violations |
| localhost-8787-dashboard-html reduced-motion | honours prefers-reduced-motion | PASS | no long animations running |
| localhost-8787-remote-html 360 light | craft: actions in the first view | WARN | 18 filled buttons compete: buzz / mute / buzz both / mute both / unmute both. One primary action, the rest quieter. |
| localhost-8787-remote-html 360 light | lab LCP <= 2.5s | PASS | 60 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-remote-html 360 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-remote-html 360 light | horizontal overflow | FAIL | page is 66px wider than the viewport |
| localhost-8787-remote-html 360 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-remote-html 360 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-remote-html 360 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-remote-html 360 light | axe serious/critical | FAIL | label x2 (#vol-living-up); select-name x1 (#sayvoice) |
| localhost-8787-remote-html 360 light | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 360 light | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 360 light | tap targets >= 24px | FAIL | INPUT 17x17 |
| localhost-8787-remote-html 360 light | tap targets >= 44px (house rule) | WARN | DECK 62x28; INPUT 129x28; INPUT 129x28; Both 110x38; Up 110x38; Down 110x38; Both 110x38; Up 110x38 |
| localhost-8787-remote-html 360 dark | horizontal overflow | FAIL | page is 66px wider than the viewport |
| localhost-8787-remote-html 360 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-remote-html 360 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-remote-html 360 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-remote-html 360 dark | axe serious/critical | FAIL | label x2 (#vol-living-up); select-name x1 (#sayvoice) |
| localhost-8787-remote-html 360 dark | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 360 dark | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 390 light | craft: actions in the first view | WARN | 18 filled buttons compete: buzz / mute / buzz both / mute both / unmute both. One primary action, the rest quieter. |
| localhost-8787-remote-html 390 light | lab LCP <= 2.5s | PASS | 44 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-remote-html 390 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-remote-html 390 light | horizontal overflow | FAIL | page is 36px wider than the viewport |
| localhost-8787-remote-html 390 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-remote-html 390 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-remote-html 390 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-remote-html 390 light | axe serious/critical | FAIL | label x2 (#vol-living-up); select-name x1 (#sayvoice) |
| localhost-8787-remote-html 390 light | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 390 light | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 390 light | tap targets >= 24px | FAIL | INPUT 17x17 |
| localhost-8787-remote-html 390 light | tap targets >= 44px (house rule) | WARN | DECK 62x28; INPUT 129x28; INPUT 129x28; Both 120x38; Up 120x38; Down 120x38; Both 120x38; Up 120x38 |
| localhost-8787-remote-html 390 dark | horizontal overflow | FAIL | page is 36px wider than the viewport |
| localhost-8787-remote-html 390 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-remote-html 390 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-remote-html 390 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-remote-html 390 dark | axe serious/critical | FAIL | label x2 (#vol-living-up); select-name x1 (#sayvoice) |
| localhost-8787-remote-html 390 dark | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 390 dark | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 768 light | horizontal overflow | PASS | none |
| localhost-8787-remote-html 768 light | axe serious/critical | FAIL | label x2 (#vol-living-up); select-name x1 (#sayvoice) |
| localhost-8787-remote-html 768 light | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 768 light | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 768 light | tap targets >= 24px | FAIL | INPUT 17x17 |
| localhost-8787-remote-html 768 light | tap targets >= 44px (house rule) | WARN | DECK 62x28; INPUT 293x28; INPUT 293x28; Both 246x38; Up 246x38; Down 246x38; Both 246x38; Up 246x38 |
| localhost-8787-remote-html 768 dark | horizontal overflow | PASS | none |
| localhost-8787-remote-html 768 dark | axe serious/critical | FAIL | label x2 (#vol-living-up); select-name x1 (#sayvoice) |
| localhost-8787-remote-html 768 dark | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 768 dark | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 1440 light | craft: actions in the first view | WARN | 18 filled buttons compete: buzz / mute / buzz both / mute both / unmute both. One primary action, the rest quieter. |
| localhost-8787-remote-html 1440 light | lab LCP <= 2.5s | PASS | 48 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-remote-html 1440 light | lab CLS <= 0.1 | PASS | 0.029 |
| localhost-8787-remote-html 1440 light | horizontal overflow | PASS | none |
| localhost-8787-remote-html 1440 light | axe serious/critical | FAIL | label x2 (#vol-living-up); select-name x1 (#sayvoice) |
| localhost-8787-remote-html 1440 light | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 1440 light | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 1440 light | tap targets >= 24px | FAIL | INPUT 17x17 |
| localhost-8787-remote-html 1440 light | html lang | PASS | en |
| localhost-8787-remote-html 1440 light | visible focus ring | PASS | first 12 Tab stops show a ring |
| localhost-8787-remote-html 1440 dark | horizontal overflow | PASS | none |
| localhost-8787-remote-html 1440 dark | axe serious/critical | FAIL | label x2 (#vol-living-up); select-name x1 (#sayvoice) |
| localhost-8787-remote-html 1440 dark | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 1440 dark | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html reduced-motion | honours prefers-reduced-motion | PASS | no long animations running |
| localhost-8787-cameras-html 360 light | craft checks | PASS | nothing flagged |
| localhost-8787-cameras-html 360 light | lab LCP <= 2.5s | PASS | 32 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-cameras-html 360 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-cameras-html 360 light | horizontal overflow | FAIL | page is 76px wider than the viewport |
| localhost-8787-cameras-html 360 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-cameras-html 360 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-cameras-html 360 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-cameras-html 360 light | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 360 light | axe serious/critical | FAIL | color-contrast x6 (.cam:nth-child(1) > .cam-head > .meta) |
| localhost-8787-cameras-html 360 light | tap targets >= 24px | FAIL | Clock app 57x17; Deck 28x17 |
| localhost-8787-cameras-html 360 light | tap targets >= 44px (house rule) | WARN | Show camera 105x29; Back to clock 103x29; Show camera 105x29; Back to clock 103x29 |
| localhost-8787-cameras-html 360 dark | horizontal overflow | FAIL | page is 76px wider than the viewport |
| localhost-8787-cameras-html 360 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-cameras-html 360 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-cameras-html 360 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-cameras-html 360 dark | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 360 dark | axe serious/critical | FAIL | color-contrast x6 (.cam:nth-child(1) > .cam-head > .meta) |
| localhost-8787-cameras-html 390 light | craft checks | PASS | nothing flagged |
| localhost-8787-cameras-html 390 light | lab LCP <= 2.5s | PASS | 32 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-cameras-html 390 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-cameras-html 390 light | horizontal overflow | FAIL | page is 46px wider than the viewport |
| localhost-8787-cameras-html 390 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-cameras-html 390 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-cameras-html 390 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-cameras-html 390 light | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 390 light | axe serious/critical | FAIL | color-contrast x6 (.cam:nth-child(1) > .cam-head > .meta) |
| localhost-8787-cameras-html 390 light | tap targets >= 24px | FAIL | Clock app 57x17; Deck 28x17 |
| localhost-8787-cameras-html 390 light | tap targets >= 44px (house rule) | WARN | Show camera 105x29; Back to clock 103x29; Show camera 105x29; Back to clock 103x29 |
| localhost-8787-cameras-html 390 dark | horizontal overflow | FAIL | page is 46px wider than the viewport |
| localhost-8787-cameras-html 390 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-cameras-html 390 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-cameras-html 390 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-cameras-html 390 dark | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 390 dark | axe serious/critical | FAIL | color-contrast x6 (.cam:nth-child(1) > .cam-head > .meta) |
| localhost-8787-cameras-html 768 light | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 768 light | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 768 light | axe serious/critical | FAIL | color-contrast x6 (.cam:nth-child(1) > .cam-head > .meta) |
| localhost-8787-cameras-html 768 light | tap targets >= 24px | FAIL | Clock app 57x17; Deck 28x17 |
| localhost-8787-cameras-html 768 light | tap targets >= 44px (house rule) | WARN | Show camera 105x29; Back to clock 103x29; Show camera 105x29; Back to clock 103x29 |
| localhost-8787-cameras-html 768 dark | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 768 dark | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 768 dark | axe serious/critical | FAIL | color-contrast x6 (.cam:nth-child(1) > .cam-head > .meta) |
| localhost-8787-cameras-html 1440 light | craft checks | PASS | nothing flagged |
| localhost-8787-cameras-html 1440 light | lab LCP <= 2.5s | PASS | 48 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-cameras-html 1440 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-cameras-html 1440 light | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 1440 light | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 1440 light | axe serious/critical | FAIL | color-contrast x6 (.cam:nth-child(1) > .cam-head > .meta) |
| localhost-8787-cameras-html 1440 light | tap targets >= 24px | FAIL | Clock app 57x17; Deck 28x17 |
| localhost-8787-cameras-html 1440 light | html lang | PASS | en |
| localhost-8787-cameras-html 1440 light | visible focus ring | PASS | first 12 Tab stops show a ring |
| localhost-8787-cameras-html 1440 dark | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 1440 dark | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 1440 dark | axe serious/critical | FAIL | color-contrast x6 (.cam:nth-child(1) > .cam-head > .meta) |
| localhost-8787-cameras-html reduced-motion | honours prefers-reduced-motion | PASS | no long animations running |

Result: FAIL (fails=32, warns=28). Screenshots in this folder: open and look at every one.

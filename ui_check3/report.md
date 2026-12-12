# UI check

Targets: http://localhost:8787/remote.html, http://localhost:8787/cameras.html

| Page | Check | Result | Detail |
|---|---|---|---|
| localhost-8787-remote-html 360 light | craft: actions in the first view | WARN | 18 filled buttons compete: buzz / mute / buzz both / mute both / unmute both. One primary action, the rest quieter. |
| localhost-8787-remote-html 360 light | lab LCP <= 2.5s | PASS | 52 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-remote-html 360 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-remote-html 360 light | horizontal overflow | PASS | none |
| localhost-8787-remote-html 360 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-remote-html 360 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-remote-html 360 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-remote-html 360 light | axe serious/critical | PASS | 0 violations |
| localhost-8787-remote-html 360 light | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 360 light | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 360 light | tap targets >= 24px | PASS | ok |
| localhost-8787-remote-html 360 light | tap targets >= 44px (house rule) | WARN | DECK 62x28; Living Up volume 89x28; Living Down volume 89x28; Both 110x38; Up 110x38; Down 110x38; Both 110x38; Up 110x38 |
| localhost-8787-remote-html 360 dark | horizontal overflow | PASS | none |
| localhost-8787-remote-html 360 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-remote-html 360 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-remote-html 360 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-remote-html 360 dark | axe serious/critical | PASS | 0 violations |
| localhost-8787-remote-html 360 dark | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 360 dark | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 390 light | craft: actions in the first view | WARN | 18 filled buttons compete: buzz / mute / buzz both / mute both / unmute both. One primary action, the rest quieter. |
| localhost-8787-remote-html 390 light | lab LCP <= 2.5s | PASS | 56 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-remote-html 390 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-remote-html 390 light | horizontal overflow | PASS | none |
| localhost-8787-remote-html 390 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-remote-html 390 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-remote-html 390 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-remote-html 390 light | axe serious/critical | PASS | 0 violations |
| localhost-8787-remote-html 390 light | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 390 light | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 390 light | tap targets >= 24px | PASS | ok |
| localhost-8787-remote-html 390 light | tap targets >= 44px (house rule) | WARN | DECK 62x28; Living Up volume 104x28; Living Down volume 104x28; Both 120x38; Up 120x38; Down 120x38; Both 120x38; Up 120x38 |
| localhost-8787-remote-html 390 dark | horizontal overflow | PASS | none |
| localhost-8787-remote-html 390 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-remote-html 390 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-remote-html 390 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-remote-html 390 dark | axe serious/critical | PASS | 0 violations |
| localhost-8787-remote-html 390 dark | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 390 dark | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 768 light | horizontal overflow | PASS | none |
| localhost-8787-remote-html 768 light | axe serious/critical | PASS | 0 violations |
| localhost-8787-remote-html 768 light | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 768 light | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 768 light | tap targets >= 24px | PASS | ok |
| localhost-8787-remote-html 768 light | tap targets >= 44px (house rule) | WARN | DECK 62x28; Living Up volume 293x28; Living Down volume 293x28; Both 246x38; Up 246x38; Down 246x38; Both 246x38; Up 246x38 |
| localhost-8787-remote-html 768 dark | horizontal overflow | PASS | none |
| localhost-8787-remote-html 768 dark | axe serious/critical | PASS | 0 violations |
| localhost-8787-remote-html 768 dark | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 768 dark | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 1440 light | craft: actions in the first view | WARN | 18 filled buttons compete: buzz / mute / buzz both / mute both / unmute both. One primary action, the rest quieter. |
| localhost-8787-remote-html 1440 light | lab LCP <= 2.5s | PASS | 44 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-remote-html 1440 light | lab CLS <= 0.1 | PASS | 0.029 |
| localhost-8787-remote-html 1440 light | horizontal overflow | PASS | none |
| localhost-8787-remote-html 1440 light | axe serious/critical | PASS | 0 violations |
| localhost-8787-remote-html 1440 light | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 1440 light | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html 1440 light | tap targets >= 24px | PASS | ok |
| localhost-8787-remote-html 1440 light | html lang | PASS | en |
| localhost-8787-remote-html 1440 light | visible focus ring | PASS | first 12 Tab stops show a ring |
| localhost-8787-remote-html 1440 dark | horizontal overflow | PASS | none |
| localhost-8787-remote-html 1440 dark | axe serious/critical | PASS | 0 violations |
| localhost-8787-remote-html 1440 dark | axe moderate/minor | WARN | meta-viewport x1 |
| localhost-8787-remote-html 1440 dark | Arabic text contrast (4.5:1 / 3:1 large) | PASS | 5 Arabic text runs ok |
| localhost-8787-remote-html reduced-motion | honours prefers-reduced-motion | PASS | no long animations running |
| localhost-8787-cameras-html 360 light | craft checks | PASS | nothing flagged |
| localhost-8787-cameras-html 360 light | lab LCP <= 2.5s | PASS | 28 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-cameras-html 360 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-cameras-html 360 light | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 360 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-cameras-html 360 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-cameras-html 360 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-cameras-html 360 light | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 360 light | axe serious/critical | FAIL | color-contrast x4 (.cam:nth-child(1) > .feed.down > .offline > div:nth-child(1)) |
| localhost-8787-cameras-html 360 light | tap targets >= 24px | PASS | ok |
| localhost-8787-cameras-html 360 light | tap targets >= 44px (house rule) | WARN | Clock app 65x33; Deck 36x33; Show camera 109x37; Back to clock 107x37; Show camera 109x37; Back to clock 107x37 |
| localhost-8787-cameras-html 360 dark | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 360 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-cameras-html 360 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-cameras-html 360 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-cameras-html 360 dark | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 360 dark | axe serious/critical | FAIL | color-contrast x4 (.cam:nth-child(1) > .feed.down > .offline > div:nth-child(1)) |
| localhost-8787-cameras-html 390 light | craft checks | PASS | nothing flagged |
| localhost-8787-cameras-html 390 light | lab LCP <= 2.5s | PASS | 36 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-cameras-html 390 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-cameras-html 390 light | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 390 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-cameras-html 390 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-cameras-html 390 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-cameras-html 390 light | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 390 light | axe serious/critical | FAIL | color-contrast x4 (.cam:nth-child(1) > .feed.down > .offline > div:nth-child(1)) |
| localhost-8787-cameras-html 390 light | tap targets >= 24px | PASS | ok |
| localhost-8787-cameras-html 390 light | tap targets >= 44px (house rule) | WARN | Clock app 65x33; Deck 36x33; Show camera 109x37; Back to clock 107x37; Show camera 109x37; Back to clock 107x37 |
| localhost-8787-cameras-html 390 dark | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 390 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-cameras-html 390 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-cameras-html 390 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-cameras-html 390 dark | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 390 dark | axe serious/critical | FAIL | color-contrast x4 (.cam:nth-child(1) > .feed.down > .offline > div:nth-child(1)) |
| localhost-8787-cameras-html 768 light | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 768 light | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 768 light | axe serious/critical | FAIL | color-contrast x4 (.cam:nth-child(1) > .feed.down > .offline > div:nth-child(1)) |
| localhost-8787-cameras-html 768 light | tap targets >= 24px | PASS | ok |
| localhost-8787-cameras-html 768 light | tap targets >= 44px (house rule) | WARN | Clock app 65x33; Deck 36x33; Show camera 109x37; Back to clock 107x37; Show camera 109x37; Back to clock 107x37 |
| localhost-8787-cameras-html 768 dark | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 768 dark | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 768 dark | axe serious/critical | FAIL | color-contrast x4 (.cam:nth-child(1) > .feed.down > .offline > div:nth-child(1)) |
| localhost-8787-cameras-html 1440 light | craft checks | PASS | nothing flagged |
| localhost-8787-cameras-html 1440 light | lab LCP <= 2.5s | PASS | 32 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-cameras-html 1440 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-cameras-html 1440 light | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 1440 light | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 1440 light | axe serious/critical | FAIL | color-contrast x4 (.cam:nth-child(1) > .feed.down > .offline > div:nth-child(1)) |
| localhost-8787-cameras-html 1440 light | tap targets >= 24px | PASS | ok |
| localhost-8787-cameras-html 1440 light | html lang | PASS | en |
| localhost-8787-cameras-html 1440 light | visible focus ring | PASS | first 12 Tab stops show a ring |
| localhost-8787-cameras-html 1440 dark | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 1440 dark | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 1440 dark | axe serious/critical | FAIL | color-contrast x4 (.cam:nth-child(1) > .feed.down > .offline > div:nth-child(1)) |
| localhost-8787-cameras-html reduced-motion | honours prefers-reduced-motion | PASS | no long animations running |

Result: FAIL (fails=8, warns=25). Screenshots in this folder: open and look at every one.

# UI check

Targets: http://localhost:8787/cameras.html

| Page | Check | Result | Detail |
|---|---|---|---|
| localhost-8787-cameras-html 360 light | craft checks | PASS | nothing flagged |
| localhost-8787-cameras-html 360 light | lab LCP <= 2.5s | PASS | 32 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-cameras-html 360 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-cameras-html 360 light | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 360 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-cameras-html 360 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-cameras-html 360 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-cameras-html 360 light | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 360 light | axe serious/critical | PASS | 0 violations |
| localhost-8787-cameras-html 360 light | tap targets >= 24px | PASS | ok |
| localhost-8787-cameras-html 360 light | tap targets >= 44px (house rule) | WARN | Clock app 65x33; Deck 36x33; Show camera 109x37; Back to clock 107x37; Show camera 109x37; Back to clock 107x37 |
| localhost-8787-cameras-html 360 dark | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 360 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-cameras-html 360 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-cameras-html 360 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-cameras-html 360 dark | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 360 dark | axe serious/critical | PASS | 0 violations |
| localhost-8787-cameras-html 390 light | craft checks | PASS | nothing flagged |
| localhost-8787-cameras-html 390 light | lab LCP <= 2.5s | PASS | 40 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-cameras-html 390 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-cameras-html 390 light | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 390 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-cameras-html 390 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-cameras-html 390 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-cameras-html 390 light | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 390 light | axe serious/critical | PASS | 0 violations |
| localhost-8787-cameras-html 390 light | tap targets >= 24px | PASS | ok |
| localhost-8787-cameras-html 390 light | tap targets >= 44px (house rule) | WARN | Clock app 65x33; Deck 36x33; Show camera 109x37; Back to clock 107x37; Show camera 109x37; Back to clock 107x37 |
| localhost-8787-cameras-html 390 dark | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 390 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-cameras-html 390 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-cameras-html 390 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-cameras-html 390 dark | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 390 dark | axe serious/critical | PASS | 0 violations |
| localhost-8787-cameras-html 768 light | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 768 light | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 768 light | axe serious/critical | PASS | 0 violations |
| localhost-8787-cameras-html 768 light | tap targets >= 24px | PASS | ok |
| localhost-8787-cameras-html 768 light | tap targets >= 44px (house rule) | WARN | Clock app 65x33; Deck 36x33; Show camera 109x37; Back to clock 107x37; Show camera 109x37; Back to clock 107x37 |
| localhost-8787-cameras-html 768 dark | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 768 dark | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 768 dark | axe serious/critical | PASS | 0 violations |
| localhost-8787-cameras-html 1440 light | craft checks | PASS | nothing flagged |
| localhost-8787-cameras-html 1440 light | lab LCP <= 2.5s | PASS | 28 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-cameras-html 1440 light | lab CLS <= 0.1 | PASS | 0.000 |
| localhost-8787-cameras-html 1440 light | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 1440 light | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 1440 light | axe serious/critical | PASS | 0 violations |
| localhost-8787-cameras-html 1440 light | tap targets >= 24px | PASS | ok |
| localhost-8787-cameras-html 1440 light | html lang | PASS | en |
| localhost-8787-cameras-html 1440 light | visible focus ring | PASS | first 12 Tab stops show a ring |
| localhost-8787-cameras-html 1440 dark | horizontal overflow | PASS | none |
| localhost-8787-cameras-html 1440 dark | console/page errors | WARN | Failed to load resource: net::ERR_CONNECTION_REFUSED / Failed to load resource: net::ERR_CONNECTION_REFUSED |
| localhost-8787-cameras-html 1440 dark | axe serious/critical | PASS | 0 violations |
| localhost-8787-cameras-html reduced-motion | honours prefers-reduced-motion | PASS | no long animations running |

Result: PASS (fails=0, warns=11). Screenshots in this folder: open and look at every one.

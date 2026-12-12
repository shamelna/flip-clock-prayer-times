# UI check

Targets: http://localhost:8787/dashboard.html

| Page | Check | Result | Detail |
|---|---|---|---|
| localhost-8787-dashboard-html 360 light | craft: body text on a phone | WARN | 1 of 1 long text runs are under 16 px. |
| localhost-8787-dashboard-html 360 light | craft: one h1 | WARN | 0 h1 elements. A page has one. |
| localhost-8787-dashboard-html 360 light | lab LCP <= 2.5s | PASS | 188 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-dashboard-html 360 light | lab CLS <= 0.1 | PASS | 0.097 |
| localhost-8787-dashboard-html 360 light | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 360 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-dashboard-html 360 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-dashboard-html 360 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-dashboard-html 360 light | axe serious/critical | FAIL | scrollable-region-focusable x3 (#grid) |
| localhost-8787-dashboard-html 360 light | tap targets >= 24px | PASS | ok |
| localhost-8787-dashboard-html 360 dark | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 360 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-dashboard-html 360 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-dashboard-html 360 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-dashboard-html 360 dark | axe serious/critical | FAIL | scrollable-region-focusable x3 (#grid) |
| localhost-8787-dashboard-html 390 light | craft: body text on a phone | WARN | 1 of 1 long text runs are under 16 px. |
| localhost-8787-dashboard-html 390 light | craft: one h1 | WARN | 0 h1 elements. A page has one. |
| localhost-8787-dashboard-html 390 light | lab LCP <= 2.5s | PASS | 44 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-dashboard-html 390 light | lab CLS <= 0.1 | PASS | 0.094 |
| localhost-8787-dashboard-html 390 light | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 390 light | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-dashboard-html 390 light | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-dashboard-html 390 light | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-dashboard-html 390 light | axe serious/critical | FAIL | scrollable-region-focusable x3 (#grid) |
| localhost-8787-dashboard-html 390 light | tap targets >= 24px | PASS | ok |
| localhost-8787-dashboard-html 390 dark | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 390 dark | primary nav labels stay one line | PASS | none wrapped |
| localhost-8787-dashboard-html 390 dark | full-bleed bands span the phone viewport | PASS | all .band/.full sections span edge to edge |
| localhost-8787-dashboard-html 390 dark | in-flow figure captions clear media | PASS | no overlap |
| localhost-8787-dashboard-html 390 dark | axe serious/critical | FAIL | scrollable-region-focusable x3 (#grid) |
| localhost-8787-dashboard-html 768 light | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 768 light | axe serious/critical | FAIL | scrollable-region-focusable x3 (#grid) |
| localhost-8787-dashboard-html 768 light | tap targets >= 24px | PASS | ok |
| localhost-8787-dashboard-html 768 dark | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 768 dark | axe serious/critical | FAIL | scrollable-region-focusable x3 (#grid) |
| localhost-8787-dashboard-html 1440 light | craft: one h1 | WARN | 0 h1 elements. A page has one. |
| localhost-8787-dashboard-html 1440 light | lab LCP <= 2.5s | PASS | 48 ms on this machine (field data on a mid phone will be slower) |
| localhost-8787-dashboard-html 1440 light | lab CLS <= 0.1 | PASS | 0.085 |
| localhost-8787-dashboard-html 1440 light | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 1440 light | axe serious/critical | FAIL | scrollable-region-focusable x2 (.panel:nth-child(5) > .listbody) |
| localhost-8787-dashboard-html 1440 light | tap targets >= 24px | PASS | ok |
| localhost-8787-dashboard-html 1440 light | html lang | PASS | en |
| localhost-8787-dashboard-html 1440 light | visible focus ring | PASS | first 12 Tab stops show a ring |
| localhost-8787-dashboard-html 1440 dark | horizontal overflow | PASS | none |
| localhost-8787-dashboard-html 1440 dark | axe serious/critical | FAIL | scrollable-region-focusable x2 (.panel:nth-child(5) > .listbody) |
| localhost-8787-dashboard-html reduced-motion | honours prefers-reduced-motion | PASS | no long animations running |

Result: FAIL (fails=8, warns=5). Screenshots in this folder: open and look at every one.

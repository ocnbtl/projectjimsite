# MCC Office quick tour

After sign-in, select **Quick tour** from the sidebar or the phone menu to return to Today and replay the four owner tips or five crew tips. Open New job exits the tour and opens the customer or job form without saving anything. Skip, Escape and Done remember dismissal in this browser for the current role. No identity, record data or usage events are stored by the tour. A different browser, cleared storage or a change of role can trigger the tour again. If browser storage is blocked, dismissal still works for the current session.

## Design choices

These are patterns from Apple's published getting-started guides. They are design references, with no assumption about comparative conversion rates.

| App | Pattern in the guide | Application to MCC |
| --- | --- | --- |
| [Freeform](https://support.apple.com/guide/iphone/get-started-with-freeform-iphb86e84e2b/27/ios/27) | Begin by making a board and adding something to it. | Point owners at New job and explain the first customer step. |
| [Journal](https://support.apple.com/en-ca/guide/iphone/iph0e5ca7dd3/ios) | Suggestions are an optional way to get started. | Offer an immediate skip. Never create a sample record in a real office. |
| [Reminders](https://support.apple.com/en-us/102484) | Keep creation handy and let people add detail later. | Explain saving a lead before scheduling and attaching a receipt after saving. |
| [Fitness](https://support.apple.com/en-euro/guide/iphone/ipha5dddb411/ios) | Make a daily summary the starting point. | Teach the week strip on Today using the real schedule. |
| [Health](https://support.apple.com/guide/iphone/get-started-with-health-iphcae7451f3/27/ios/27) | Group important details and highlights. | Finish on actionable records specific to the current role. |
| [Tips](https://support.apple.com/guide/iphone/tips-iph3afc3b3fc/27/ios/27) | Short lessons are available to revisit. | Keep the whole tour replayable from navigation. |

Apple’s [onboarding guidelines](https://developer.apple.com/design/human-interface-guidelines/onboarding) and [TipKit](https://developer.apple.com/documentation/tipkit/) inform the single highlighted control or group per step. [Motion guidance](https://developer.apple.com/design/human-interface-guidelines/motion) informs the brief focus shifts and press feedback. Reduced motion uses immediate state changes. The dialog keeps the real controls inactive until dismissal.

## Local verification

With dependencies installed at the repo root and in owner-app, start `npm run preview:qa` in owner-app and run `node tests/tour.cjs` from another terminal in that directory with Chrome installed. The test supplies empty synthetic owner and crew state locally. It checks spotlight geometry, reduced motion, dismissal, replay, keyboard navigation and opening the first customer form without saving.

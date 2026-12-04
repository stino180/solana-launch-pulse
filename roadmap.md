# Data source fixes

- [x] Verify every launchpad DEX id against all CoinGecko Solana DEX pages; all four are valid, including Moonshot.
- [x] Determine the `new_pools` page cap; distinct rows returned through page 1001, so no rename or tooltip is needed.
- [ ] Automatic schedule delivery remains blocked outside the app code: the active job missed 17:00 and two test runs after recreation and authentication repair. Direct and authenticated endpoint runs succeeded, real rows exist, and the sample notice cleared. Restored `*/15 * * * *`.
- [x] Run existing tests and verify the overview renders real data without console errors.

# Backup snapshot trigger

- [ ] Accept the external cron bearer secret alongside managed schedule authentication.
- [ ] Make each 15-minute snapshot slot idempotent, including concurrent triggers.
- [ ] Add the scheduled and manually dispatchable GitHub Actions workflow.
- [ ] Verify both authentication paths and duplicate-slot behavior.

# Relative health-score calibration

- [x] Add pure relative scoring, history weighting and sub-score blending rules.
- [x] Apply seven-day launchpad baselines to live and sample series.
- [x] Show calibration progress on launchpad battery cards.
- [x] Add the requested scoring tests and verify the updated UI.

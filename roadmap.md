# Data source fixes

- [x] Verify every launchpad DEX id against all CoinGecko Solana DEX pages; all four are valid, including Moonshot.
- [x] Determine the `new_pools` page cap; distinct rows returned through page 1001, so no rename or tooltip is needed.
- [ ] Automatic schedule delivery remains blocked outside the app code: the active job missed 17:00 and two test runs after recreation and authentication repair. Direct and authenticated endpoint runs succeeded, real rows exist, and the sample notice cleared. Restored `*/15 * * * *`.
- [x] Run existing tests and verify the overview renders real data without console errors.

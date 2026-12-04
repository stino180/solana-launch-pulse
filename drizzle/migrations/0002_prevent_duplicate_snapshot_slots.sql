CREATE UNIQUE INDEX snapshots_launchpad_captured_unique
  ON public.snapshots (launchpad_id, captured_at);

COMMENT ON COLUMN public.snapshots.captured_at IS
  'Snapshot capture time; new writers normalize this to the start of each 15-minute slot.';
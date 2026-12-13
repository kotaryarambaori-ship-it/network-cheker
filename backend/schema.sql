CREATE TABLE IF NOT EXISTS network_tests (
  id BIGSERIAL PRIMARY KEY,
  carrier TEXT,
  network_type TEXT,
  ping_ms NUMERIC,
  download_mbps NUMERIC,
  upload_mbps NUMERIC,
  signal_dbm NUMERIC,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS network_tests_created_at_idx ON network_tests(created_at DESC);

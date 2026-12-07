CREATE TABLE IF NOT EXISTS stripe_events (
  event_id TEXT PRIMARY KEY NOT NULL,
  event_type TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  object_id TEXT,
  mode TEXT NOT NULL CHECK (mode IN ('test', 'live')),
  received_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS stripe_payments (
  id TEXT PRIMARY KEY NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('payment', 'subscription')),
  status TEXT NOT NULL,
  amount INTEGER,
  currency TEXT,
  customer_id TEXT,
  latest_event_created INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS stripe_subscriptions (
  id TEXT PRIMARY KEY NOT NULL,
  customer_id TEXT,
  status TEXT NOT NULL,
  price_id TEXT,
  current_period_end INTEGER,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  latest_event_created INTEGER NOT NULL
);

-- Initial PostgreSQL schema for build-commons (v0.1)
-- Privacy invariant: zero author identity columns (no email, username, account ID, or IP).

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS recipes (
  id UUID PRIMARY KEY,
  schema_version INTEGER NOT NULL DEFAULT 1 CHECK (schema_version >= 1),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'quarantined')),
  intent TEXT NOT NULL CHECK (char_length(intent) BETWEEN 10 AND 500),
  stack TEXT[] NOT NULL CHECK (cardinality(stack) BETWEEN 1 AND 16),
  constraints TEXT[] NOT NULL DEFAULT '{}' CHECK (cardinality(constraints) <= 16),
  template_files JSONB NOT NULL CHECK (jsonb_typeof(template_files) = 'array' AND jsonb_array_length(template_files) BETWEEN 1 AND 20),
  adaptation_notes TEXT NOT NULL DEFAULT '' CHECK (char_length(adaptation_notes) <= 4000),
  verification_command TEXT CHECK (verification_command IS NULL OR char_length(verification_command) <= 500),
  anonymization_report JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(anonymization_report) = 'object'),
  deletion_token_hash TEXT NOT NULL CHECK (deletion_token_hash ~ '^[0-9a-f]{64}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_recipes_status ON recipes (status);
CREATE INDEX IF NOT EXISTS idx_recipes_stack_gin ON recipes USING GIN (stack);
CREATE INDEX IF NOT EXISTS idx_recipes_constraints_gin ON recipes USING GIN (constraints);
CREATE INDEX IF NOT EXISTS idx_recipes_intent_trgm ON recipes USING GIN (intent gin_trgm_ops);

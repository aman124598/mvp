-- Initial database setup
-- Prisma handles schema migrations; this just ensures extensions are enabled

CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- fast text search
CREATE EXTENSION IF NOT EXISTS "unaccent";  -- accent-insensitive search

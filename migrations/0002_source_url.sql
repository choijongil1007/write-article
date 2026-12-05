ALTER TABLE posts ADD COLUMN source_url TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_posts_source_url ON posts(source_url) WHERE source_url IS NOT NULL;

CREATE TABLE job_shifts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES members(user_id), job_id TEXT NOT NULL REFERENCES jobs(id), started_at INTEGER NOT NULL DEFAULT (unixepoch()), ended_at INTEGER CHECK(ended_at IS NULL OR ended_at>=started_at));
CREATE UNIQUE INDEX one_active_shift ON job_shifts(user_id) WHERE ended_at IS NULL;
CREATE INDEX shifts_by_person ON job_shifts(user_id,started_at DESC);

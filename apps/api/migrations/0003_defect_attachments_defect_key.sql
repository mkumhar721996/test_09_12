-- Up
-- Defects are keyed by text ids such as DEF-1042, so attachments follow. Existing uuid values keep
-- their text form.
ALTER TABLE defect_attachments ALTER COLUMN defect_id TYPE text USING defect_id::text;

-- Added NOT VALID so existing orphan rows do not block the migration; new rows are checked at once.
ALTER TABLE defect_attachments
  ADD CONSTRAINT defect_attachments_defect_fk
  FOREIGN KEY (tenant_id, defect_id) REFERENCES defects (tenant_id, id) NOT VALID;

-- Orphans are reported, never deleted. Run this, resolve any rows, then validate:
--   SELECT DISTINCT tenant_id, defect_id FROM defect_attachments a
--    WHERE NOT EXISTS (SELECT 1 FROM defects d WHERE d.tenant_id = a.tenant_id AND d.id = a.defect_id);
--   ALTER TABLE defect_attachments VALIDATE CONSTRAINT defect_attachments_defect_fk;

-- Down
-- ALTER TABLE defect_attachments DROP CONSTRAINT defect_attachments_defect_fk;
-- Only when no 'DEF-' ids exist:
-- ALTER TABLE defect_attachments ALTER COLUMN defect_id TYPE uuid USING defect_id::uuid;

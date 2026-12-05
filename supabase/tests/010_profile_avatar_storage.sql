-- Run after migration 009 on a disposable local Supabase database.
BEGIN;

DO $$
DECLARE
  bucket storage.buckets%ROWTYPE;
  select_policy pg_policies%ROWTYPE;
  upload_policy pg_policies%ROWTYPE;
  delete_policy pg_policies%ROWTYPE;
BEGIN
  SELECT * INTO bucket FROM storage.buckets WHERE id = 'profile-avatars';
  IF NOT FOUND OR NOT bucket.public OR bucket.file_size_limit <> 5242880
     OR bucket.allowed_mime_types <> ARRAY['image/jpeg']::text[] THEN
    RAISE EXCEPTION 'profile avatar bucket is missing or has an unsafe configuration';
  END IF;

  SELECT * INTO select_policy FROM pg_policies
  WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Users inspect their own profile avatar';
  IF NOT FOUND OR select_policy.cmd <> 'SELECT'
     OR select_policy.qual NOT LIKE '%profile-avatars%'
     OR select_policy.qual NOT LIKE '%auth.uid%' THEN
    RAISE EXCEPTION 'avatar metadata policy is missing its bucket or owner check';
  END IF;

  SELECT * INTO upload_policy FROM pg_policies
  WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Users upload their own profile avatar';
  IF NOT FOUND OR upload_policy.cmd <> 'INSERT'
     OR upload_policy.with_check NOT LIKE '%profile-avatars%'
     OR upload_policy.with_check NOT LIKE '%auth.uid%' THEN
    RAISE EXCEPTION 'avatar upload policy is missing its bucket or owner check';
  END IF;

  SELECT * INTO delete_policy FROM pg_policies
  WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Users delete their own profile avatar';
  IF NOT FOUND OR delete_policy.cmd <> 'DELETE'
     OR delete_policy.qual NOT LIKE '%profile-avatars%'
     OR delete_policy.qual NOT LIKE '%auth.uid%' THEN
    RAISE EXCEPTION 'avatar delete policy is missing its bucket or owner check';
  END IF;
END $$;

-- Exercise the owner-folder rules under the ordinary authenticated role.
INSERT INTO storage.objects (bucket_id, name)
VALUES ('profile-avatars', '20000000-0000-4000-8000-000000000002/existing.jpg');
SET LOCAL request.jwt.claim.sub = '20000000-0000-4000-8000-000000000001';
SET LOCAL ROLE authenticated;
INSERT INTO storage.objects (bucket_id, name)
VALUES ('profile-avatars', '20000000-0000-4000-8000-000000000001/new.jpg');

DO $$
BEGIN
  BEGIN
    INSERT INTO storage.objects (bucket_id, name)
    VALUES ('profile-avatars', '20000000-0000-4000-8000-000000000002/forbidden.jpg');
    RAISE EXCEPTION 'authenticated user uploaded into another user folder';
  EXCEPTION WHEN insufficient_privilege THEN
    NULL;
  END;
END $$;

DELETE FROM storage.objects
WHERE bucket_id = 'profile-avatars'
  AND name = '20000000-0000-4000-8000-000000000001/new.jpg';
RESET ROLE;

ROLLBACK;

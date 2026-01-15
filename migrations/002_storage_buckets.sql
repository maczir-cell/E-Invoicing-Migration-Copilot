-- E-Invoicing Migration Copilot - Storage Buckets Setup
-- Run this after creating buckets in Supabase Dashboard

-- This file contains the SQL policies for storage buckets
-- First, create the buckets via Supabase Dashboard or API:
--   1. documents (private)
--   2. exports (private)

-- Helper function to extract org_id from storage path
-- Path format: {org_id}/{dossier_id}/{filename} or {org_id}/{filename}
CREATE OR REPLACE FUNCTION storage_path_org_id(path TEXT)
RETURNS UUID AS $$
BEGIN
    RETURN (string_to_array(path, '/'))[1]::UUID;
EXCEPTION WHEN OTHERS THEN
    RETURN NULL;
END;
$$ language 'plpgsql' IMMUTABLE;

-- Documents bucket policies
-- Note: Execute these after creating the bucket

-- Policy: Members can view documents of their orgs
DROP POLICY IF EXISTS "Members can view org documents" ON storage.objects;
CREATE POLICY "Members can view org documents"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'documents'
        AND storage_path_org_id(name) IS NOT NULL
        AND auth_org_member(storage_path_org_id(name))
    );

-- Policy: Staff can upload documents
DROP POLICY IF EXISTS "Staff can upload documents" ON storage.objects;
CREATE POLICY "Staff can upload documents"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'documents'
        AND storage_path_org_id(name) IS NOT NULL
        AND auth_org_role(storage_path_org_id(name), 'staff')
    );

-- Policy: Staff can update documents
DROP POLICY IF EXISTS "Staff can update documents" ON storage.objects;
CREATE POLICY "Staff can update documents"
    ON storage.objects FOR UPDATE
    USING (
        bucket_id = 'documents'
        AND storage_path_org_id(name) IS NOT NULL
        AND auth_org_role(storage_path_org_id(name), 'staff')
    );

-- Policy: Staff can delete documents
DROP POLICY IF EXISTS "Staff can delete documents" ON storage.objects;
CREATE POLICY "Staff can delete documents"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'documents'
        AND storage_path_org_id(name) IS NOT NULL
        AND auth_org_role(storage_path_org_id(name), 'staff')
    );

-- Exports bucket policies

-- Policy: Members can view exports
DROP POLICY IF EXISTS "Members can view org exports" ON storage.objects;
CREATE POLICY "Members can view org exports"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'exports'
        AND storage_path_org_id(name) IS NOT NULL
        AND auth_org_member(storage_path_org_id(name))
    );

-- Policy: Staff can upload exports
DROP POLICY IF EXISTS "Staff can upload exports" ON storage.objects;
CREATE POLICY "Staff can upload exports"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'exports'
        AND storage_path_org_id(name) IS NOT NULL
        AND auth_org_role(storage_path_org_id(name), 'staff')
    );

-- Policy: Staff can delete exports
DROP POLICY IF EXISTS "Staff can delete exports" ON storage.objects;
CREATE POLICY "Staff can delete exports"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'exports'
        AND storage_path_org_id(name) IS NOT NULL
        AND auth_org_role(storage_path_org_id(name), 'staff')
    );

-- Portal user document access
-- Portal editors can upload to their specific dossier folder
DROP POLICY IF EXISTS "Portal editors can upload documents" ON storage.objects;
CREATE POLICY "Portal editors can upload documents"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'documents'
        AND EXISTS (
            SELECT 1 FROM client_portal_users cpu
            JOIN dossiers d ON d.id = cpu.dossier_id
            WHERE cpu.user_id = auth.uid()
            AND cpu.role = 'client_editor'
            AND name LIKE d.org_id::text || '/' || d.id::text || '/%'
        )
    );

-- Portal users can view documents in their dossier folder
DROP POLICY IF EXISTS "Portal users can view dossier documents" ON storage.objects;
CREATE POLICY "Portal users can view dossier documents"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'documents'
        AND EXISTS (
            SELECT 1 FROM client_portal_users cpu
            JOIN dossiers d ON d.id = cpu.dossier_id
            WHERE cpu.user_id = auth.uid()
            AND name LIKE d.org_id::text || '/' || d.id::text || '/%'
        )
    );

-- E-Invoicing Migration Copilot - Initial Schema
-- This migration creates all tables, indexes, and RLS policies
-- Run with: psql -f migrations/001_initial_schema.sql

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- ENUMS
-- ============================================

-- Organization types
CREATE TYPE org_type AS ENUM ('firm', 'company');

-- Membership roles
CREATE TYPE member_role AS ENUM ('owner', 'admin', 'staff');

-- Client/company sizes
CREATE TYPE company_size AS ENUM ('micro', 'pme', 'eti', 'ge');

-- Generic status for clients
CREATE TYPE client_status AS ENUM ('active', 'paused');

-- Readiness status
CREATE TYPE readiness_status AS ENUM ('green', 'amber', 'red');

-- Checklist item status
CREATE TYPE checklist_status AS ENUM ('todo', 'in_progress', 'done', 'blocked');

-- Task status
CREATE TYPE task_status AS ENUM ('open', 'done');

-- Task priority
CREATE TYPE task_priority AS ENUM ('low', 'med', 'high');

-- Portal user role
CREATE TYPE portal_role AS ENUM ('client_viewer', 'client_editor');

-- Import source
CREATE TYPE import_source AS ENUM ('csv', 'json', 'api', 'manual');

-- Import status
CREATE TYPE import_status AS ENUM ('uploaded', 'validated', 'exported', 'failed');

-- Validation severity
CREATE TYPE validation_severity AS ENUM ('info', 'warn', 'error');

-- Export format
CREATE TYPE export_format AS ENUM ('ubl', 'facturx', 'cii');

-- Export status
CREATE TYPE export_status AS ENUM ('ready', 'sent', 'failed');

-- PDP provider
CREATE TYPE pdp_provider AS ENUM ('filedrop', 'api_stub', 'sftp_stub');

-- Transmission status
CREATE TYPE transmission_status AS ENUM ('queued', 'sent', 'ack', 'rejected', 'failed');

-- Reminder channel
CREATE TYPE reminder_channel AS ENUM ('email');

-- Billing status
CREATE TYPE billing_status AS ENUM ('trialing', 'active', 'past_due', 'canceled', 'unpaid', 'paused');

-- Document type
CREATE TYPE document_type AS ENUM ('kbis', 'rib', 'cgv', 'process', 'invoice', 'other');

-- ============================================
-- TABLES
-- ============================================

-- Organizations (tenants)
CREATE TABLE organisations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    type org_type NOT NULL DEFAULT 'company',
    locale VARCHAR(5) NOT NULL DEFAULT 'fr',
    timezone VARCHAR(50) NOT NULL DEFAULT 'Europe/Paris',
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Memberships (users belong to organizations)
CREATE TABLE memberships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role member_role NOT NULL DEFAULT 'staff',
    invited_by UUID REFERENCES auth.users(id),
    invite_accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(org_id, user_id)
);

-- Clients (companies managed by the organization)
CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    legal_name VARCHAR(255) NOT NULL,
    siren VARCHAR(9),
    siret VARCHAR(14),
    vat_number VARCHAR(20),
    address JSONB DEFAULT '{}',
    contact_email VARCHAR(255),
    contact_phone VARCHAR(50),
    sector VARCHAR(100),
    size company_size,
    status client_status NOT NULL DEFAULT 'active',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Dossiers (migration projects)
CREATE TABLE dossiers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    target_go_live_date DATE,
    readiness_score INT DEFAULT 0 CHECK (readiness_score >= 0 AND readiness_score <= 100),
    readiness_status readiness_status NOT NULL DEFAULT 'red',
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Client portal users (external access to specific dossiers)
CREATE TABLE client_portal_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dossier_id UUID NOT NULL REFERENCES dossiers(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    role portal_role NOT NULL DEFAULT 'client_viewer',
    invite_token VARCHAR(64) UNIQUE,
    invite_expires_at TIMESTAMPTZ,
    user_id UUID REFERENCES auth.users(id),
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(dossier_id, email)
);

-- Checklist items
CREATE TABLE checklists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dossier_id UUID NOT NULL REFERENCES dossiers(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL,
    item_key VARCHAR(100) NOT NULL,
    label VARCHAR(255) NOT NULL,
    description TEXT,
    status checklist_status NOT NULL DEFAULT 'todo',
    evidence_required BOOLEAN NOT NULL DEFAULT false,
    due_date DATE,
    assigned_to_user_id UUID REFERENCES auth.users(id),
    completed_at TIMESTAMPTZ,
    completed_by UUID REFERENCES auth.users(id),
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tasks
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dossier_id UUID NOT NULL REFERENCES dossiers(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status task_status NOT NULL DEFAULT 'open',
    priority task_priority NOT NULL DEFAULT 'med',
    assigned_to_user_id UUID REFERENCES auth.users(id),
    due_date DATE,
    completed_at TIMESTAMPTZ,
    completed_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Documents
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    dossier_id UUID REFERENCES dossiers(id) ON DELETE CASCADE,
    type document_type NOT NULL DEFAULT 'other',
    name VARCHAR(255) NOT NULL,
    storage_bucket VARCHAR(100) NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100),
    size_bytes BIGINT,
    sha256 VARCHAR(64),
    uploaded_by UUID NOT NULL REFERENCES auth.users(id),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Invoice imports
CREATE TABLE invoice_imports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dossier_id UUID NOT NULL REFERENCES dossiers(id) ON DELETE CASCADE,
    source import_source NOT NULL,
    period VARCHAR(7), -- YYYY-MM format
    filename VARCHAR(255),
    status import_status NOT NULL DEFAULT 'uploaded',
    stats JSONB DEFAULT '{"total": 0, "valid": 0, "errors": 0, "warnings": 0}',
    mapping JSONB, -- Column mapping for CSV imports
    created_by UUID NOT NULL REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Invoice rows (imported invoice data)
CREATE TABLE invoice_rows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_import_id UUID NOT NULL REFERENCES invoice_imports(id) ON DELETE CASCADE,
    row_number INT NOT NULL,
    invoice_number VARCHAR(100),
    invoice_type VARCHAR(50) DEFAULT 'invoice', -- invoice, credit_note, advance
    issue_date DATE,
    due_date DATE,
    -- Supplier info
    supplier_name VARCHAR(255),
    supplier_siren VARCHAR(9),
    supplier_siret VARCHAR(14),
    supplier_vat VARCHAR(20),
    supplier_address JSONB,
    -- Customer info
    customer_name VARCHAR(255),
    customer_siren VARCHAR(9),
    customer_siret VARCHAR(14),
    customer_vat VARCHAR(20),
    customer_address JSONB,
    -- Amounts
    total_ht DECIMAL(15, 2),
    total_tva DECIMAL(15, 2),
    total_ttc DECIMAL(15, 2),
    vat_breakdown JSONB, -- [{rate: 20, base: 100, amount: 20}]
    currency VARCHAR(3) DEFAULT 'EUR',
    -- Payment
    payment_terms VARCHAR(255),
    payment_means VARCHAR(100),
    bank_account JSONB,
    -- Delivery
    delivery_date DATE,
    delivery_address JSONB,
    -- References
    purchase_order_ref VARCHAR(100),
    contract_ref VARCHAR(100),
    -- Line items (optional detailed storage)
    line_items JSONB,
    -- Raw data for debugging
    raw JSONB,
    -- Deduplication hash
    hash VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Validations (validation results)
CREATE TABLE validations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_import_id UUID NOT NULL REFERENCES invoice_imports(id) ON DELETE CASCADE,
    invoice_row_id UUID REFERENCES invoice_rows(id) ON DELETE CASCADE,
    severity validation_severity NOT NULL,
    rule_key VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    field_path VARCHAR(255),
    suggestion TEXT,
    -- User can accept/dismiss errors
    accepted BOOLEAN DEFAULT false,
    accepted_by UUID REFERENCES auth.users(id),
    accepted_at TIMESTAMPTZ,
    accepted_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Exports
CREATE TABLE exports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_import_id UUID NOT NULL REFERENCES invoice_imports(id) ON DELETE CASCADE,
    format export_format NOT NULL,
    status export_status NOT NULL DEFAULT 'ready',
    storage_path VARCHAR(500),
    filename VARCHAR(255),
    invoice_count INT DEFAULT 0,
    error_count INT DEFAULT 0,
    report JSONB,
    error TEXT,
    created_by UUID NOT NULL REFERENCES auth.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PDP Connectors
CREATE TABLE pdp_connectors (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    provider pdp_provider NOT NULL,
    config JSONB DEFAULT '{}', -- Encrypted sensitive data
    enabled BOOLEAN NOT NULL DEFAULT false,
    last_test_at TIMESTAMPTZ,
    last_test_success BOOLEAN,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PDP Transmissions
CREATE TABLE pdp_transmissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    export_id UUID NOT NULL REFERENCES exports(id) ON DELETE CASCADE,
    connector_id UUID NOT NULL REFERENCES pdp_connectors(id) ON DELETE CASCADE,
    status transmission_status NOT NULL DEFAULT 'queued',
    remote_id VARCHAR(255),
    last_error TEXT,
    timeline JSONB DEFAULT '[]', -- [{status, timestamp, message}]
    retry_count INT DEFAULT 0,
    next_retry_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Reminders
CREATE TABLE reminders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dossier_id UUID REFERENCES dossiers(id) ON DELETE CASCADE,
    org_id UUID REFERENCES organisations(id) ON DELETE CASCADE,
    channel reminder_channel NOT NULL DEFAULT 'email',
    type VARCHAR(50) NOT NULL, -- staff_digest, client_missing_docs, etc.
    schedule JSONB NOT NULL, -- {cron: "0 9 * * 1", timezone: "Europe/Paris"}
    enabled BOOLEAN NOT NULL DEFAULT true,
    recipient_email VARCHAR(255),
    last_sent_at TIMESTAMPTZ,
    next_send_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Usage counters (for billing/limits)
CREATE TABLE usage_counters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
    period VARCHAR(7) NOT NULL, -- YYYY-MM
    dossiers_active INT DEFAULT 0,
    imports_count INT DEFAULT 0,
    exports_count INT DEFAULT 0,
    api_calls INT DEFAULT 0,
    storage_bytes BIGINT DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(org_id, period)
);

-- Billing customers (Stripe integration)
CREATE TABLE billing_customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID NOT NULL REFERENCES organisations(id) ON DELETE CASCADE UNIQUE,
    stripe_customer_id VARCHAR(100) UNIQUE,
    stripe_subscription_id VARCHAR(100),
    plan_key VARCHAR(50) NOT NULL DEFAULT 'starter',
    status billing_status NOT NULL DEFAULT 'trialing',
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    trial_ends_at TIMESTAMPTZ,
    cancel_at_period_end BOOLEAN DEFAULT false,
    grace_period_ends_at TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Stripe webhook events (idempotency)
CREATE TABLE stripe_webhook_events (
    id VARCHAR(100) PRIMARY KEY, -- Stripe event ID
    type VARCHAR(100) NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    data JSONB
);

-- Audit logs
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID REFERENCES organisations(id) ON DELETE SET NULL,
    actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    actor_email VARCHAR(255),
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID,
    payload JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================

-- Memberships
CREATE INDEX idx_memberships_org_id ON memberships(org_id);
CREATE INDEX idx_memberships_user_id ON memberships(user_id);

-- Clients
CREATE INDEX idx_clients_org_id ON clients(org_id);
CREATE INDEX idx_clients_siren ON clients(siren) WHERE siren IS NOT NULL;
CREATE INDEX idx_clients_siret ON clients(siret) WHERE siret IS NOT NULL;
CREATE INDEX idx_clients_status ON clients(org_id, status);

-- Dossiers
CREATE INDEX idx_dossiers_org_id ON dossiers(org_id);
CREATE INDEX idx_dossiers_client_id ON dossiers(client_id);
CREATE INDEX idx_dossiers_readiness ON dossiers(org_id, readiness_status);
CREATE INDEX idx_dossiers_target_date ON dossiers(target_go_live_date) WHERE target_go_live_date IS NOT NULL;

-- Portal users
CREATE INDEX idx_portal_users_dossier ON client_portal_users(dossier_id);
CREATE INDEX idx_portal_users_email ON client_portal_users(email);
CREATE INDEX idx_portal_users_token ON client_portal_users(invite_token) WHERE invite_token IS NOT NULL;
CREATE INDEX idx_portal_users_user_id ON client_portal_users(user_id) WHERE user_id IS NOT NULL;

-- Checklists
CREATE INDEX idx_checklists_dossier ON checklists(dossier_id);
CREATE INDEX idx_checklists_status ON checklists(dossier_id, status);
CREATE INDEX idx_checklists_assigned ON checklists(assigned_to_user_id) WHERE assigned_to_user_id IS NOT NULL;

-- Tasks
CREATE INDEX idx_tasks_dossier ON tasks(dossier_id);
CREATE INDEX idx_tasks_status ON tasks(dossier_id, status);
CREATE INDEX idx_tasks_assigned ON tasks(assigned_to_user_id) WHERE assigned_to_user_id IS NOT NULL;

-- Documents
CREATE INDEX idx_documents_org ON documents(org_id);
CREATE INDEX idx_documents_dossier ON documents(dossier_id) WHERE dossier_id IS NOT NULL;
CREATE INDEX idx_documents_type ON documents(org_id, type);

-- Invoice imports
CREATE INDEX idx_imports_dossier ON invoice_imports(dossier_id);
CREATE INDEX idx_imports_status ON invoice_imports(dossier_id, status);
CREATE INDEX idx_imports_period ON invoice_imports(dossier_id, period);

-- Invoice rows
CREATE INDEX idx_invoice_rows_import ON invoice_rows(invoice_import_id);
CREATE INDEX idx_invoice_rows_number ON invoice_rows(invoice_import_id, invoice_number);
CREATE INDEX idx_invoice_rows_hash ON invoice_rows(hash) WHERE hash IS NOT NULL;
CREATE INDEX idx_invoice_rows_date ON invoice_rows(issue_date);

-- Validations
CREATE INDEX idx_validations_import ON validations(invoice_import_id);
CREATE INDEX idx_validations_row ON validations(invoice_row_id) WHERE invoice_row_id IS NOT NULL;
CREATE INDEX idx_validations_severity ON validations(invoice_import_id, severity);

-- Exports
CREATE INDEX idx_exports_import ON exports(invoice_import_id);
CREATE INDEX idx_exports_status ON exports(status);

-- Connectors
CREATE INDEX idx_connectors_org ON pdp_connectors(org_id);

-- Transmissions
CREATE INDEX idx_transmissions_export ON pdp_transmissions(export_id);
CREATE INDEX idx_transmissions_status ON pdp_transmissions(status);
CREATE INDEX idx_transmissions_retry ON pdp_transmissions(next_retry_at) WHERE next_retry_at IS NOT NULL;

-- Reminders
CREATE INDEX idx_reminders_dossier ON reminders(dossier_id) WHERE dossier_id IS NOT NULL;
CREATE INDEX idx_reminders_org ON reminders(org_id) WHERE org_id IS NOT NULL;
CREATE INDEX idx_reminders_next_send ON reminders(next_send_at) WHERE enabled = true;

-- Usage counters
CREATE INDEX idx_usage_org_period ON usage_counters(org_id, period);

-- Billing
CREATE INDEX idx_billing_stripe_customer ON billing_customers(stripe_customer_id) WHERE stripe_customer_id IS NOT NULL;
CREATE INDEX idx_billing_status ON billing_customers(status);

-- Audit logs
CREATE INDEX idx_audit_org ON audit_logs(org_id) WHERE org_id IS NOT NULL;
CREATE INDEX idx_audit_actor ON audit_logs(actor_user_id) WHERE actor_user_id IS NOT NULL;
CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at DESC);

-- Webhook events
CREATE INDEX idx_webhook_type ON stripe_webhook_events(type);
CREATE INDEX idx_webhook_processed ON stripe_webhook_events(processed_at);

-- ============================================
-- FUNCTIONS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Function to check org membership
CREATE OR REPLACE FUNCTION auth_org_member(org_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM memberships
        WHERE org_id = org_uuid
        AND user_id = auth.uid()
    );
END;
$$ language 'plpgsql' SECURITY DEFINER;

-- Function to check org membership with specific role
CREATE OR REPLACE FUNCTION auth_org_role(org_uuid UUID, required_role member_role)
RETURNS BOOLEAN AS $$
DECLARE
    user_role member_role;
BEGIN
    SELECT role INTO user_role
    FROM memberships
    WHERE org_id = org_uuid AND user_id = auth.uid();

    IF user_role IS NULL THEN
        RETURN FALSE;
    END IF;

    -- Role hierarchy: owner > admin > staff
    CASE required_role
        WHEN 'staff' THEN RETURN TRUE;
        WHEN 'admin' THEN RETURN user_role IN ('owner', 'admin');
        WHEN 'owner' THEN RETURN user_role = 'owner';
        ELSE RETURN FALSE;
    END CASE;
END;
$$ language 'plpgsql' SECURITY DEFINER;

-- Function to check portal access
CREATE OR REPLACE FUNCTION auth_portal_access(dossier_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM client_portal_users
        WHERE dossier_id = dossier_uuid
        AND user_id = auth.uid()
    );
END;
$$ language 'plpgsql' SECURITY DEFINER;

-- Function to get user's org IDs
CREATE OR REPLACE FUNCTION get_user_org_ids()
RETURNS SETOF UUID AS $$
BEGIN
    RETURN QUERY
    SELECT org_id FROM memberships WHERE user_id = auth.uid();
END;
$$ language 'plpgsql' SECURITY DEFINER;

-- Function to update readiness score
CREATE OR REPLACE FUNCTION update_dossier_readiness()
RETURNS TRIGGER AS $$
DECLARE
    total_items INT;
    done_items INT;
    blocked_items INT;
    new_score INT;
    new_status readiness_status;
BEGIN
    SELECT
        COUNT(*),
        COUNT(*) FILTER (WHERE status = 'done'),
        COUNT(*) FILTER (WHERE status = 'blocked')
    INTO total_items, done_items, blocked_items
    FROM checklists
    WHERE dossier_id = COALESCE(NEW.dossier_id, OLD.dossier_id);

    IF total_items = 0 THEN
        new_score := 0;
    ELSE
        new_score := (done_items * 100) / total_items;
    END IF;

    IF blocked_items > 0 OR new_score < 30 THEN
        new_status := 'red';
    ELSIF new_score < 70 THEN
        new_status := 'amber';
    ELSE
        new_status := 'green';
    END IF;

    UPDATE dossiers
    SET readiness_score = new_score, readiness_status = new_status, updated_at = NOW()
    WHERE id = COALESCE(NEW.dossier_id, OLD.dossier_id);

    RETURN COALESCE(NEW, OLD);
END;
$$ language 'plpgsql';

-- ============================================
-- TRIGGERS
-- ============================================

-- Updated_at triggers
CREATE TRIGGER update_organisations_updated_at BEFORE UPDATE ON organisations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_memberships_updated_at BEFORE UPDATE ON memberships
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_dossiers_updated_at BEFORE UPDATE ON dossiers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_portal_users_updated_at BEFORE UPDATE ON client_portal_users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_checklists_updated_at BEFORE UPDATE ON checklists
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_imports_updated_at BEFORE UPDATE ON invoice_imports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_connectors_updated_at BEFORE UPDATE ON pdp_connectors
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transmissions_updated_at BEFORE UPDATE ON pdp_transmissions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_reminders_updated_at BEFORE UPDATE ON reminders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_billing_updated_at BEFORE UPDATE ON billing_customers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Readiness trigger
CREATE TRIGGER update_readiness_on_checklist_change
    AFTER INSERT OR UPDATE OR DELETE ON checklists
    FOR EACH ROW EXECUTE FUNCTION update_dossier_readiness();

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE dossiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_portal_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_rows ENABLE ROW LEVEL SECURITY;
ALTER TABLE validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE exports ENABLE ROW LEVEL SECURITY;
ALTER TABLE pdp_connectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE pdp_transmissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE usage_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================
-- RLS POLICIES
-- ============================================

-- Organisations: members can see their orgs
CREATE POLICY "Users can view their organisations"
    ON organisations FOR SELECT
    USING (auth_org_member(id));

CREATE POLICY "Owners and admins can update organisations"
    ON organisations FOR UPDATE
    USING (auth_org_role(id, 'admin'));

-- Memberships
CREATE POLICY "Users can view memberships of their orgs"
    ON memberships FOR SELECT
    USING (auth_org_member(org_id));

CREATE POLICY "Owners and admins can manage memberships"
    ON memberships FOR INSERT
    WITH CHECK (auth_org_role(org_id, 'admin'));

CREATE POLICY "Owners and admins can update memberships"
    ON memberships FOR UPDATE
    USING (auth_org_role(org_id, 'admin'));

CREATE POLICY "Owners and admins can delete memberships"
    ON memberships FOR DELETE
    USING (auth_org_role(org_id, 'admin') AND user_id != auth.uid());

-- Clients
CREATE POLICY "Members can view clients"
    ON clients FOR SELECT
    USING (auth_org_member(org_id));

CREATE POLICY "Staff+ can create clients"
    ON clients FOR INSERT
    WITH CHECK (auth_org_role(org_id, 'staff'));

CREATE POLICY "Staff+ can update clients"
    ON clients FOR UPDATE
    USING (auth_org_role(org_id, 'staff'));

CREATE POLICY "Admins+ can delete clients"
    ON clients FOR DELETE
    USING (auth_org_role(org_id, 'admin'));

-- Dossiers
CREATE POLICY "Members can view dossiers"
    ON dossiers FOR SELECT
    USING (auth_org_member(org_id) OR auth_portal_access(id));

CREATE POLICY "Staff+ can create dossiers"
    ON dossiers FOR INSERT
    WITH CHECK (auth_org_role(org_id, 'staff'));

CREATE POLICY "Staff+ can update dossiers"
    ON dossiers FOR UPDATE
    USING (auth_org_role(org_id, 'staff'));

CREATE POLICY "Admins+ can delete dossiers"
    ON dossiers FOR DELETE
    USING (auth_org_role(org_id, 'admin'));

-- Portal users
CREATE POLICY "Members and portal users can view portal users"
    ON client_portal_users FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM dossiers d
            WHERE d.id = dossier_id AND auth_org_member(d.org_id)
        )
        OR (user_id = auth.uid())
    );

CREATE POLICY "Staff+ can manage portal users"
    ON client_portal_users FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM dossiers d
            WHERE d.id = dossier_id AND auth_org_role(d.org_id, 'staff')
        )
    );

CREATE POLICY "Staff+ can update portal users"
    ON client_portal_users FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM dossiers d
            WHERE d.id = dossier_id AND auth_org_role(d.org_id, 'staff')
        )
    );

CREATE POLICY "Staff+ can delete portal users"
    ON client_portal_users FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM dossiers d
            WHERE d.id = dossier_id AND auth_org_role(d.org_id, 'staff')
        )
    );

-- Checklists
CREATE POLICY "Members and portal users can view checklists"
    ON checklists FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM dossiers d
            WHERE d.id = dossier_id AND (auth_org_member(d.org_id) OR auth_portal_access(d.id))
        )
    );

CREATE POLICY "Staff+ can manage checklists"
    ON checklists FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM dossiers d
            WHERE d.id = dossier_id AND auth_org_role(d.org_id, 'staff')
        )
    );

CREATE POLICY "Staff+ and portal editors can update checklists"
    ON checklists FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM dossiers d
            WHERE d.id = dossier_id AND auth_org_role(d.org_id, 'staff')
        )
        OR EXISTS (
            SELECT 1 FROM client_portal_users cpu
            WHERE cpu.dossier_id = dossier_id
            AND cpu.user_id = auth.uid()
            AND cpu.role = 'client_editor'
        )
    );

CREATE POLICY "Staff+ can delete checklists"
    ON checklists FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM dossiers d
            WHERE d.id = dossier_id AND auth_org_role(d.org_id, 'staff')
        )
    );

-- Tasks
CREATE POLICY "Members can view tasks"
    ON tasks FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM dossiers d
            WHERE d.id = dossier_id AND auth_org_member(d.org_id)
        )
    );

CREATE POLICY "Staff+ can manage tasks"
    ON tasks FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM dossiers d
            WHERE d.id = dossier_id AND auth_org_role(d.org_id, 'staff')
        )
    );

-- Documents
CREATE POLICY "Members and portal users can view documents"
    ON documents FOR SELECT
    USING (
        auth_org_member(org_id)
        OR (dossier_id IS NOT NULL AND auth_portal_access(dossier_id))
    );

CREATE POLICY "Staff+ can create documents"
    ON documents FOR INSERT
    WITH CHECK (auth_org_role(org_id, 'staff'));

CREATE POLICY "Portal editors can upload documents to their dossier"
    ON documents FOR INSERT
    WITH CHECK (
        dossier_id IS NOT NULL
        AND EXISTS (
            SELECT 1 FROM client_portal_users cpu
            WHERE cpu.dossier_id = documents.dossier_id
            AND cpu.user_id = auth.uid()
            AND cpu.role = 'client_editor'
        )
    );

CREATE POLICY "Staff+ can delete documents"
    ON documents FOR DELETE
    USING (auth_org_role(org_id, 'staff'));

-- Invoice imports
CREATE POLICY "Members can view imports"
    ON invoice_imports FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM dossiers d
            WHERE d.id = dossier_id AND auth_org_member(d.org_id)
        )
    );

CREATE POLICY "Staff+ can manage imports"
    ON invoice_imports FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM dossiers d
            WHERE d.id = dossier_id AND auth_org_role(d.org_id, 'staff')
        )
    );

-- Invoice rows
CREATE POLICY "Members can view invoice rows"
    ON invoice_rows FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM invoice_imports i
            JOIN dossiers d ON d.id = i.dossier_id
            WHERE i.id = invoice_import_id AND auth_org_member(d.org_id)
        )
    );

CREATE POLICY "Staff+ can manage invoice rows"
    ON invoice_rows FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM invoice_imports i
            JOIN dossiers d ON d.id = i.dossier_id
            WHERE i.id = invoice_import_id AND auth_org_role(d.org_id, 'staff')
        )
    );

-- Validations
CREATE POLICY "Members and portal can view validations"
    ON validations FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM invoice_imports i
            JOIN dossiers d ON d.id = i.dossier_id
            WHERE i.id = invoice_import_id
            AND (auth_org_member(d.org_id) OR auth_portal_access(d.id))
        )
    );

CREATE POLICY "Staff+ can manage validations"
    ON validations FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM invoice_imports i
            JOIN dossiers d ON d.id = i.dossier_id
            WHERE i.id = invoice_import_id AND auth_org_role(d.org_id, 'staff')
        )
    );

-- Exports
CREATE POLICY "Members can view exports"
    ON exports FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM invoice_imports i
            JOIN dossiers d ON d.id = i.dossier_id
            WHERE i.id = invoice_import_id AND auth_org_member(d.org_id)
        )
    );

CREATE POLICY "Staff+ can manage exports"
    ON exports FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM invoice_imports i
            JOIN dossiers d ON d.id = i.dossier_id
            WHERE i.id = invoice_import_id AND auth_org_role(d.org_id, 'staff')
        )
    );

-- Connectors
CREATE POLICY "Members can view connectors"
    ON pdp_connectors FOR SELECT
    USING (auth_org_member(org_id));

CREATE POLICY "Admins can manage connectors"
    ON pdp_connectors FOR ALL
    USING (auth_org_role(org_id, 'admin'));

-- Transmissions
CREATE POLICY "Members can view transmissions"
    ON pdp_transmissions FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM pdp_connectors c
            WHERE c.id = connector_id AND auth_org_member(c.org_id)
        )
    );

CREATE POLICY "Staff+ can manage transmissions"
    ON pdp_transmissions FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM pdp_connectors c
            WHERE c.id = connector_id AND auth_org_role(c.org_id, 'staff')
        )
    );

-- Reminders
CREATE POLICY "Members can view reminders"
    ON reminders FOR SELECT
    USING (
        (org_id IS NOT NULL AND auth_org_member(org_id))
        OR (dossier_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM dossiers d WHERE d.id = dossier_id AND auth_org_member(d.org_id)
        ))
    );

CREATE POLICY "Admins can manage reminders"
    ON reminders FOR ALL
    USING (
        (org_id IS NOT NULL AND auth_org_role(org_id, 'admin'))
        OR (dossier_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM dossiers d WHERE d.id = dossier_id AND auth_org_role(d.org_id, 'admin')
        ))
    );

-- Usage counters
CREATE POLICY "Members can view usage"
    ON usage_counters FOR SELECT
    USING (auth_org_member(org_id));

-- Note: Usage counters should only be modified by service role

-- Billing
CREATE POLICY "Members can view billing"
    ON billing_customers FOR SELECT
    USING (auth_org_member(org_id));

CREATE POLICY "Owners can update billing"
    ON billing_customers FOR UPDATE
    USING (auth_org_role(org_id, 'owner'));

-- Note: Billing creation/deletion should only be done by service role

-- Audit logs
CREATE POLICY "Members can view audit logs of their org"
    ON audit_logs FOR SELECT
    USING (org_id IS NULL OR auth_org_member(org_id));

-- Note: Audit log insertion should only be done by service role

-- ============================================
-- STORAGE POLICIES (run these in Supabase dashboard or via API)
-- ============================================

-- Note: Run these in your Supabase project to create storage buckets and policies
--
-- -- Create buckets
-- INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('exports', 'exports', false);
--
-- -- Documents bucket policies
-- CREATE POLICY "Members can view org documents"
--     ON storage.objects FOR SELECT
--     USING (
--         bucket_id = 'documents'
--         AND auth_org_member((storage.foldername(name))[1]::uuid)
--     );
--
-- CREATE POLICY "Staff can upload documents"
--     ON storage.objects FOR INSERT
--     WITH CHECK (
--         bucket_id = 'documents'
--         AND auth_org_role((storage.foldername(name))[1]::uuid, 'staff')
--     );
--
-- CREATE POLICY "Staff can delete documents"
--     ON storage.objects FOR DELETE
--     USING (
--         bucket_id = 'documents'
--         AND auth_org_role((storage.foldername(name))[1]::uuid, 'staff')
--     );
--
-- -- Exports bucket policies (similar structure)
-- CREATE POLICY "Members can view org exports"
--     ON storage.objects FOR SELECT
--     USING (
--         bucket_id = 'exports'
--         AND auth_org_member((storage.foldername(name))[1]::uuid)
--     );

-- ============================================
-- SEED DATA (optional, for development)
-- ============================================

-- Default checklist templates (can be customized per org)
-- This is handled in the application seed script

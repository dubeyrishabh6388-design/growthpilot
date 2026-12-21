--
-- PostgreSQL database dump
--

\restrict 5QGaamRpINNWIvfWXoGcjumKUfYBArUbfdk87e2aUdRdP6U0e916NcW4RGP2i5A

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: _prisma_migrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public._prisma_migrations (
    id character varying(36) NOT NULL,
    checksum character varying(64) NOT NULL,
    finished_at timestamp with time zone,
    migration_name character varying(255) NOT NULL,
    logs text,
    rolled_back_at timestamp with time zone,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    applied_steps_count integer DEFAULT 0 NOT NULL
);


--
-- Name: ad_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ad_accounts (
    id text NOT NULL,
    integration_id text NOT NULL,
    external_customer_id text NOT NULL,
    name text NOT NULL,
    currency text DEFAULT 'USD'::text NOT NULL,
    timezone text DEFAULT 'UTC'::text NOT NULL,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: ad_daily_metrics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ad_daily_metrics (
    id text NOT NULL,
    ad_account_id text NOT NULL,
    campaign_id text NOT NULL,
    campaign_name text NOT NULL,
    date date NOT NULL,
    impressions bigint DEFAULT 0 NOT NULL,
    clicks bigint DEFAULT 0 NOT NULL,
    cost_micros bigint DEFAULT 0 NOT NULL,
    conversions numeric(12,4) DEFAULT 0 NOT NULL,
    conversion_value_micros bigint DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: analytics_daily; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.analytics_daily (
    id text NOT NULL,
    website_id text NOT NULL,
    source text NOT NULL,
    date date NOT NULL,
    dimensions jsonb DEFAULT '{}'::jsonb NOT NULL,
    metrics jsonb DEFAULT '{}'::jsonb NOT NULL,
    source_metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    dimensions_hash text DEFAULT ''::text NOT NULL
);


--
-- Name: approvals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.approvals (
    id text NOT NULL,
    entity_type text NOT NULL,
    entity_id text NOT NULL,
    reviewer_id text,
    status text DEFAULT 'PENDING'::text NOT NULL,
    decision_at timestamp(3) without time zone,
    comment text,
    version integer DEFAULT 1 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id text NOT NULL,
    organization_id text NOT NULL,
    actor_id text,
    action text NOT NULL,
    entity_type text NOT NULL,
    entity_id text NOT NULL,
    outcome text DEFAULT 'SUCCESS'::text NOT NULL,
    ip_address text,
    user_agent text,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    occurred_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: backlink_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.backlink_history (
    id text NOT NULL,
    backlink_id text NOT NULL,
    previous_status text NOT NULL,
    new_status text NOT NULL,
    http_status integer,
    rel_attribute text,
    anchor_text text,
    reason text,
    recorded_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: backlinks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.backlinks (
    id text NOT NULL,
    website_id text NOT NULL,
    source_url text NOT NULL,
    source_domain text NOT NULL,
    target_url text NOT NULL,
    anchor_text text,
    attributes text[] DEFAULT ARRAY['dofollow'::text],
    provider text DEFAULT 'CSV_IMPORT'::text NOT NULL,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    first_seen_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    last_seen_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    organization_id text NOT NULL,
    anchor_category text DEFAULT 'GENERIC'::text NOT NULL,
    rel_attribute text DEFAULT 'dofollow'::text NOT NULL,
    http_status integer,
    verification_result text,
    last_verified_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: brands; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.brands (
    id text NOT NULL,
    organization_id text NOT NULL,
    name text NOT NULL,
    market text,
    language text DEFAULT 'en'::text NOT NULL,
    tags text[] DEFAULT ARRAY[]::text[],
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: campaigns; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.campaigns (
    id text NOT NULL,
    organization_id text NOT NULL,
    name text NOT NULL,
    channel text NOT NULL,
    goal text,
    budget_micros bigint DEFAULT 0 NOT NULL,
    currency text DEFAULT 'USD'::text NOT NULL,
    start_date date NOT NULL,
    end_date date,
    status text DEFAULT 'PLANNED'::text NOT NULL,
    owner_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: competitor_analysis_runs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.competitor_analysis_runs (
    id text NOT NULL,
    organization_id text NOT NULL,
    website_id text NOT NULL,
    competitor_domain_id text NOT NULL,
    analysis_type text NOT NULL,
    status text DEFAULT 'QUEUED'::text NOT NULL,
    job_id text,
    started_at timestamp(3) without time zone,
    completed_at timestamp(3) without time zone,
    failure_reason text,
    provider text DEFAULT 'DATAFORSEO'::text NOT NULL,
    provider_cost numeric(8,4),
    provider_request_count integer DEFAULT 0 NOT NULL,
    metrics_summary jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: competitor_backlink_gaps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.competitor_backlink_gaps (
    id text NOT NULL,
    competitor_domain_id text NOT NULL,
    referring_domain text NOT NULL,
    domain_authority integer,
    competitor_links_count integer DEFAULT 1 NOT NULL,
    user_links_count integer DEFAULT 0 NOT NULL,
    target_competitor_url text,
    data_source text DEFAULT 'DATAFORSEO_LIVE'::text NOT NULL,
    discovered_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: competitor_content_audits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.competitor_content_audits (
    id text NOT NULL,
    competitor_domain_id text NOT NULL,
    keyword text,
    competitor_url text NOT NULL,
    user_url text,
    crawl_status text DEFAULT 'SUCCESS'::text NOT NULL,
    failure_reason text,
    competitor_title text,
    competitor_meta_desc text,
    competitor_word_count integer,
    competitor_h1_count integer,
    competitor_h2_count integer,
    competitor_schema_types text[] DEFAULT ARRAY[]::text[] NOT NULL,
    competitor_internal_links integer,
    competitor_external_links integer,
    user_title text,
    user_meta_desc text,
    user_word_count integer,
    user_h1_count integer,
    user_h2_count integer,
    user_schema_types text[] DEFAULT ARRAY[]::text[] NOT NULL,
    user_internal_links integer,
    user_external_links integer,
    comparison_summary jsonb DEFAULT '{}'::jsonb NOT NULL,
    audited_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: competitor_domains; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.competitor_domains (
    id text NOT NULL,
    organization_id text NOT NULL,
    website_id text NOT NULL,
    domain text NOT NULL,
    name text NOT NULL,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    first_tracked_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    last_analyzed_at timestamp(3) without time zone,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: competitor_keyword_rankings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.competitor_keyword_rankings (
    id text NOT NULL,
    competitor_domain_id text NOT NULL,
    keyword text NOT NULL,
    search_intent text,
    search_volume integer,
    keyword_difficulty integer,
    cpc numeric(10,2),
    competitor_rank integer,
    competitor_url text,
    user_rank integer,
    user_url text,
    gap_category text NOT NULL,
    search_engine text DEFAULT 'google'::text NOT NULL,
    country text DEFAULT 'us'::text NOT NULL,
    language text DEFAULT 'en'::text NOT NULL,
    device text DEFAULT 'desktop'::text NOT NULL,
    data_source text DEFAULT 'DATAFORSEO_LIVE'::text NOT NULL,
    observed_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: competitor_opportunities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.competitor_opportunities (
    id text NOT NULL,
    organization_id text NOT NULL,
    website_id text NOT NULL,
    competitor_domain_id text NOT NULL,
    type text NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    priority text NOT NULL,
    opportunity_score numeric(3,2) NOT NULL,
    confidence numeric(3,2) DEFAULT 1.00 NOT NULL,
    formula_version text DEFAULT 'v1.0'::text NOT NULL,
    scoring_inputs jsonb DEFAULT '{}'::jsonb NOT NULL,
    evidence jsonb DEFAULT '{}'::jsonb NOT NULL,
    suggested_action text NOT NULL,
    status text DEFAULT 'OPEN'::text NOT NULL,
    recommendation_id text,
    deduplication_key text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: content_activity_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_activity_logs (
    id text NOT NULL,
    content_item_id text NOT NULL,
    actor_id text,
    action text NOT NULL,
    details jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: content_approvals; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_approvals (
    id text NOT NULL,
    content_item_id text NOT NULL,
    reviewer_id text,
    requested_by_id text,
    status text DEFAULT 'PENDING'::text NOT NULL,
    decision text,
    feedback text,
    version integer DEFAULT 1 NOT NULL,
    decision_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: content_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_assignments (
    id text NOT NULL,
    content_item_id text NOT NULL,
    user_id text NOT NULL,
    assigned_by_id text,
    role text DEFAULT 'WRITER'::text NOT NULL,
    due_date timestamp(3) without time zone,
    status text DEFAULT 'PENDING'::text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: content_comments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_comments (
    id text NOT NULL,
    content_item_id text NOT NULL,
    author_id text NOT NULL,
    parent_id text,
    content text NOT NULL,
    revision_number integer,
    is_resolved boolean DEFAULT false NOT NULL,
    resolved_by_id text,
    resolved_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: content_items; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_items (
    id text NOT NULL,
    organization_id text NOT NULL,
    website_id text,
    campaign_id text,
    type text DEFAULT 'BLOG_POST'::text NOT NULL,
    title text NOT NULL,
    brief jsonb DEFAULT '{}'::jsonb NOT NULL,
    body_markdown text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'DRAFT'::text NOT NULL,
    owner_id text,
    version integer DEFAULT 1 NOT NULL,
    scheduled_for timestamp(3) without time zone,
    published_at timestamp(3) without time zone,
    published_url text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    brand_id text,
    featured_image_url text,
    meta_description text,
    read_time_minutes integer DEFAULT 0 NOT NULL,
    secondary_keywords text[] DEFAULT ARRAY[]::text[],
    seo_title text,
    slug text,
    target_keyword text,
    word_count integer DEFAULT 0 NOT NULL
);


--
-- Name: content_revisions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_revisions (
    id text NOT NULL,
    content_item_id text NOT NULL,
    version integer NOT NULL,
    title_snapshot text NOT NULL,
    body_snapshot text NOT NULL,
    seo_title_snapshot text,
    meta_desc_snapshot text,
    target_keyword_snapshot text,
    change_summary text,
    word_count integer DEFAULT 0 NOT NULL,
    editor_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    secondary_keywords_snapshot text[] DEFAULT ARRAY[]::text[],
    slug_snapshot text,
    featured_image_snapshot text,
    website_id_snapshot text,
    brand_id_snapshot text,
    scheduled_for_snapshot timestamp(3) without time zone
);


--
-- Name: content_tag_relations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_tag_relations (
    content_item_id text NOT NULL,
    tag_id text NOT NULL
);


--
-- Name: content_tags; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_tags (
    id text NOT NULL,
    organization_id text NOT NULL,
    name text NOT NULL,
    color_hex text DEFAULT '#6366F1'::text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: content_versions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_versions (
    id text NOT NULL,
    content_item_id text NOT NULL,
    version integer NOT NULL,
    content_snapshot text NOT NULL,
    editor_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: crawl_pages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.crawl_pages (
    id text NOT NULL,
    crawl_run_id text NOT NULL,
    url text NOT NULL,
    status_code integer NOT NULL,
    load_time_ms integer,
    title text,
    meta_description text,
    canonical_url text,
    h1_headings text[] DEFAULT ARRAY[]::text[],
    meta_robots text,
    inlinks_count integer DEFAULT 0 NOT NULL,
    outlinks_count integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: crawl_runs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.crawl_runs (
    id text NOT NULL,
    website_id text NOT NULL,
    config jsonb NOT NULL,
    status text DEFAULT 'QUEUED'::text NOT NULL,
    pages_crawled integer DEFAULT 0 NOT NULL,
    pages_with_issues integer DEFAULT 0 NOT NULL,
    health_score integer,
    started_at timestamp(3) without time zone,
    completed_at timestamp(3) without time zone,
    error_message text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: integrations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.integrations (
    id text NOT NULL,
    organization_id text NOT NULL,
    provider text NOT NULL,
    external_account_id text,
    display_name text,
    scopes text[] DEFAULT ARRAY[]::text[],
    encrypted_credentials text NOT NULL,
    status text DEFAULT 'CONNECTED'::text NOT NULL,
    last_synced_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: keyword_observations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.keyword_observations (
    id text NOT NULL,
    keyword_id text NOT NULL,
    provider text NOT NULL,
    date date NOT NULL,
    location text DEFAULT 'US'::text NOT NULL,
    device text DEFAULT 'DESKTOP'::text NOT NULL,
    rank integer,
    result_url text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: keywords; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.keywords (
    id text NOT NULL,
    website_id text NOT NULL,
    keyword text NOT NULL,
    target_url text,
    search_intent text,
    priority text DEFAULT 'MEDIUM'::text NOT NULL,
    tags text[] DEFAULT ARRAY[]::text[],
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: memberships; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.memberships (
    id text NOT NULL,
    organization_id text NOT NULL,
    user_id text NOT NULL,
    role text NOT NULL,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: organizations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organizations (
    id text NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    logo_url text,
    timezone text DEFAULT 'UTC'::text NOT NULL,
    currency text DEFAULT 'USD'::text NOT NULL,
    settings jsonb DEFAULT '{}'::jsonb NOT NULL,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: outreach_prospects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.outreach_prospects (
    id text NOT NULL,
    website_id text NOT NULL,
    domain text NOT NULL,
    contact_name text,
    contact_email text,
    stage text DEFAULT 'IDENTIFIED'::text NOT NULL,
    owner_id text,
    next_action_date date,
    notes text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: recommendations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recommendations (
    id text NOT NULL,
    organization_id text NOT NULL,
    website_id text,
    type text NOT NULL,
    impact_hypothesis text NOT NULL,
    effort text NOT NULL,
    confidence numeric(3,2) NOT NULL,
    evidence jsonb DEFAULT '{}'::jsonb NOT NULL,
    suggested_action text NOT NULL,
    status text DEFAULT 'PENDING'::text NOT NULL,
    owner_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    title text DEFAULT ''::text NOT NULL,
    category text DEFAULT 'SEO'::text NOT NULL,
    dismissed_reason text,
    decision_date timestamp(3) without time zone,
    accepted_task_id text,
    deduplication_key text,
    updated_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: refresh_tokens; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.refresh_tokens (
    id text NOT NULL,
    user_id text NOT NULL,
    token_hash text NOT NULL,
    family text NOT NULL,
    is_revoked boolean DEFAULT false NOT NULL,
    expires_at timestamp(3) without time zone NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: report_runs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.report_runs (
    id text NOT NULL,
    report_id text NOT NULL,
    status text DEFAULT 'GENERATING'::text NOT NULL,
    file_path text,
    file_format text NOT NULL,
    generated_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reports (
    id text NOT NULL,
    organization_id text NOT NULL,
    title text NOT NULL,
    template_type text NOT NULL,
    filters jsonb DEFAULT '{}'::jsonb NOT NULL,
    schedule text,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: seo_issues; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.seo_issues (
    id text NOT NULL,
    website_id text NOT NULL,
    rule_key text NOT NULL,
    url text NOT NULL,
    severity text NOT NULL,
    evidence jsonb DEFAULT '{}'::jsonb NOT NULL,
    recommendation text NOT NULL,
    status text DEFAULT 'OPEN'::text NOT NULL,
    first_seen_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    last_seen_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    owner_id text,
    due_date timestamp(3) without time zone,
    task_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: social_accounts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.social_accounts (
    id text NOT NULL,
    integration_id text,
    platform text NOT NULL,
    external_account_id text NOT NULL,
    display_name text NOT NULL,
    capabilities jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    organization_id text NOT NULL,
    brand_id text,
    account_handle text,
    profile_image_url text,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    connected_by_id text,
    token_expires_at timestamp(3) without time zone,
    updated_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: social_credentials; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.social_credentials (
    id text NOT NULL,
    social_account_id text NOT NULL,
    encrypted_access_token text NOT NULL,
    encrypted_refresh_token text,
    iv text NOT NULL,
    tag text NOT NULL,
    token_expires_at timestamp(3) without time zone,
    scopes text[] DEFAULT ARRAY[]::text[],
    key_version integer DEFAULT 1 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: social_media_assets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.social_media_assets (
    id text NOT NULL,
    organization_id text NOT NULL,
    brand_id text,
    filename text NOT NULL,
    original_name text NOT NULL,
    mime_type text NOT NULL,
    size_bytes integer NOT NULL,
    storage_url text NOT NULL,
    width integer,
    height integer,
    duration_seconds double precision,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: social_post_metrics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.social_post_metrics (
    id text NOT NULL,
    post_id text NOT NULL,
    target_id text,
    platform text DEFAULT 'TWITTER'::text NOT NULL,
    impressions integer DEFAULT 0 NOT NULL,
    reach integer DEFAULT 0 NOT NULL,
    likes integer DEFAULT 0 NOT NULL,
    comments integer DEFAULT 0 NOT NULL,
    shares integer DEFAULT 0 NOT NULL,
    clicks integer DEFAULT 0 NOT NULL,
    engagement_rate double precision DEFAULT 0.0 NOT NULL,
    synced_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: social_post_targets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.social_post_targets (
    id text NOT NULL,
    post_id text NOT NULL,
    social_account_id text NOT NULL,
    provider_post_id text,
    status text DEFAULT 'SCHEDULED'::text NOT NULL,
    error_message text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    platform text DEFAULT 'TWITTER'::text NOT NULL,
    custom_content text,
    published_url text,
    idempotency_key text NOT NULL,
    published_at timestamp(3) without time zone
);


--
-- Name: social_posts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.social_posts (
    id text NOT NULL,
    organization_id text NOT NULL,
    campaign_id text,
    content text NOT NULL,
    media_urls text[] DEFAULT ARRAY[]::text[],
    status text DEFAULT 'DRAFT'::text NOT NULL,
    scheduled_at timestamp(3) without time zone,
    published_at timestamp(3) without time zone,
    owner_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    brand_id text,
    author_id text,
    version integer DEFAULT 1 NOT NULL
);


--
-- Name: sync_runs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sync_runs (
    id text NOT NULL,
    integration_id text NOT NULL,
    resource text NOT NULL,
    status text DEFAULT 'RUNNING'::text NOT NULL,
    records_synced integer DEFAULT 0 NOT NULL,
    error_code text,
    error_details jsonb,
    started_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    completed_at timestamp(3) without time zone
);


--
-- Name: tasks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.tasks (
    id text NOT NULL,
    organization_id text NOT NULL,
    title text NOT NULL,
    description text,
    status text DEFAULT 'TODO'::text NOT NULL,
    priority text DEFAULT 'MEDIUM'::text NOT NULL,
    owner_id text,
    assignee_id text,
    due_at timestamp(3) without time zone,
    labels text[] DEFAULT ARRAY[]::text[],
    linked_entity_type text,
    linked_entity_id text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id text NOT NULL,
    email text NOT NULL,
    password_hash text NOT NULL,
    name text NOT NULL,
    avatar_url text,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    preferences jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Name: websites; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.websites (
    id text NOT NULL,
    organization_id text NOT NULL,
    brand_id text,
    url text NOT NULL,
    domain text NOT NULL,
    timezone text DEFAULT 'UTC'::text NOT NULL,
    owner_id text,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    verification_token text,
    is_verified boolean DEFAULT false NOT NULL,
    settings jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);


--
-- Data for Name: _prisma_migrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public._prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count) FROM stdin;
85119010-e915-4acf-ae89-99b6e8b0a5a1	b1e510bc0ced4ae9901349f1bbf55d5252e0795219d2b6794781faf3aaa48d57	2026-11-12 19:09:56.518537+05:30	20261112000000_init		\N	2026-11-12 19:09:56.518537+05:30	0
cda7f6c1-4bb7-4d54-99d6-62880e6d37cd	a62caf3cc37c9ca01bb2ec1b68a3e7d464c45148d76d239c87977dd4e46ff782	2026-11-12 19:10:03.760527+05:30	20261112100000_phase4_content_studio	\N	\N	2026-11-12 19:10:03.748971+05:30	1
6d60c6c0-0c45-48be-a663-339e1c1c9fb0	c250bf9ce53f16e97ba77daea7f711c36ad21f96891f979bb22e783aafbf0e60	2026-11-13 12:43:13.646374+05:30	20261113000000_phase5_social_suite	\N	\N	2026-11-13 12:43:13.605125+05:30	1
a4b09c62-7459-4810-8318-015c536c1657	542d88a5ff201fead3fe1a02cdbe461eeb2157b29f92fd0dedc3aef00dc5d380	2026-11-13 14:46:59.780277+05:30	20261113140000_phase6_1_backlink_intelligence	\N	\N	2026-11-13 14:46:59.743495+05:30	1
e820c175-74f6-43ad-a073-ffb0e707a7f2	110c17eb3941fbf89c8363075a8f97dab2cb6fab545eb67dd4e74363f5851671	2026-11-13 15:17:54.669582+05:30	20261113160000_phase6_2_evidence_recommendations	\N	\N	2026-11-13 15:17:54.651893+05:30	1
2b9f7530-83bc-404a-807b-b936b5a7c4f6	c627733f0222373d210fe1d182761624ecbdc393312b537b29e0d7b607b6a12f	2026-11-13 16:10:25.299351+05:30	20261113170000_phase6_3_competitor_intelligence	\N	\N	2026-11-13 16:10:25.248655+05:30	1
1f73f9e0-880d-4bd8-b26f-a328e69ce8e0	eb3b47e9cfd1c73ef4b80a4e192d125ce614b1897d044e302dc7246e456e09c0	2026-11-13 19:21:15.662518+05:30	20261113190000_phase7_2_2_gsc_analytics	\N	\N	2026-11-13 19:21:15.653802+05:30	1
\.


--
-- Data for Name: ad_accounts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.ad_accounts (id, integration_id, external_customer_id, name, currency, timezone, status, created_at) FROM stdin;
a4bbfa09-55a8-47eb-a484-1b95d992fb47	49da156a-05af-42e9-8edf-3d2741be794b	582-910-4821	MyWPlan Search Campaigns	USD	UTC	ACTIVE	2026-11-14 11:59:08.488
\.


--
-- Data for Name: ad_daily_metrics; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.ad_daily_metrics (id, ad_account_id, campaign_id, campaign_name, date, impressions, clicks, cost_micros, conversions, conversion_value_micros, created_at) FROM stdin;
23e45b70-905d-4c10-a56e-8cefb0535791	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-10-31	756	42	32000000	5.0000	132800000	2026-11-14 11:59:33.527
6e79b76e-770a-4d24-9c0a-b235bde73e87	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-01	828	46	35000000	5.0000	145250000	2026-11-14 11:59:33.527
06a32a8d-65d8-4043-b9cd-e943701e9a75	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-02	918	51	38000000	6.0000	157700000	2026-11-14 11:59:33.527
526bc069-b3f1-4e70-b562-d6fc84a04281	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-03	1008	56	42000000	6.0000	174300000	2026-11-14 11:59:33.527
dcaa650f-dd76-44c9-a94b-07986dee964f	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-04	954	53	40000000	6.0000	166000000	2026-11-14 11:59:33.527
27be51c7-3ba3-4b53-86d2-945567b42060	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-05	1080	60	45000000	7.0000	186750000	2026-11-14 11:59:33.527
3d906c50-1383-4f94-bf93-657a9626b229	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-06	1170	65	48000000	7.0000	199200000	2026-11-14 11:59:33.527
8f0459a2-b946-4ff7-9497-2a9ca0c63c80	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-07	972	54	41000000	6.0000	170150000	2026-11-14 11:59:33.527
28f00587-b14f-4c33-82ad-3e5a64e42063	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-08	1044	58	44000000	6.0000	182600000	2026-11-14 11:59:33.527
433ad7c7-f20b-407c-b0dd-b30094f439af	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-09	1116	62	46000000	7.0000	190900000	2026-11-14 11:59:33.527
aa03ba5f-9de8-46d4-a804-d031f69427f1	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-10	1224	68	50000000	8.0000	207500000	2026-11-14 11:59:33.527
1e9af648-f1a8-45c2-8bec-2425ad6a502a	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-11	1134	63	47000000	7.0000	195050000	2026-11-14 11:59:33.527
d7db86e1-fbe2-4660-a8c9-fcdc1e183965	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-12	1026	57	43000000	6.0000	178450000	2026-11-14 11:59:33.527
757b6aad-fa2d-44a7-b591-d74fbc50fc51	a4bbfa09-55a8-47eb-a484-1b95d992fb47	f61f1107-2168-4508-883c-17586638b606	MyWPlan - DIY Wealth Search	2026-11-13	1188	66	49000000	7.0000	203350000	2026-11-14 11:59:33.527
\.


--
-- Data for Name: analytics_daily; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.analytics_daily (id, website_id, source, date, dimensions, metrics, source_metadata, created_at, dimensions_hash) FROM stdin;
6941468c-eda2-4c5f-81f4-fe8882340e66	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-10-31	{}	{"ctr": 0.0393, "clicks": 88, "position": 6.8, "impressions": 2240}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.501Z"}	2026-11-14 11:59:33.504	summary
3a0aa50f-7354-4783-97d6-9d9fc0f0f621	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-01	{}	{"ctr": 0.0394, "clicks": 95, "position": 7.8, "impressions": 2410}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
1cf64ba8-9b10-491d-a52b-41f81ea28585	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-02	{}	{"ctr": 0.0392, "clicks": 104, "position": 7.9, "impressions": 2650}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
e435e33e-c479-4b72-bb8a-a027fd5e75bc	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-03	{}	{"ctr": 0.0388, "clicks": 112, "position": 7, "impressions": 2890}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
226a13cd-841a-4c84-90d6-a9bdc242c6d0	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-04	{}	{"ctr": 0.0393, "clicks": 108, "position": 5.9, "impressions": 2750}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
e48a0bf4-0592-48b0-8ee4-8576873e5067	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-05	{}	{"ctr": 0.0401, "clicks": 125, "position": 5.6, "impressions": 3120}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
e026a23f-edee-4b9d-b357-b43e3ba1e449	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-06	{}	{"ctr": 0.04, "clicks": 138, "position": 6.5, "impressions": 3450}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
91d1d903-b0a2-475a-acf0-88ac60edf538	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-07	{}	{"ctr": 0.0386, "clicks": 115, "position": 7.6, "impressions": 2980}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
99f455f9-2e8f-421c-b073-98a27eaae8d1	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-08	{}	{"ctr": 0.0394, "clicks": 122, "position": 8, "impressions": 3100}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
c07503a3-e869-426b-890b-2e8c94306cb0	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-09	{}	{"ctr": 0.0396, "clicks": 130, "position": 7.3, "impressions": 3280}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
306d4c6b-200e-4456-b526-14bbb8e7cf8c	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-10	{}	{"ctr": 0.0399, "clicks": 142, "position": 6.1, "impressions": 3560}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
cc9c84e4-576c-465a-8451-2ec8bd3e0c5d	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-11	{}	{"ctr": 0.0398, "clicks": 135, "position": 5.6, "impressions": 3390}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
05e07b61-16e4-4dfe-8efb-dabc4032681f	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-12	{}	{"ctr": 0.0399, "clicks": 128, "position": 6.2, "impressions": 3210}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
31b53c0a-69c8-4a72-9800-d9ddbaf25a6d	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-13	{}	{"ctr": 0.0402, "clicks": 140, "position": 7.3, "impressions": 3480}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.502Z"}	2026-11-14 11:59:33.504	summary
be19e8d4-7172-44af-81a6-3394d40f0cc5	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-12	{"query": "smart personal finance platform"}	{"ctr": 0.06, "clicks": 248, "position": 2.8, "impressions": 4120}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.506Z"}	2026-11-14 11:59:33.508	0d9472d6bbbc55528d7b1aaf3e0c9b63
6cbde011-986f-4d04-9b09-bce368544249	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-12	{"query": "diy wealth planning india"}	{"ctr": 0.055, "clicks": 215, "position": 3.4, "impressions": 3890}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.508Z"}	2026-11-14 11:59:33.509	dcce44d5dc8426f3891dd5283a29cae9
7ebe62b8-0e64-4b27-be56-0c3ce2c8e713	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-12	{"query": "mywplan financial roadmap"}	{"ctr": 0.079, "clicks": 194, "position": 1.6, "impressions": 2450}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.509Z"}	2026-11-14 11:59:33.511	2c2a751a9eba03d79035edca984db006
297e1cdf-0ae8-45dc-87d0-4f6985049d01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-12	{"query": "retirement planning platform india"}	{"ctr": 0.052, "clicks": 168, "position": 4.1, "impressions": 3210}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.511Z"}	2026-11-14 11:59:33.513	fda592a4e21c9c2ead2cb3387b25fdd9
29b10a3c-e0fc-4dc5-95e5-ac9e3dffce39	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-12	{"query": "net worth tracking app"}	{"ctr": 0.039, "clicks": 142, "position": 5.2, "impressions": 3650}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.513Z"}	2026-11-14 11:59:33.514	9e69858349fcd4a0c3d41dec1f3cf4ec
4c432ece-ce47-43b7-961c-9f04a3fc919a	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-12	{"query": "mutual fund portfolio evaluation"}	{"ctr": 0.042, "clicks": 125, "position": 4.8, "impressions": 2980}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.514Z"}	2026-11-14 11:59:33.516	9cb6b44268c11a321d22df8c9110c5c1
25179002-48f3-4fc7-8a6d-3954122c5cfe	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-12	{"query": "goal based investing calculator"}	{"ctr": 0.04, "clicks": 110, "position": 6.1, "impressions": 2740}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.515Z"}	2026-11-14 11:59:33.517	554b4a0da81e1f44b922de844a23a95e
12c21ee9-b38c-4a26-af16-53f82f71a201	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-12	{"query": "tax saving wealth strategy"}	{"ctr": 0.043, "clicks": 98, "position": 5.7, "impressions": 2300}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.516Z"}	2026-11-14 11:59:33.518	5fe37ef1d8b3eb4236fc3ebafcc79dbd
93b6147c-47f6-4c6f-b668-3fae746bd2b3	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-12	{"query": "financial wellness score calculator"}	{"ctr": 0.043, "clicks": 86, "position": 6.9, "impressions": 1980}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.517Z"}	2026-11-14 11:59:33.518	bf1fed1d9b6460ac5b0ab82eef5b625a
64b28869-011b-4d3e-9c81-1f4e2292e4fa	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GSC	2026-11-12	{"query": "mywplan reviews"}	{"ctr": 0.067, "clicks": 75, "position": 1.8, "impressions": 1120}	{"property": "sc-domain:mywplan.com", "importedAt": "2026-11-14T11:59:33.518Z"}	2026-11-14 11:59:33.519	168f7581f80c548efab12d2d7502226a
dd7cce8c-b126-42c8-8c91-864faf54a46f	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-10-31	{}	{"users": 110, "sessions": 135, "conversions": 14}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.518Z"}	2026-11-14 11:59:33.52	summary
28764c8d-dca1-45c1-9bcf-f1abb51aee3e	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-01	{}	{"users": 121, "sessions": 148, "conversions": 16}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.518Z"}	2026-11-14 11:59:33.52	summary
e3689b28-53d1-42dc-b6b1-c4489e2a7360	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-02	{}	{"users": 132, "sessions": 162, "conversions": 18}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.518Z"}	2026-11-14 11:59:33.52	summary
672c0193-e689-45c5-a051-933ae4982cfc	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-03	{}	{"users": 143, "sessions": 175, "conversions": 20}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.518Z"}	2026-11-14 11:59:33.52	summary
9b60f02c-6746-446c-9345-7f0b7e1fd38d	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-04	{}	{"users": 138, "sessions": 169, "conversions": 19}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.518Z"}	2026-11-14 11:59:33.52	summary
77d22b41-5134-4f23-b238-d8c64412177f	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-05	{}	{"users": 155, "sessions": 190, "conversions": 23}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.518Z"}	2026-11-14 11:59:33.52	summary
da328a6c-bcd0-4c69-b4d0-a814e1bfc1e4	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-06	{}	{"users": 172, "sessions": 210, "conversions": 27}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.518Z"}	2026-11-14 11:59:33.52	summary
e78a1dcf-2889-4f5f-b990-d70816a20428	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-07	{}	{"users": 149, "sessions": 182, "conversions": 21}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.518Z"}	2026-11-14 11:59:33.52	summary
fc6a23b4-d380-458b-8428-b990b7f1b9f4	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-08	{}	{"users": 159, "sessions": 195, "conversions": 24}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.519Z"}	2026-11-14 11:59:33.52	summary
c7c43e71-d7b1-4eba-a329-29af5357c165	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-09	{}	{"users": 167, "sessions": 204, "conversions": 25}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.519Z"}	2026-11-14 11:59:33.52	summary
34180b76-2b60-454f-ad0f-80c5346d3381	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-10	{}	{"users": 178, "sessions": 218, "conversions": 29}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.519Z"}	2026-11-14 11:59:33.52	summary
f94b096d-87df-4fb7-82a8-37aa8f3a5993	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-11	{}	{"users": 171, "sessions": 209, "conversions": 26}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.519Z"}	2026-11-14 11:59:33.52	summary
0fd71525-de0d-461e-adca-d197f213f89d	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-12	{}	{"users": 162, "sessions": 198, "conversions": 24}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.519Z"}	2026-11-14 11:59:33.52	summary
fd196635-2b3f-4dd2-9af3-d1874b3e5a0d	0849b9db-d0a3-48c9-8ff2-f6c98523981e	GA4	2026-11-13	{}	{"users": 176, "sessions": 215, "conversions": 28}	{"property": "ga4-prop-mywplan-live", "importedAt": "2026-11-14T11:59:33.519Z"}	2026-11-14 11:59:33.52	summary
\.


--
-- Data for Name: approvals; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.approvals (id, entity_type, entity_id, reviewer_id, status, decision_at, comment, version, created_at) FROM stdin;
a283c1ca-fe1c-4c9c-8ec7-41bc71453409	SOCIAL_POST	29f8dc65-2ef2-4998-a942-5dace9c6926a	\N	PENDING	\N	\N	1	2026-11-12 10:27:58.086
2d00df3d-de60-4dca-addb-eff1dfb549f2	SOCIAL_POST	17541470-e0b0-40dc-bf9e-4cef00d202fa	\N	PENDING	\N	\N	1	2026-11-12 10:29:04.916
05bc3905-7ef9-4623-b1f3-ee5079ea1032	SOCIAL_POST	57178862-4415-49bf-a993-5d3f3f90ec4c	\N	PENDING	\N	\N	1	2026-11-13 07:25:35.005
96985776-443b-42cd-9c8e-b6f660b097ad	SOCIAL_POST	28d8d97e-947c-4076-8278-abf305ce65ab	\N	PENDING	\N	\N	1	2026-11-13 07:26:15.786
461a694c-eb92-47c7-9c4e-8031a6bcf6dc	SOCIAL_POST	325527ad-7e4f-45d7-8cc2-e70df647cc55	\N	PENDING	\N	\N	1	2026-11-13 07:26:47.684
410489f3-36ea-4305-859c-2c983b286d55	SOCIAL_POST	ace70109-baf1-454f-8eb2-ae50d6fe37b2	\N	PENDING	\N	\N	1	2026-11-13 07:27:31.352
c42e61b4-4afa-4001-890a-34d2820b3968	SOCIAL_POST	b4d34b2f-567d-4c43-ad0d-0387248f664e	\N	PENDING	\N	\N	1	2026-11-13 07:33:40.402
ad57248c-390f-403f-9c76-d4540e68ca7d	SOCIAL_POST	b90f520c-a87f-4131-b050-9c507f1339c3	\N	PENDING	\N	\N	1	2026-11-13 07:54:59.9
801dcd09-2a6f-44f8-b2ee-ee00d0752b58	SOCIAL_POST	5132e4f7-f664-44ea-bef4-f50082311b63	\N	PENDING	\N	\N	1	2026-11-13 09:23:26.952
b0a09028-be5a-4c62-9aae-49338654f982	SOCIAL_POST	6d4bda2d-855d-46f4-bfc4-64b421f9f0b1	\N	PENDING	\N	\N	1	2026-11-13 09:26:04.299
4ab3cf18-c373-4c6e-9916-44587aefc46c	SOCIAL_POST	474f9f14-5f25-4a9d-9984-83a82b599e2c	\N	PENDING	\N	\N	1	2026-11-13 09:35:12.261
0665df38-6d40-4cfe-84cf-d9fc24717d6e	SOCIAL_POST	03554fcf-f0b8-4ad0-bc82-aa0d8b3f3a18	\N	PENDING	\N	\N	1	2026-11-13 10:01:05.812
5e6170fb-eb82-497f-bb46-c27d5f48e59f	SOCIAL_POST	da33cf34-40b1-4108-8ec8-c7174cab32f5	\N	PENDING	\N	\N	1	2026-11-13 10:08:04.476
e119d3c9-677a-4925-922f-e2450f317377	SOCIAL_POST	89e87f57-870f-4719-a2db-821bdc840d61	\N	PENDING	\N	\N	1	2026-11-13 10:19:05.336
4d25b534-c4ee-4ee6-865f-3b6df1443008	SOCIAL_POST	fd2a3d4b-c0ed-4884-b8c9-593c922f1550	\N	PENDING	\N	\N	1	2026-11-13 11:18:01.593
5b128407-b39b-4d36-9330-8b1e77584d5a	SOCIAL_POST	058fc977-dbb6-466c-acad-a169866d1d3b	\N	PENDING	\N	\N	1	2026-11-13 12:05:52.401
036ef442-6afc-40ea-bf27-fb2c2ee1e951	SOCIAL_POST	07695cdc-c1b8-431e-9454-44728504cbec	\N	PENDING	\N	\N	1	2026-11-13 12:57:07.977
f2891a32-3e7a-4044-9761-1829cb5a4de7	SOCIAL_POST	44ba130c-aa97-4089-97e4-7734ed4e5496	\N	PENDING	\N	\N	1	2026-11-13 13:38:23.125
e2e8d80f-ab4a-4018-b15b-0f917c2a70ab	SOCIAL_POST	7761d706-a672-4107-9dd2-3598e0f9b8b4	\N	PENDING	\N	\N	1	2026-11-13 13:39:06.209
de6bd3c7-fd96-484e-b4b8-723ed1a52cd3	SOCIAL_POST	1574d435-1da6-4ae9-96cb-2621a8826ded	\N	PENDING	\N	\N	1	2026-11-16 06:51:30.514
5b421b72-e606-45f9-aa4e-4c1a31ff4ab0	SOCIAL_POST	50dacf1d-d8bb-4af3-978a-d37be5622c06	\N	PENDING	\N	\N	1	2026-11-16 06:59:33.051
603d670b-de4c-4287-9bf7-c1cc1e70a572	SOCIAL_POST	fb1d0973-f287-48e6-b676-119de6d1c35e	\N	PENDING	\N	\N	1	2026-11-16 07:09:59.194
988e5f42-a495-46b3-bb10-b0ab1149197d	SOCIAL_POST	7d4f998b-9298-440a-a0c0-542b35c861c1	\N	PENDING	\N	\N	1	2026-11-16 07:11:08.177
ef15e06a-ddfe-4faf-b7c7-974bf24137b6	SOCIAL_POST	8a6b6426-3729-4ae3-80ef-03aa996f743d	\N	PENDING	\N	\N	1	2026-11-16 07:34:37.171
\.


--
-- Data for Name: audit_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.audit_logs (id, organization_id, actor_id, action, entity_type, entity_id, outcome, ip_address, user_agent, metadata, occurred_at) FROM stdin;
67b4148b-222c-42c4-8986-ec4c39b0cc34	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	node	{"email": "demo@growth.com"}	2026-11-18 09:09:07.57
1988383a-3cdd-4869-ac7f-9e65cfd4e941	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	78197567-a47a-43a3-8046-f9c761a43f14	SUCCESS	\N	\N	{"jobId": "crawl:site-acme-cloud:78197567-a47a-43a3-8046-f9c761a43f14", "healthScore": 84, "pagesCrawled": 25}	2026-11-12 10:26:07.008
4fd342bd-734a-4f08-8737-db5088c66033	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	acdcfe00-4ce9-419f-8980-62b876a41294	SUCCESS	\N	\N	{"jobId": "crawl:site-acme-cloud:acdcfe00-4ce9-419f-8980-62b876a41294", "healthScore": 88, "pagesCrawled": 10}	2026-11-12 10:29:01.612
2fddd440-76b5-4e92-b06b-48d12d58213e	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-18 09:15:11.96
25117107-e751-4812-8bfd-c8b067afcb66	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_OUT	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{}	2026-11-18 09:17:05.567
2dcd3eca-9986-4498-be83-f3ebfdba570d	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	node	{"email": "demo@growth.com"}	2026-11-18 09:18:04.221
9d166d7f-5920-40d2-9f50-87a08c6e08ce	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	c4f5a0cc-1b82-484c-91ea-be2d2690f222	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_c4f5a0cc-1b82-484c-91ea-be2d2690f222", "healthScore": 84, "pagesCrawled": 25}	2026-11-12 10:30:39.413
650ea57a-b309-49e3-8a4f-1400e40ab6d1	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	cd1035e4-c4ef-4cc9-8755-3cf3a28e3e14	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_cd1035e4-c4ef-4cc9-8755-3cf3a28e3e14", "healthScore": 88, "pagesCrawled": 32}	2026-11-12 10:30:39.42
0c1f6c1d-57bf-4ded-b4da-03d78712ed81	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	4e9166de-b41b-4d21-97d7-587ad155d3b6	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_4e9166de-b41b-4d21-97d7-587ad155d3b6", "healthScore": 80, "pagesCrawled": 50}	2026-11-12 10:31:16.443
6aa37554-1362-47ae-8fa1-76aa517d98c0	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	f018299e-a530-4e6a-ae78-4c83b27d1fbc	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_f018299e-a530-4e6a-ae78-4c83b27d1fbc", "healthScore": 88, "pagesCrawled": 25}	2026-11-12 10:31:16.485
9f85a31c-a8ea-46be-b165-2e092f619f0e	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	bb031cbb-5dc6-4ee4-a2c9-91d58dc1de72	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_bb031cbb-5dc6-4ee4-a2c9-91d58dc1de72", "healthScore": 88, "pagesCrawled": 45}	2026-11-12 10:31:28.613
0c149b8b-871f-4cc5-aeae-ebb3be52eac6	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	452b7ab0-a33d-426d-8409-43dd30917be9	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_452b7ab0-a33d-426d-8409-43dd30917be9", "healthScore": 88, "pagesCrawled": 25}	2026-11-12 10:31:28.653
43f7270b-26d0-40df-9535-ca227e47fbcb	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-18 09:26:29.997
9c228466-0463-44a5-8d60-1aa8f7309752	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	722aeff9-62b4-4373-8a16-82c6ff6712a8	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_722aeff9-62b4-4373-8a16-82c6ff6712a8", "healthScore": 84, "pagesCrawled": 41}	2026-11-12 10:33:05.17
0a727db2-c521-4ac7-9bea-2c2b0bfc03cc	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	a8ad4327-83d2-4d6a-a934-e3313c757b61	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_a8ad4327-83d2-4d6a-a934-e3313c757b61", "healthScore": 92, "pagesCrawled": 25}	2026-11-12 10:33:05.214
1412961d-c648-44fd-966a-e52c40ccab77	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	35522b3f-9ad0-420a-a02b-9c7c9f7235a0	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_35522b3f-9ad0-420a-a02b-9c7c9f7235a0", "healthScore": 92, "pagesCrawled": 10}	2026-11-12 11:00:57.33
0ccbe4ac-eb70-4ba7-9f1e-3ea95f9487b9	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	cbe2e76e-a3be-408e-95a2-e86f7def52c7	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_cbe2e76e-a3be-408e-95a2-e86f7def52c7", "healthScore": 84, "pagesCrawled": 10}	2026-11-12 11:03:52.206
a5aca072-ea7c-497c-a2da-17a2533ec500	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	ed1d28b8-8e00-471f-abb1-1f9085e25ae7	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_ed1d28b8-8e00-471f-abb1-1f9085e25ae7", "healthScore": 88, "pagesCrawled": 10}	2026-11-12 11:05:53.182
1b47d345-d763-4737-ac88-a5d115da556a	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	7ab2d318-8abd-481d-8350-1673116b7f43	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_7ab2d318-8abd-481d-8350-1673116b7f43", "healthScore": 80, "pagesCrawled": 10}	2026-11-12 11:08:04.914
590de20f-1af1-4f6d-a017-67f837d560a0	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	e5f2f20c-0700-47b9-9f83-6176bdbfbfc6	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_e5f2f20c-0700-47b9-9f83-6176bdbfbfc6", "healthScore": 88, "pagesCrawled": 10}	2026-11-12 11:08:46.779
84bab347-23f5-45f7-ad98-c5ba9c808383	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	ed8ab356-afe6-4a77-8f7b-2aebba3991de	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_ed8ab356-afe6-4a77-8f7b-2aebba3991de", "healthScore": 90, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-12 11:08:57.734
0149059d-19a3-41fe-b775-b4102174313b	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	87dc4729-0103-42b8-b34a-6568c36da787	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_87dc4729-0103-42b8-b34a-6568c36da787", "healthScore": 92, "pagesCrawled": 10}	2026-11-12 11:08:58.405
b2a634d6-2d2c-4452-b991-70e186f31c20	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	e186f974-671b-4de8-ae41-0cfd360c6685	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_e186f974-671b-4de8-ae41-0cfd360c6685", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-12 11:08:58.867
ecc07e6a-7a81-4a1a-81fa-0cb690a95bf2	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	fd330554-771f-4029-8543-376870cf99f7	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_fd330554-771f-4029-8543-376870cf99f7", "healthScore": 90, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-12 11:10:16.484
40e72c25-9f31-4142-ab1f-2f4f7bdca21f	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_OUT	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{}	2026-11-18 09:26:36.971
8c5da69a-34f0-4cc4-999e-d9ca288606d3	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	04e8b665-6c56-48dc-a882-a3a1a7863799	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_04e8b665-6c56-48dc-a882-a3a1a7863799", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-12 11:10:17.414
62fb9aa8-4841-431c-8901-b9e2c2751be4	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	0c7afd28-cfce-4023-aa8a-c8cdf44071f5	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_0c7afd28-cfce-4023-aa8a-c8cdf44071f5", "healthScore": 84, "pagesCrawled": 10}	2026-11-12 11:10:31.184
70400fcc-e39a-4be3-87f1-78e297363a20	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-18 09:33:45.821
19781fb2-0503-4117-a93f-3998654aab9c	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	47659f26-ba89-4da4-9b4f-482e3d8fbdfe	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_47659f26-ba89-4da4-9b4f-482e3d8fbdfe", "healthScore": 88, "pagesCrawled": 10}	2026-11-12 11:25:50.289
055262ea-090e-4b9b-8e7d-cc4309758a8c	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	2c3d02cc-b034-4880-958f-d3a57a93bb48	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_2c3d02cc-b034-4880-958f-d3a57a93bb48", "healthScore": 72, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 13, "pagesWithIssues": 5}	2026-11-12 11:34:23.172
61e1f2aa-138e-4765-ae46-b9af74ae8224	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	8a5f392e-8d1e-43bf-a1fe-d225d218bf5a	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_8a5f392e-8d1e-43bf-a1fe-d225d218bf5a", "healthScore": 92, "pagesCrawled": 27}	2026-11-12 11:35:02.175
ef947015-36f2-4176-b128-bf4b8f132515	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	401cc41f-6da9-43bd-819e-7440b9a0f525	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_401cc41f-6da9-43bd-819e-7440b9a0f525", "healthScore": 90, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-12 11:35:02.511
caad84b0-4c3f-4f22-bffc-a36c4372c681	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	2a361ff0-ede4-4b7c-90fa-c5f2e496e0e5	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_2a361ff0-ede4-4b7c-90fa-c5f2e496e0e5", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-12 11:40:47.459
5330d054-a23a-41bf-8c55-1318a0450709	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:40:38.162
acd35593-6ef5-45c1-8d46-ecf848e23621	org-growthpilot-demo-01	\N	WEBSITE_CREATED	WEBSITE	0849b9db-d0a3-48c9-8ff2-f6c98523981e	SUCCESS	\N	\N	{"domain": "mywplan.com"}	2026-11-12 11:40:44.026
49f84c3e-a5b2-414c-873b-db0971c62d4a	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	2a361ff0-ede4-4b7c-90fa-c5f2e496e0e5	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_2a361ff0-ede4-4b7c-90fa-c5f2e496e0e5", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-12 11:40:46.862
8ed50eea-602e-4d09-bafc-646f6647fe53	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:42:08.456
7c5a935f-6fcd-4b14-aed2-ed76486547fd	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:45:07.929
31717065-1b40-47bf-a366-6f486ef4b981	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.7977.167 Safari/537.36 Antigravity/2.32.2	{"email": "demo@growth.com"}	2026-11-18 09:43:08.247
e031e40f-63b0-4649-a5ae-1765c8648e90	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:42:08.46
1fc8e31f-aa4e-4c5a-8227-c5552904bab4	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:45:07.929
cf16c480-d964-4c9b-a664-7e35cc7c0a7b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:45:07.934
5715dae4-d51b-414b-a01c-1882f007f4da	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-18 09:44:19.3
c1944d52-39c7-4f66-9e5a-343d58ddc2e3	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	node	{"email": "demo@growth.com"}	2026-11-18 09:50:22.621
695f9733-a93e-43cf-aee2-aea40893c86c	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	26f0b3c2-e633-4283-bd38-3a2ad5f4d881	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_26f0b3c2-e633-4283-bd38-3a2ad5f4d881", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-12 11:58:32.459
d6a3e79d-2b1c-4c21-9026-1842167a1eec	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	44d99f2b-436e-4910-a36b-04def6b81f82	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_44d99f2b-436e-4910-a36b-04def6b81f82", "healthScore": 72, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 13, "pagesWithIssues": 5}	2026-11-12 12:49:50.59
9733f51f-e1c3-424b-a5d3-145138a5a357	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	5ebfaa3f-3aaa-49e9-95b1-d33250e64578	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_5ebfaa3f-3aaa-49e9-95b1-d33250e64578", "healthScore": 80, "pagesCrawled": 10}	2026-11-12 12:51:01.948
a24124e0-1958-403a-a9fb-3cd846784630	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	81ab586c-e4f1-4f60-a007-77524b221a0d	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_81ab586c-e4f1-4f60-a007-77524b221a0d", "healthScore": 92, "pagesCrawled": 10}	2026-11-12 12:51:37.749
3eb3d34d-a473-4877-8036-b3d06c21e960	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	ff460700-8001-455e-8b81-7ae9dc055d39	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_ff460700-8001-455e-8b81-7ae9dc055d39", "healthScore": 90, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-12 12:53:31.052
0e3d3ba4-2ee1-40b6-a035-2173d5b36860	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	66f509be-dded-46a4-bad9-e84d9d8cfd78	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_66f509be-dded-46a4-bad9-e84d9d8cfd78", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-12 12:53:31.902
477d6cfe-93bf-4a5f-9910-93d17c399c33	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	51366f49-b44a-4edd-b33f-001ba3ebf5b3	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_51366f49-b44a-4edd-b33f-001ba3ebf5b3", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-12 12:54:30.845
ae581f25-15f1-4d6a-936c-fae8c6da3b49	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	ff460700-8001-455e-8b81-7ae9dc055d39	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_ff460700-8001-455e-8b81-7ae9dc055d39", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 12:53:30.671
09d2b031-0cbb-43fc-b650-42e809d74417	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 12:54:29.584
55a57e18-1940-4c11-a285-ee63d559657c	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	e7aa093c-fe71-4a63-87a6-92e78db6e44b	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_e7aa093c-fe71-4a63-87a6-92e78db6e44b", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 12:54:29.762
3046adfa-3e13-4e30-b19e-12694c0204e1	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 12:54:29.693
8d00c89c-5cdb-4c0f-a09f-1e9c13cc1260	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	e7aa093c-fe71-4a63-87a6-92e78db6e44b	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_e7aa093c-fe71-4a63-87a6-92e78db6e44b", "healthScore": 80, "pagesCrawled": 25}	2026-11-12 12:54:29.774
c5bcebf1-9561-4f2d-aab6-59784c99ddd7	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	0ea543f2-2779-4f2a-9296-d1ea2c82a356	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_0ea543f2-2779-4f2a-9296-d1ea2c82a356", "healthScore": 88, "pagesCrawled": 10}	2026-11-12 12:54:37.999
ab77661d-4579-46ac-862b-5ccffe1d5d6b	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	65a3f0a6-4032-4849-ab3c-f76614a53239	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_65a3f0a6-4032-4849-ab3c-f76614a53239", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-12 12:55:24.394
5f0d5180-b5c2-48af-9ff5-6ce70376c4e4	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	5a2df8f9-7ab3-44f7-9674-0d7994c0cdc0	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_5a2df8f9-7ab3-44f7-9674-0d7994c0cdc0", "healthScore": 72, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 13, "pagesWithIssues": 5}	2026-11-12 12:59:36.685
39340a30-454d-40c1-9a46-20f8048518db	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	e36cc77d-562c-49eb-a925-1c8192839bb6	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_e36cc77d-562c-49eb-a925-1c8192839bb6", "healthScore": 90, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-12 13:15:05.509
39770105-39a9-4f29-855f-29ed09aa3ae2	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	a5abc368-c0cb-494c-9f83-c77b72784826	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_a5abc368-c0cb-494c-9f83-c77b72784826", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-12 13:15:07.262
9b019bf2-6852-436b-8c1c-2282420df5f2	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	e7e21efa-6606-4f00-bf2c-ac1a7f84fa40	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_e7e21efa-6606-4f00-bf2c-ac1a7f84fa40", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-12 13:50:10.599
a659c348-432d-489d-9166-fe2cc6467a17	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	2b4de490-088e-496e-ac3a-0c53943e8d45	SUCCESS	\N	\N	{"jobId": "crawl_d0a5a7b8-a8b8-45c5-8309-ed323b208702_2b4de490-088e-496e-ac3a-0c53943e8d45", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-12 13:50:24.81
d9ece3c9-4c9f-498d-bada-d4edd8dde685	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:10:07.405
9d9939ed-c4f2-4eb1-9a8b-aac3a9c6ec9c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:10:07.502
6b64a525-5f2e-4611-9779-9b6440412c1b	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	9a8ded6f-7019-40c3-a769-d21997f8582b	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 05:10:07.58
bffa4d68-0efc-4733-8707-7c5aa045e644	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	node	{"email": "demo@growth.com"}	2026-11-13 05:12:57.954
529be1f0-5899-4e19-b6c8-9852d918cacd	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	node	{"email": "demo@growth.com"}	2026-11-13 05:14:34.748
9a99adeb-de04-43d7-a653-baa3563e5bad	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-13 05:15:15.14
7cd2a1b2-f642-4846-9f9d-427df61f86bb	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	node	{"email": "demo@growth.com"}	2026-11-13 05:20:19.105
e753d5b5-1c68-40be-ba64-53231402cb30	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	node	{"email": "demo@growth.com"}	2026-11-13 05:21:53.426
762bff10-5175-4222-ac72-66f07e56bd18	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_OUT	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	node	{}	2026-11-13 05:21:53.462
a17a2968-15bc-49bf-91bb-4400e1309390	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CONTENT_APPROVED	CONTENT_ITEM	content-01	SUCCESS	\N	\N	{"version": 2}	2026-11-13 05:22:53.121
e7ab6752-86fb-4c02-abc7-e43d8f853e80	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CONTENT_PUBLISHED	CONTENT_ITEM	content-01	SUCCESS	\N	\N	{"publishedUrl": "https://acmecloud.io/blog/content-01"}	2026-11-13 05:22:59.567
1e64abec-6eec-4069-bff8-0d85b52a5719	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	node	{"email": "demo@growth.com"}	2026-11-13 05:27:59.085
cf13f719-e975-4983-9b79-df587146fcc1	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	fe8d10e1-e048-4b27-8a4a-86639be7d402	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_fe8d10e1-e048-4b27-8a4a-86639be7d402", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 05:57:46.561
61a1d755-4648-447b-9580-c02c30686590	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	ecc14572-3260-4a83-8d5c-df05a1097eef	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_ecc14572-3260-4a83-8d5c-df05a1097eef", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 05:57:58.608
f7e36be8-d2a6-4a61-a4ac-efd0cbfa7b17	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	bdb0544e-fe9e-4c40-9575-408cc70eefaa	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_bdb0544e-fe9e-4c40-9575-408cc70eefaa", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 05:57:58.683
776013b4-b7f1-4fbf-8ea3-7c4cbcbcde27	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	30ce1206-0895-48c7-b8c8-f7f959b9ee82	SUCCESS	\N	\N	{"isAutomated": true, "triggerType": "SYSTEM_SCHEDULED_WORKER", "publishedUrl": "https://example.com/blog/system-worker-1794550430669"}	2026-11-13 06:13:50.68
2e02b333-ae3e-4f0f-89af-1b47da0845e8	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	e86ac54b-d4e7-4870-bc22-08534290706e	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_e86ac54b-d4e7-4870-bc22-08534290706e", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 06:14:16.462
ffc76eb8-be3a-41c0-8cbb-59232a3dc1b1	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:13:13.256
5b890256-ed66-4414-b9cb-eda9951f0e2b	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	211dc085-7c11-4835-979d-7684c5a1a9c4	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 06:14:23.746
bf53faaa-d9f5-445b-bad3-8e11dd8c2b50	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	211dc085-7c11-4835-979d-7684c5a1a9c4	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T06:14:23.682Z"}	2026-11-13 06:14:23.766
305d4ec5-2a72-4421-bb05-1b7b6ef091a3	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	e264bc1e-d542-438d-bd23-6e3355e546d1	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 06:14:23.779
d53f39d3-1a5a-4125-9ab8-a2e48947fc80	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	211dc085-7c11-4835-979d-7684c5a1a9c4	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 06:14:23.787
5f03db7e-f3aa-4082-ae32-c9cfb061c24d	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	211dc085-7c11-4835-979d-7684c5a1a9c4	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 06:14:23.58
54bdc80e-0c9e-4e76-8f6a-25f39cda5faf	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	211dc085-7c11-4835-979d-7684c5a1a9c4	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 06:14:23.728
7ae5b7e0-8287-49cc-8311-9754424c57d4	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	211dc085-7c11-4835-979d-7684c5a1a9c4	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 06:14:23.753
450d6bac-f2ce-43de-b0dd-8b5da92e7858	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	bd33ca51-bc93-408f-8a32-871e13046d19	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_bd33ca51-bc93-408f-8a32-871e13046d19", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 06:14:26.971
a2c8a8b8-ce24-43a3-98ce-7a4dff6e4d8b	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	bf708cff-29bd-4d68-a231-45458c4604dc	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_bf708cff-29bd-4d68-a231-45458c4604dc", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 06:14:28.854
86b3710c-cac4-49aa-8032-fe67bb206be7	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	6e4776fb-22ab-4661-8442-829e4571e497	SUCCESS	\N	\N	{"isAutomated": true, "triggerType": "SYSTEM_SCHEDULED_WORKER", "publishedUrl": "https://example.com/blog/system-worker-1794550479485"}	2026-11-13 06:14:39.506
f0536051-c68b-4f84-b896-7dee4cc762ed	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:14:30.811
9c922478-8cbb-46cf-90d8-d8fa6d808458	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	87103be8-6b87-43f9-be97-189eeaf24a21	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794550471064"}	2026-11-13 06:14:31.082
3ad61e55-e8e9-4c61-813f-f9572b40fc18	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:14:37.421
d0116535-2634-472e-bab1-c6ff55c62e3f	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	b01f0059-0496-49e3-ae66-d0c3ed69069d	SUCCESS	\N	\N	{"title": "OCC Concurrency Target Article"}	2026-11-13 06:14:37.68
8882cabd-e1a4-4849-a3c7-a42fe358f5fd	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	93895812-ec8d-4d3e-9972-7c3b27276e1c	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://example.com/blog/immediate-worker"}	2026-11-13 06:14:38.998
4b9ffcaa-d48e-46f4-b97f-b5195aca0c30	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 06:14:31.011
c6d59e4e-b8a5-485d-9808-a5d6a6e75d56	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 06:14:37.625
2953ae72-0c51-448c-bdcf-e1fb997c3691	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	cdce0899-c5fe-40a6-919c-9df71b33ea2c	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_cdce0899-c5fe-40a6-919c-9df71b33ea2c", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 06:24:11.055
3e9fbe62-4b35-4635-90b9-b7ca3bb4dda6	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	a15afea8-6635-4e18-bf2b-02f1d294f172	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_a15afea8-6635-4e18-bf2b-02f1d294f172", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 06:24:11.703
4d3ac020-f30f-4534-b108-bd471e479646	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	1ad6a9da-bf44-4c19-be0a-c088d56e666c	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_1ad6a9da-bf44-4c19-be0a-c088d56e666c", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 06:24:22.495
689aeb10-c5e0-40dc-b349-dbe4ac35d089	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	14043377-ddbf-48bf-8d4f-bfefae477d02	SUCCESS	\N	\N	{"title": "OCC Concurrency Target Article"}	2026-11-13 06:24:29.392
f684c634-51e8-4826-adda-610f56f9db5f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 06:24:29.347
bb13a145-9c01-4cb0-8553-b7aea9fe580b	d555c4a7-1968-4bed-a2dc-93a1782e0bea	\N	USER_LOGGED_IN	USER	0f91a0b0-4a5f-4dc0-97f4-89cc53ff97b4	SUCCESS	::1	node	{"email": "competitor-1794551069734@other.com"}	2026-11-13 06:24:30.004
b3b4d331-38da-45ed-b7bf-48e83e452ded	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	477d9fc0-6ac2-40a8-af2b-d60866890648	SUCCESS	\N	\N	{"isAutomated": true, "triggerType": "SYSTEM_SCHEDULED_WORKER", "publishedUrl": "https://example.com/blog/system-worker-1794551070562"}	2026-11-13 06:24:30.576
0bcc5ba1-b895-4ff0-b225-6cd8d5b9e121	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CONTENT_ITEM_CREATED	CONTENT_ITEM	c8ebceb2-16cd-4ba0-968a-ca3aba9e880a	SUCCESS	\N	\N	{"title": "About the mywplan"}	2026-11-13 06:34:14.047
41947783-a0e2-4370-b976-8ae1f74884a6	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	c8ebceb2-16cd-4ba0-968a-ca3aba9e880a	SUCCESS	\N	\N	{"title": "About the mywplan", "version": 1}	2026-11-13 06:34:39.569
92443ccd-d7e0-4930-b1a0-79cd6d10a4b1	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CONTENT_APPROVED	CONTENT_ITEM	c8ebceb2-16cd-4ba0-968a-ca3aba9e880a	SUCCESS	\N	\N	{"version": 1, "scheduledFor": "2026-11-13T00:54:00.000Z"}	2026-11-13 06:34:44.474
da1869bf-699a-43a3-8f6e-fd73fcbcb344	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	4523f2af-e5b4-4cbf-8d38-df494919a96e	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_4523f2af-e5b4-4cbf-8d38-df494919a96e", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 07:09:07.386
5e6fd46c-516d-43bf-a701-a6750c36422e	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	5de03249-02a8-4971-a596-69e7c1b8c17f	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_5de03249-02a8-4971-a596-69e7c1b8c17f", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 07:09:26.094
c2795441-6cb0-4274-848d-f6d3cc05999f	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	ad4311f8-6c34-408c-bda9-4bcf4371dff9	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_ad4311f8-6c34-408c-bda9-4bcf4371dff9", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 07:09:59.546
ba2d5ff6-090a-4514-a9c8-e616de612ec8	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	e99b3ab3-bdf1-475f-85df-ec6e57913f21	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_e99b3ab3-bdf1-475f-85df-ec6e57913f21", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 07:10:13.113
0e042cfd-1162-40ac-8b38-44c72cc1c5d1	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	a8e49ac7-97ed-4ccb-8778-d80957e17d0b	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_a8e49ac7-97ed-4ccb-8778-d80957e17d0b", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 07:10:13.391
71962ed9-05db-407b-bb86-b8acb2afa1d6	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	87c1ba14-34dc-417f-bc87-bb21b26065dc	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_87c1ba14-34dc-417f-bc87-bb21b26065dc", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 07:10:20.524
fa93b6e5-9160-4151-ab42-b7b7ebb54f09	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	8adcab90-96d8-4e31-a2cf-580f8cb28266	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026", "version": 1}	2026-11-13 07:20:18.071
04358e3f-a101-49cd-9248-54ff0a929a1b	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	d235de16-9e75-44d0-bfd8-0ec96788acb6	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_d235de16-9e75-44d0-bfd8-0ec96788acb6", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 07:28:06.398
3ee656a9-f6d9-484c-b9a2-dc9492d2ae77	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	21ee1b2a-b0c1-439f-91cd-7f11de3311bd	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_21ee1b2a-b0c1-439f-91cd-7f11de3311bd", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 07:28:52.057
ecc0483f-cdfe-4a0f-82cc-0b5b408fffbd	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	b0e21c9a-f527-4007-a843-2d7829bbe252	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_b0e21c9a-f527-4007-a843-2d7829bbe252", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 07:33:30.094
e25e2272-9f56-42ca-b15e-ddbff42c5366	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	f6acae37-4726-44f5-a991-f547996307a9	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_f6acae37-4726-44f5-a991-f547996307a9", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 07:33:48.406
fbc32450-dcde-4f02-8edb-edee71c997df	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	bcb696af-91aa-4725-8b4c-d94b38f0631d	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_bcb696af-91aa-4725-8b4c-d94b38f0631d", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 07:33:56.733
092babe2-003e-426c-ba41-1ec7f33c42d2	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	5179480b-afe2-43a4-9943-b099fc4b6966	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_5179480b-afe2-43a4-9943-b099fc4b6966", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 07:55:16.313
cdd55814-2b7b-4ab9-89c3-0d76a0d7d5bb	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	f24989d8-30b9-408e-bb1f-90b3c517faca	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_f24989d8-30b9-408e-bb1f-90b3c517faca", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 07:55:20.204
d9b913be-e13b-4831-b74a-a1d7d357a83a	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	57bf04f8-7df3-46f8-9e5c-3d125926cf9c	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_57bf04f8-7df3-46f8-9e5c-3d125926cf9c", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 07:55:35.041
bc48bf83-fc3c-413c-9a6a-6fbf66bd4683	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	516f69e6-890d-461d-8779-6207014d02b7	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_516f69e6-890d-461d-8779-6207014d02b7", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-13 08:49:44.52
78d6085a-8e3e-42b4-898e-39c4ccf0f3b9	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	516f69e6-890d-461d-8779-6207014d02b7	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_516f69e6-890d-461d-8779-6207014d02b7", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-13 08:49:45.043
39d3e3d3-e2ea-42bd-896d-e93d83524b7c	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	a2da8c0d-bb0f-4408-9225-a481c71b8706	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_a2da8c0d-bb0f-4408-9225-a481c71b8706", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 09:26:07.446
c15d0106-88b9-4cd8-ac46-c9c5fbd94e2c	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	70d916a7-57b8-456b-a116-caf48734b708	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_70d916a7-57b8-456b-a116-caf48734b708", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 09:26:07.635
76eaef97-6856-4d0a-9417-d2ec2b2762e3	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	6caf4632-4600-43da-801c-f3804960221e	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_6caf4632-4600-43da-801c-f3804960221e", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 09:26:49.086
d1881d84-4930-4d3e-a6e6-8bea7789a187	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	c145204d-5cb5-49d2-8f90-8a4a3d51ae3f	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_c145204d-5cb5-49d2-8f90-8a4a3d51ae3f", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 09:28:33.531
6b8cd5e0-0b45-445d-8826-968655003597	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	dd867626-0a75-4192-b0cc-7edf0c80b7ec	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_dd867626-0a75-4192-b0cc-7edf0c80b7ec", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 09:28:44.557
4467c930-5326-4c4a-84ea-4db1805490ac	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	bf2424f7-d047-4252-a9ec-aa7ac14415f7	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_bf2424f7-d047-4252-a9ec-aa7ac14415f7", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 09:29:03.509
537c57ae-cddb-4b3e-8bf4-3c0d588ad4f0	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-13 09:29:19.204
b60dc3a7-d19d-445c-bcb9-aba66d3ee946	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	4de45f30-87b5-41ad-a01d-f29fe444d9f9	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_4de45f30-87b5-41ad-a01d-f29fe444d9f9", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-13 09:29:34.196
ed9b3290-3691-4ac2-bc89-d29ea7fd5581	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	4de45f30-87b5-41ad-a01d-f29fe444d9f9	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_4de45f30-87b5-41ad-a01d-f29fe444d9f9", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-13 09:29:34.807
2a16d9a7-7664-49e8-90b0-e706fe18e823	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	5e540a87-c0d5-4c94-9698-2853d52d38cd	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_5e540a87-c0d5-4c94-9698-2853d52d38cd", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 09:34:52.657
f9b8e61a-2186-447d-8b15-8b66b50297d8	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	173785d8-44a6-4a46-a747-4e5fd20516eb	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_173785d8-44a6-4a46-a747-4e5fd20516eb", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 09:34:58.915
806d8e42-c5e9-4fa5-b984-4db8bdb3f3d7	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	2fecb895-7b8e-4055-9759-6a9baa1b417b	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_2fecb895-7b8e-4055-9759-6a9baa1b417b", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 09:35:11.665
575f70af-027d-4c93-b201-120946b56e2f	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	6197e62a-4725-49ae-bc50-407605c35af7	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_6197e62a-4725-49ae-bc50-407605c35af7", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 10:01:09.022
b6b5e621-e177-4862-aca9-ad28e3d26020	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	7edc4d39-44b1-45c8-8053-e4563f171126	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_7edc4d39-44b1-45c8-8053-e4563f171126", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 10:01:09.059
40bebd58-9e08-43e3-a0fa-9c29981a8727	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	96b0719c-eb68-4ab5-b836-1f0034e8b53e	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_96b0719c-eb68-4ab5-b836-1f0034e8b53e", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 10:08:18.195
d01c022f-b551-46c6-8c81-7d97c9eb1b02	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	dcce0090-4246-40d7-b102-ee38256942d3	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_dcce0090-4246-40d7-b102-ee38256942d3", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 10:09:50.623
137fd438-a190-4f06-be9a-a5b2a62a68b1	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	e3d028e8-146e-4f11-a78c-ded8e0718ed7	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_e3d028e8-146e-4f11-a78c-ded8e0718ed7", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 10:10:09.221
59f5b9a0-2490-4c9d-9138-91fe5756cd8f	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-13 10:14:35.422
ab05cf92-8ce5-46b3-98c9-09182ed50ee3	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	1019632f-648b-4813-9e05-2993a1cad8f4	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_1019632f-648b-4813-9e05-2993a1cad8f4", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 10:18:48.903
cf5ac4ac-a170-4fcc-a591-02e99d6cdef2	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	431c4ef8-53b7-4c4e-b555-96c236b26ad2	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_431c4ef8-53b7-4c4e-b555-96c236b26ad2", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 10:18:54.19
2c7121d7-3e07-4bed-8722-b10cdfab800c	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	f3737407-6f86-4387-9494-0a68119890b8	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_f3737407-6f86-4387-9494-0a68119890b8", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 10:19:07.468
1dbf63e6-a416-4811-b56a-cace4e1e0d0c	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	b7466bca-3cae-46c3-9ebe-94845aa446e5	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_b7466bca-3cae-46c3-9ebe-94845aa446e5", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-13 10:28:39.052
dcb3a65a-92ec-4ceb-b165-5130ea34bc8d	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	b7466bca-3cae-46c3-9ebe-94845aa446e5	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_b7466bca-3cae-46c3-9ebe-94845aa446e5", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-13 10:28:39.858
9197ffcd-bf82-4983-aff0-55d1470c5529	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	bce1c941-f6d1-492e-99eb-1cdafa9d0d2a	SUCCESS	\N	\N	{"domain": "rival-unique-1794567210463.com"}	2026-11-13 10:53:30.516
61aebfc1-4f3e-4e70-aa6e-10a3af5204cd	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	69e790d1-710f-412e-9d0d-929e0a932cb9	SUCCESS	\N	\N	{"domain": "rival-isolation-1794567210516.com"}	2026-11-13 10:53:30.534
d534da7d-1ba3-4cff-811d-d4aadc110b31	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	c962bd94-5fef-4e69-9860-8f93a736826d	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "51d613f6-0cf0-4a3c-819d-da631bf68497"}	2026-11-13 10:53:33.04
325e983b-b613-4307-be19-05658ecc554c	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	41764717-6c76-4fee-a877-e0b53de82c4e	SUCCESS	\N	\N	{"domain": "rival-worker-1794567210574.com"}	2026-11-13 10:53:33.048
65d8feea-bbb7-40d6-b2df-2fc33c1fe7ca	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	69e790d1-710f-412e-9d0d-929e0a932cb9	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794567210516.com"}	2026-11-13 10:53:30.522
c7958ec0-8a81-4e1e-9bfb-3bf0c35a53c4	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	41764717-6c76-4fee-a877-e0b53de82c4e	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794567210574.com"}	2026-11-13 10:53:30.591
bdb8e4ce-10d2-4e69-ba88-601932d3f9b9	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	503b369a-e77f-4e98-a850-24a9ebbe7413	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794567735377.com"}	2026-11-13 11:02:15.435
7f7ccbc5-f3e0-46d5-9149-1edda23d8013	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:18:57.459
bba57e14-dfb2-4871-a2d2-a87c3d55fd83	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	d3440233-2d62-4285-9901-6ff24b284c8b	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794567806306.com"}	2026-11-13 11:03:26.321
ee62f73b-dc8e-4fa4-b466-73d39a66a3a3	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	ff5c9a85-1b74-4af3-bd88-8193ba16d589	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 11:03:26.351
1c219b86-6755-417f-b22a-53441b4b7e55	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	789d75de-979c-4fce-a0b4-e69e00c1d4f5	SUCCESS	\N	\N	{"taskId": "66d7e1ff-5766-46d9-9ce1-3b96e9626e70", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 11:03:26.378
22b7f682-3ff6-49f5-8002-34e669f4ddad	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	b32f2935-4bd5-4eb3-84fa-57ce913c5f14	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "cf5751f1-a373-4815-bdd2-8f1371019700"}	2026-11-13 11:03:29.084
2984bb92-a5da-4559-aeac-6d057b93fb96	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	d3440233-2d62-4285-9901-6ff24b284c8b	SUCCESS	\N	\N	{"domain": "rival-worker-1794567806306.com"}	2026-11-13 11:03:29.096
7d57fbc4-f269-4394-b996-869fc204ded2	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	15854fc3-9e17-426f-8601-4348433895d6	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 11:04:37.168
813809e4-a590-4fb7-abea-cf4d73a3f3d7	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	6c5ed0e3-ae24-491e-943e-7e6d0a2c25c2	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794568035072.com"}	2026-11-13 11:07:15.081
f200d746-37a4-4af8-86a0-301f33572e78	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	fb6468ed-0453-4d05-a471-33c629a9167a	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794568035330.com"}	2026-11-13 11:07:15.343
29bbf0cf-3148-4769-b429-9198b24b0023	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	27c26de5-dede-4c36-8991-db53f73f7a40	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_27c26de5-dede-4c36-8991-db53f73f7a40", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 11:17:23.635
c3e37b45-a3d0-4163-91b3-583ab05b14db	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	fc29d211-3576-4050-8a9d-5b6b17cdbac1	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_fc29d211-3576-4050-8a9d-5b6b17cdbac1", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 11:17:31.721
ff27bb8c-f86a-4e19-b1c6-5afad089e0db	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	84c96169-3565-4b1e-b998-4eb1804d3672	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_84c96169-3565-4b1e-b998-4eb1804d3672", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 11:17:42.654
468ce6cd-9cb1-495a-a659-5f967eb6557b	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	508b78a7-9ed5-4d5b-9289-ec19f500478b	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 11:17:45.151
df849067-9a8a-4c38-a118-c1f39d402ed0	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	508b78a7-9ed5-4d5b-9289-ec19f500478b	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T11:17:45.082Z"}	2026-11-13 11:17:45.171
d9a9e5ca-365f-473a-a37b-947e064252d9	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	277f8704-cebd-4271-b838-9dec562a2342	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 11:17:45.183
b4a4f6d1-8d21-4cd4-95e8-9686e6f57e17	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	508b78a7-9ed5-4d5b-9289-ec19f500478b	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 11:17:45.191
62276dc6-86ef-4320-8d1f-56baa4881655	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	8266172b-b30a-464b-bfaf-5f1053babb1c	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794568670567 - Version 2", "version": 2}	2026-11-13 11:17:50.642
afd7fffc-219e-4816-8b0b-1fcec4202cbb	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	8266172b-b30a-464b-bfaf-5f1053babb1c	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-13T11:18:00.662Z"}	2026-11-13 11:17:50.678
a6b98fe2-4441-4d1c-a952-b4e787cdbe2c	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	417a42a8-65ff-4b1c-bab7-a4d99328e2a8	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 11:18:11.355
20c73925-af47-476d-ac89-46545a182169	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	7db13445-8020-462c-902e-6f103af85e10	SUCCESS	\N	\N	{"domain": "rival-unique-1794568729157.com"}	2026-11-13 11:18:49.217
7fd77e84-8d45-4a68-821e-a6ab47dcb923	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	508b78a7-9ed5-4d5b-9289-ec19f500478b	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 11:17:45.158
fcc020c8-e791-4d15-8238-5ecb36e05d43	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	97a5d9c4-bbd6-4826-94df-84370f63ee0d	SUCCESS	\N	\N	{"title": "Reschedule Replace Audit Item"}	2026-11-13 11:19:05.665
b7b4ffa3-178d-471c-8636-34a32668fc46	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	39af3053-eab9-4b79-9c84-da81c57eae00	SUCCESS	\N	\N	{"title": "Snapshot Base Title"}	2026-11-13 11:19:05.695
91082e3a-3b90-485b-a27b-618530fd889f	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	20f3e77e-d56d-4227-ab6d-6f43648b2c6d	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794569076187.com"}	2026-11-13 11:24:36.234
be9bc5bb-daff-4a28-a7ef-ade5998da85f	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	20f3e77e-d56d-4227-ab6d-6f43648b2c6d	SUCCESS	\N	\N	{"domain": "rival-unique-1794569076187.com"}	2026-11-13 11:24:36.251
62dbd6d0-4a3d-487e-9f66-39384e616c29	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	85239ebc-63cb-48f1-8a33-5734d3b01c08	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794569076253.com"}	2026-11-13 11:24:36.258
3a3a9879-1bb1-4833-a64b-af4b2b78e7c6	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	85239ebc-63cb-48f1-8a33-5734d3b01c08	SUCCESS	\N	\N	{"domain": "rival-isolation-1794569076253.com"}	2026-11-13 11:24:36.273
aee0cd5c-e81c-4d53-ba63-dca82c8d1bb3	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	01742549-985f-4708-957b-71d1d35ddad8	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794569076373.com"}	2026-11-13 11:24:36.386
f48c7a59-f53d-48bd-9ab2-409ec74a4813	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	df017203-8ece-4a97-8d72-7e001dbf1a32	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "63094f33-dc08-45e4-9222-7adc9495ea81"}	2026-11-13 11:24:38.78
3ca57b0d-9e05-4891-bda0-84024b7cb705	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	01742549-985f-4708-957b-71d1d35ddad8	SUCCESS	\N	\N	{"domain": "rival-worker-1794569076373.com"}	2026-11-13 11:24:38.79
7c6d2a36-674b-47d5-bfec-6e597e429b76	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	50b70254-6d68-470b-b157-d8bb5ea434e9	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794569475191.com"}	2026-11-13 11:31:15.258
7d990679-73e2-4e1a-861a-f08e7a1b1bf5	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	50b70254-6d68-470b-b157-d8bb5ea434e9	SUCCESS	\N	\N	{"domain": "rival-unique-1794569475191.com"}	2026-11-13 11:31:15.281
3dd3e99d-01f1-41b7-ac3e-bfe57df1b14a	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	4f1d2963-c319-4b2d-9299-e6ec8ac26bee	SUCCESS	\N	\N	{"title": "SEO Owned Item"}	2026-11-13 11:19:05.785
947ed3d5-55a0-4b75-ab22-63a865085ebe	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	0e9b418e-1904-43d9-8c70-e8c1dd41c9e7	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_0e9b418e-1904-43d9-8c70-e8c1dd41c9e7", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 11:31:17.721
b1a6ff75-593d-4828-855c-bb507732df84	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	a857366f-e389-4336-8d1a-64779e51bc03	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_a857366f-e389-4336-8d1a-64779e51bc03", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 11:31:37.124
6bce0646-58f7-4b41-bca7-3b95886617e9	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	31ecafe4-1011-4963-a15b-920957abaabd	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_31ecafe4-1011-4963-a15b-920957abaabd", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 12:04:50.721
d1987b61-5c5f-4803-987b-086a872343dc	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	c3583a29-547d-4d06-9e13-fa92381a94eb	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_c3583a29-547d-4d06-9e13-fa92381a94eb", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 12:04:52.733
4d49f69f-a401-4c2e-9f92-7971ed7bdb5e	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	f72667b4-fac0-4acc-abb1-90b7d84ef67d	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_f72667b4-fac0-4acc-abb1-90b7d84ef67d", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 12:05:00.068
23ccf694-b14a-4bca-b943-c169e414e611	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	31ecafe4-1011-4963-a15b-920957abaabd	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_31ecafe4-1011-4963-a15b-920957abaabd", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 12:04:50.684
5f67e016-d961-4f42-8f86-669f20c03b31	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:05:05.858
47b49539-e3a5-43a3-9a1d-36c7060ef53b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:05:43.933
5c931b98-e69a-40aa-9da8-9940fd2fe6ed	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 12:05:44.975
2e36e61c-95de-4d7c-994d-dae78fcb0d48	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	197d99e1-2395-4722-9a1d-1f36a916a9c6	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_197d99e1-2395-4722-9a1d-1f36a916a9c6", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 12:55:45.653
551e9a25-ba12-42c8-b77a-b4ad5ff2f245	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	a775ccd2-10b5-4fb3-ac9d-57e6f4442bf4	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_a775ccd2-10b5-4fb3-ac9d-57e6f4442bf4", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 12:55:47.908
a38bffd5-c913-467f-bfcb-41fa1f244b6c	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	71ef13b2-be9d-4e71-99e3-c35e55e82148	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_71ef13b2-be9d-4e71-99e3-c35e55e82148", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 12:56:06.226
083be754-98de-4d1e-b558-90a58e6abb4e	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	40f1af99-ce2e-439e-90b5-7560cf91ee8c	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_40f1af99-ce2e-439e-90b5-7560cf91ee8c", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 12:56:17.023
3ad3ddc3-6286-4a82-83d7-ebfe51a559ec	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	int-gsc-01	SUCCESS	\N	\N	{"provider": "GSC", "recordsSynced": 0}	2026-11-14 05:27:32.893
c7712376-a51c-4f23-84c3-59c0a5933e7f	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	40f1af99-ce2e-439e-90b5-7560cf91ee8c	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_40f1af99-ce2e-439e-90b5-7560cf91ee8c", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 12:56:16.992
fa26f956-472b-4a98-bf7d-23943134142f	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	ab548898-b102-49b3-9e9b-54e37171b219	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_ab548898-b102-49b3-9e9b-54e37171b219", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 12:56:23.58
2850a25a-dc6f-4ab4-94ab-e3e104839911	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	48960c9d-6509-409a-9bd8-e27aebb1a7fa	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_48960c9d-6509-409a-9bd8-e27aebb1a7fa", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 12:56:25.53
2254863a-e31c-40b2-94b7-8ce48ab130c9	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:57:00.911
5d45ee02-75c9-4dac-804a-e9816761c16f	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	33d51453-1725-43db-8628-dc0741dfcff3	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 12:57:01.883
c4e26277-fdba-4655-afb7-a7af37daa0d6	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	33d51453-1725-43db-8628-dc0741dfcff3	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T12:57:01.810Z"}	2026-11-13 12:57:01.904
b97478ea-5886-42c2-a2df-ae32106ea447	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	94a5dce2-7225-4247-a5e2-63431f8a48f9	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 12:57:01.923
760f4701-e2b5-4be9-953f-e7e1acd6db32	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	42c12152-3c5c-45be-8724-5286d675e5fa	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 12:57:18.797
bf82f3ab-8fb1-43dd-a9e5-10257aebcaa9	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-13 13:05:45.905
aa8cc54f-1906-4f18-9e24-f89748039ffb	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	2166321a-7816-4d09-9e96-4c7c7fcd5f8f	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_2166321a-7816-4d09-9e96-4c7c7fcd5f8f", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 13:38:24.338
c2ad7eae-a1b6-4eff-a925-1a10695cf671	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	dd87eee2-c653-4d6c-b012-6dd1ebbfa53c	SUCCESS	\N	\N	{"title": "E2E Test FinOps Guide"}	2026-11-13 12:58:34.596
e7f59358-11fc-43ad-85d9-cc235f915600	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	dd87eee2-c653-4d6c-b012-6dd1ebbfa53c	SUCCESS	\N	\N	{"title": "E2E Test FinOps Guide", "version": 1}	2026-11-13 12:58:34.606
66994d24-40ad-43aa-b4e9-d205e0dde5e7	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 13:00:33.153
a67836f1-0361-4909-9ba1-343d9518b139	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 13:09:54.013
f1364cca-add2-4033-b2e1-dce324c4124c	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	924e7225-f507-4fa6-ac20-321e5d0fd429	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794575394146"}	2026-11-13 13:09:54.159
75fc236e-537d-4f07-b725-8307a48517ab	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	2392db76-6832-431f-9ad4-4b2da4c9421b	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_2392db76-6832-431f-9ad4-4b2da4c9421b", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 13:38:26.364
b8b2a6b5-5610-4871-aace-dac4fde964ff	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	a0bd54ef-9d2e-41e3-b2d3-f5107150f758	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_a0bd54ef-9d2e-41e3-b2d3-f5107150f758", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 13:38:28.64
10c0997c-5d40-4f38-8d38-864d1e8a2806	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	a71d0d4c-cd9c-4856-bc59-a703d83c5479	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_a71d0d4c-cd9c-4856-bc59-a703d83c5479", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 13:39:27.523
b013b7f0-f1ff-41ba-b07b-6241e1a461b2	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	cb108ed1-0972-4841-b73b-615e0ac80607	SUCCESS	\N	\N	{"taskId": "cd5238fa-e785-4d31-bad6-df3048798d3b", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 13:38:25.544
51940e65-5630-457f-a308-debdf7c0dc19	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 2}	2026-11-13 13:38:28.033
34ecfa02-788d-484a-96e3-3f6162f2aebc	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	a9d94434-92f4-41bb-a6c9-aeaa13b8f3f6	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "b02d8121-bb6e-4f0c-9cf6-c2a7f15e1dec"}	2026-11-13 13:38:28.088
67b184f9-b919-4c30-8874-ad8e109dd79d	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	94801d07-2792-44bf-b311-3127655d92b1	SUCCESS	\N	\N	{"domain": "rival-worker-1794577105793.com"}	2026-11-13 13:38:28.098
700b9cff-113d-4b3f-bb5c-81e909984b7e	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	08cd5470-0642-4b92-ae08-50f771e4d7e6	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_08cd5470-0642-4b92-ae08-50f771e4d7e6", "healthScore": 82, "pagesCrawled": 5, "sitemapsFound": 1, "issuesDetected": 11, "pagesWithIssues": 4}	2026-11-13 13:39:19.187
4b7523bf-ccad-466d-8536-5a805c853b17	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	c449295d-f437-4c54-890f-d9674a0d14d4	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_c449295d-f437-4c54-890f-d9674a0d14d4", "healthScore": 96, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 1, "pagesWithIssues": 1}	2026-11-13 13:39:25.001
74edb354-215e-4c0c-ad1a-92488f7a774b	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-13 13:44:19.955
a1bb08d2-dd72-4666-812c-d4fd5785c35c	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-13 14:01:25.598
1d42efe4-d6f4-4c79-900e-95f70b378f2f	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-13 14:07:46.856
907fc0d7-b0c2-4523-a460-29f93665282c	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	a769a4f5-6df5-4424-91a1-286b66ada36a	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 13:39:11.562
68febb95-a454-43ae-a37a-81c6ca88afc5	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	a769a4f5-6df5-4424-91a1-286b66ada36a	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T13:39:11.482Z"}	2026-11-13 13:39:11.585
90ad2c57-2924-4c46-990e-81b4d9845371	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	b3a21968-10dc-4dd1-966e-e0791d287350	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 13:39:11.601
e1f20621-f2f2-4cb3-b68f-251ec670bc6e	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	9310a3e5-c330-40b8-a0ce-b37496811bb9	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_9310a3e5-c330-40b8-a0ce-b37496811bb9", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-13 14:08:58.355
484bfe37-8aed-44c9-b7d7-e95343a12610	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	9310a3e5-c330-40b8-a0ce-b37496811bb9	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_9310a3e5-c330-40b8-a0ce-b37496811bb9", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-13 14:08:59.009
7f234a1b-c379-4c0b-aad7-46fc40a2c3e3	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 05:09:53.432
3873b492-1168-45fd-8bcd-0568f4032b68	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	int-gsc-01	FAILURE	\N	\N	{"reason": "SYNC_NOT_CONFIGURED", "message": "Provider credentials or OAuth tokens not configured in environment", "provider": "GSC", "recordsSynced": 0}	2026-11-14 05:10:30.806
712b3ffb-c2c6-4928-9791-93360287ac2f	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 05:13:55.55
dff08da3-44a3-4570-8905-5431885dc06c	org-growthpilot-demo-01	\N	WEBSITE_UPDATED	WEBSITE	site-acme-cloud	SUCCESS	\N	\N	{"action": "GSC_PROPERTY_BOUND", "siteUrl": "sc-domain:acmecloud.io"}	2026-11-14 05:27:08.834
e6e1716e-7229-4d0b-a672-f54f623aaba0	org-growthpilot-demo-01	\N	WEBSITE_UPDATED	WEBSITE	d0a5a7b8-a8b8-45c5-8309-ed323b208702	SUCCESS	\N	\N	{"boundGa4PropertyId": "301482910", "boundGa4PropertyName": "tech-audit-test.com (GA4 Sandbox)"}	2026-11-14 05:27:08.858
60868264-f3ce-4d14-b492-f632877088ec	org-growthpilot-demo-01	\N	WEBSITE_UPDATED	WEBSITE	0849b9db-d0a3-48c9-8ff2-f6c98523981e	SUCCESS	\N	\N	{"action": "GSC_PROPERTY_BOUND", "siteUrl": "sc-domain:mywplan.com"}	2026-11-14 05:27:15.224
f15c8b1f-67b1-43be-a1b1-d91a554d5b18	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 14:08:40.713
46b1c831-4b34-4905-9642-2c63d27eee46	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 14:09:34.13
5c97f321-c40a-46ad-9f8b-ee6b012c5e4d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 05:27:08.747
636e19da-3cd4-4d52-9860-a88a6e69f1bf	org-growthpilot-demo-01	\N	INTEGRATION_CONNECTED	INTEGRATION	int-gsc-01	SUCCESS	\N	\N	{"mode": "SANDBOX_DEV", "provider": "GSC", "displayName": "Google Search Console (Sandbox)"}	2026-11-14 05:27:08.843
390046b0-a9ba-4f44-85f0-3c17fc96b0ad	org-growthpilot-demo-01	\N	INTEGRATION_CONNECTED	INTEGRATION	int-ga4-01	SUCCESS	\N	\N	{"mode": "SANDBOX_DEV", "provider": "GA4", "displayName": "Google Analytics 4 (Sandbox)"}	2026-11-14 05:27:08.893
df0db4f9-aaa6-4028-b492-e80cb6ff7d52	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 05:27:15.18
9352c862-8c82-4e48-9b44-e65116a9670e	org-growthpilot-demo-01	\N	INTEGRATION_CONNECTED	INTEGRATION	int-gsc-01	SUCCESS	\N	\N	{"mode": "SANDBOX_DEV", "provider": "GSC", "displayName": "Google Search Console (Sandbox)"}	2026-11-14 05:27:15.227
5063ae76-82e4-4a66-80fe-030235840311	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 05:27:26.057
3dea788c-f2ad-4434-ba22-4dbfa561000e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 05:27:32.81
7d733343-e4ac-4c97-b8b7-1922decec2cc	org-growthpilot-demo-01	\N	WEBSITE_UPDATED	WEBSITE	0849b9db-d0a3-48c9-8ff2-f6c98523981e	SUCCESS	\N	\N	{"action": "GSC_PROPERTY_BOUND", "siteUrl": "sc-domain:mywplan.com"}	2026-11-14 05:28:37.837
38d3189c-649a-4b91-b810-5b6d5e34f59b	org-growthpilot-demo-01	\N	WEBSITE_UPDATED	WEBSITE	0849b9db-d0a3-48c9-8ff2-f6c98523981e	SUCCESS	\N	\N	{"boundGa4PropertyId": "301482910", "boundGa4PropertyName": "mywplan.com (GA4 Sandbox)"}	2026-11-14 05:28:50.743
c06766fb-1550-43a3-9f6c-f71f97ae3272	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 05:33:45.625
17b320b4-0507-4115-9e15-7a17b0153ec4	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	int-ga4-01	SUCCESS	\N	\N	{"provider": "GA4", "recordsSynced": 540}	2026-11-14 05:33:56.144
fcc053ff-b269-443f-a4a2-1053919ee279	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	TASK_CREATED_FROM_SEO_ISSUE	TASK	065b9b9e-652a-4b70-890c-a61e1509c0e3	SUCCESS	\N	\N	{"issueId": "issue-02"}	2026-11-14 05:37:41.727
15c6340f-f937-450a-87fe-040921ff9cf7	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	int-gsc-01	SUCCESS	\N	\N	{"provider": "GSC", "recordsSynced": 546}	2026-11-14 05:39:24.126
db481919-beb2-43b0-afbb-c8c7614f7bf5	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 05:41:09.279
6b7c978b-1891-4170-a9d0-01a090c3ac16	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 06:21:24.47
b423f1f6-a1e8-4144-9921-52ec6d71d3d0	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	int-gsc-01	SUCCESS	\N	\N	{"provider": "GSC", "recordsSynced": 546}	2026-11-14 06:21:32.319
9cfcb271-4497-4c14-9460-cf4ccec86c5d	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 06:27:39.837
2f01e251-896d-4068-9d7a-9fab3de8c9e8	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	INTEGRATION_DISCONNECTED	INTEGRATION	int-ga4-01	SUCCESS	\N	\N	{"provider": "GA4", "externalAccountId": "ga4-prop-sandbox-301482", "remoteRevocationSuccess": true}	2026-11-14 06:27:44.866
b90c946b-72c5-4c4c-bbd4-72af3672479d	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	INTEGRATION_DISCONNECTED	INTEGRATION	int-gsc-01	SUCCESS	\N	\N	{"provider": "GSC", "externalAccountId": "sc-domain:sandbox-verified", "remoteRevocationSuccess": true}	2026-11-14 06:27:46.915
65452c6b-b8de-4199-a3eb-4b66b6715c01	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 06:47:35.647
d9d9b840-df9f-49f8-8105-f4598031da3e	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 06:48:39.118
e87086c9-f3ac-481e-a349-f6e9705f169a	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 06:55:16.237
cb5377b6-e0f3-4dab-bc4e-f7f35f5dc45e	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 06:55:53.07
31b4f1c5-0e46-45aa-af8b-647dc9187752	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 06:59:04.299
814c88e0-9ff1-4dd6-8968-cd7c43a8f979	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	INTEGRATION_CONNECTED	INTEGRATION	95c2d0f3-e001-4a44-b5b6-ef6209dccc2f	SUCCESS	\N	\N	{"scopes": ["https://www.googleapis.com/auth/webmasters.readonly"], "provider": "GSC", "hasRefreshToken": true}	2026-11-14 07:00:58.888
f51d0365-9fd7-4057-be63-c1bb90d71aaf	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	adfdd669-4c54-44d4-a374-a3a60733f88f	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_adfdd669-4c54-44d4-a374-a3a60733f88f", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-14 07:18:35.031
eaa469af-5c2f-498c-a7fa-79e794edc082	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	adfdd669-4c54-44d4-a374-a3a60733f88f	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_adfdd669-4c54-44d4-a374-a3a60733f88f", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-14 07:18:35.805
a98293db-f9db-41eb-837a-8d6ed7c70cd9	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	INTEGRATION_CONNECTED	INTEGRATION	bdbca804-ca33-4051-87d5-6b59f10ee3e7	SUCCESS	\N	\N	{"scopes": ["https://www.googleapis.com/auth/analytics.readonly"], "provider": "GA4", "hasRefreshToken": true}	2026-11-14 07:19:09.983
9250121b-3c6a-4acc-ab28-ab8d33207a5c	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	bdbca804-ca33-4051-87d5-6b59f10ee3e7	SUCCESS	\N	\N	{"provider": "GA4", "recordsSynced": 0}	2026-11-14 07:19:19.881
3f43c97e-e14f-452d-ab55-9fee4cdb3661	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	RECOMMENDATIONS_GENERATED	RECOMMENDATION	0849b9db-d0a3-48c9-8ff2-f6c98523981e	SUCCESS	\N	\N	{"websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e", "createdCount": 1, "skippedCount": 0, "updatedCount": 0, "candidatesCount": 1}	2026-11-14 07:20:16.169
f4ea68f1-8cf9-4d75-8e2d-49e1e011c19c	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	RECOMMENDATION_ACCEPTED	RECOMMENDATION	687c4ef3-e8bf-43c6-8ad5-877e14a5c530	SUCCESS	\N	\N	{"taskId": "4f6fad78-9473-49cb-af84-775cac1c8947", "category": "TECHNICAL_SEO", "confidence": 0.82}	2026-11-14 07:20:27.105
6d29591d-a277-4075-a6b0-dc634afccb90	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	1b23e4a2-07d6-4641-82ca-bdad0bc63199	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_1b23e4a2-07d6-4641-82ca-bdad0bc63199", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-14 07:35:00.272
99e26bb2-44b8-4d0d-90d2-76b146c4dfe3	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	1b23e4a2-07d6-4641-82ca-bdad0bc63199	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_1b23e4a2-07d6-4641-82ca-bdad0bc63199", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-14 07:35:00.934
26a2630d-b9f8-404b-b449-419c974fa940	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	fb24d0b4-957f-4930-b3de-ae6705d8ffe0	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_fb24d0b4-957f-4930-b3de-ae6705d8ffe0", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-14 07:38:56.271
2b93df86-abae-415c-a39a-56c4822a3e80	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	fb24d0b4-957f-4930-b3de-ae6705d8ffe0	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_fb24d0b4-957f-4930-b3de-ae6705d8ffe0", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-14 07:38:56.768
9cd6611a-74a5-4ad0-9c77-bcc94e06c1d2	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	714cc48d-0b06-403c-a5a5-6332cc12b279	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_714cc48d-0b06-403c-a5a5-6332cc12b279", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-14 08:48:06.072
24f770c1-3edc-4f84-ac6a-613edfed8cd2	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	714cc48d-0b06-403c-a5a5-6332cc12b279	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_714cc48d-0b06-403c-a5a5-6332cc12b279", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-14 08:48:06.847
52fe2d29-0b46-4f72-b3bd-9094a348d333	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_OUT	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{}	2026-11-14 08:50:55.897
bd093ae0-2222-4c04-aada-c7f6afb77b7b	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 08:51:24.906
87577b5d-f47f-4289-a5d7-a10cdac874f4	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	74eb97b2-3708-499e-b6a1-11b93be2cfe3	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_74eb97b2-3708-499e-b6a1-11b93be2cfe3", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-14 09:15:38.047
4206f4ab-7ce8-4e59-803b-bb39f1119f13	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	74eb97b2-3708-499e-b6a1-11b93be2cfe3	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_74eb97b2-3708-499e-b6a1-11b93be2cfe3", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-14 09:15:38.726
1ac67a7f-38d7-4213-8689-d3ed12cf9296	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	c468669f-165e-46ff-b426-e91f03e96ce5	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_c468669f-165e-46ff-b426-e91f03e96ce5", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-14 09:19:59.589
718e307d-005e-4616-96c2-72090698fc36	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	c468669f-165e-46ff-b426-e91f03e96ce5	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_c468669f-165e-46ff-b426-e91f03e96ce5", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-14 09:20:00.21
8619e1f3-e45b-43af-9579-35947193f789	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 09:54:09.716
2d5785b9-d855-4a3c-a5e9-e7d8c6811530	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 09:26:50.8
6c09ca0e-ed41-4225-ad7f-f72e71a34212	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	TASK_CREATED_FROM_SEO_ISSUE	TASK	9c26069f-5c26-490e-86ed-d13dd0b403df	SUCCESS	\N	\N	{"issueId": "issue-demo-01"}	2026-11-14 09:35:43.328
77a8f722-dfae-4ca3-a010-8b4a4f2b7212	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	RECOMMENDATION_DISMISSED	RECOMMENDATION	rec-demo-01	SUCCESS	\N	\N	{"reason": "", "category": "TECHNICAL_SEO"}	2026-11-14 09:53:24.754
4723f979-08f5-4706-bd7d-3c9bdf4f5d07	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	RECOMMENDATIONS_GENERATED	RECOMMENDATION	0849b9db-d0a3-48c9-8ff2-f6c98523981e	SUCCESS	\N	\N	{"websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e", "createdCount": 4, "skippedCount": 0, "updatedCount": 0, "candidatesCount": 4}	2026-11-14 09:53:28.453
d61edc9f-9b57-4685-a50a-88ecd397fa4e	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	8d70f5df-96b7-48d9-ac76-f4e3a4698194	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_8d70f5df-96b7-48d9-ac76-f4e3a4698194", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-14 09:59:50.013
5cdd0483-f027-49ca-96bc-de122d1d02fd	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	8d70f5df-96b7-48d9-ac76-f4e3a4698194	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_8d70f5df-96b7-48d9-ac76-f4e3a4698194", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-14 09:59:50.532
9c2bbdfd-8320-4bf4-b651-10950d3bb152	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 10:36:48.193
9e4bed3c-33c6-46ce-b263-54f898bca438	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	bdbca804-ca33-4051-87d5-6b59f10ee3e7	SUCCESS	\N	\N	{"provider": "GA4", "recordsSynced": 0}	2026-11-14 10:54:06.171
faa63ca9-64e7-49a4-bac7-4fc54f1fcdcd	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	95c2d0f3-e001-4a44-b5b6-ef6209dccc2f	SUCCESS	\N	\N	{"provider": "GSC", "recordsSynced": 0}	2026-11-14 10:54:07.34
eed54007-1ea0-4907-b410-11ba3e4387a0	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-14 11:16:43.328
b52444b1-ccda-401d-9098-345a4b29f7b0	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	bdbca804-ca33-4051-87d5-6b59f10ee3e7	SUCCESS	\N	\N	{"provider": "GA4", "recordsSynced": 0}	2026-11-14 11:18:05.92
fc3dd4e8-309c-4d88-8401-b7f43c00b358	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	WEBSITE_CREATED	WEBSITE	0d11b21a-65c3-4114-907e-4733d51f3ba6	SUCCESS	\N	\N	{"domain": "web.bookmyaudition.com"}	2026-11-14 11:18:51.252
622bb042-dcc8-4894-a1f6-a2340e6aad2b	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	9f287d13-42a9-4a90-a5c7-a1c9279aad0c	SUCCESS	\N	\N	{"jobId": "crawl_0d11b21a-65c3-4114-907e-4733d51f3ba6_9f287d13-42a9-4a90-a5c7-a1c9279aad0c", "queue": "crawler-queue", "websiteId": "0d11b21a-65c3-4114-907e-4733d51f3ba6"}	2026-11-14 11:18:54.541
fe3389f6-7123-4534-82bc-f7d206946d89	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	9f287d13-42a9-4a90-a5c7-a1c9279aad0c	SUCCESS	\N	\N	{"jobId": "crawl_0d11b21a-65c3-4114-907e-4733d51f3ba6_9f287d13-42a9-4a90-a5c7-a1c9279aad0c", "healthScore": 40, "pagesCrawled": 15, "sitemapsFound": 1, "issuesDetected": 75, "pagesWithIssues": 15}	2026-11-14 11:18:57.345
9f086206-9a31-49df-a078-e9400f19c9c9	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	95c2d0f3-e001-4a44-b5b6-ef6209dccc2f	SUCCESS	\N	\N	{"provider": "GSC", "recordsSynced": 0}	2026-11-14 11:19:23.079
8de0bce8-5ce7-4031-a890-af610203e18a	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	bdbca804-ca33-4051-87d5-6b59f10ee3e7	SUCCESS	\N	\N	{"provider": "GA4", "recordsSynced": 0}	2026-11-14 11:19:24.762
96fdb07a-b508-4ad3-bdd0-84305eec5d55	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	95c2d0f3-e001-4a44-b5b6-ef6209dccc2f	SUCCESS	\N	\N	{"provider": "GSC", "recordsSynced": 0}	2026-11-14 11:24:15.001
d8297aae-f760-4ae4-a1cf-9bff951571f4	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	bdbca804-ca33-4051-87d5-6b59f10ee3e7	SUCCESS	\N	\N	{"provider": "GA4", "recordsSynced": 0}	2026-11-14 11:24:16.121
a8d43c2f-9978-45a1-8ab0-a3c0a940ae18	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	95c2d0f3-e001-4a44-b5b6-ef6209dccc2f	SUCCESS	\N	\N	{"provider": "GSC", "recordsSynced": 0}	2026-11-14 11:52:32.695
dd2f1151-ce13-4655-9008-c091b96b4c5d	org-growthpilot-demo-01	\N	INTEGRATION_SYNCED	INTEGRATION	bdbca804-ca33-4051-87d5-6b59f10ee3e7	SUCCESS	\N	\N	{"provider": "GA4", "recordsSynced": 0}	2026-11-14 11:52:34.047
f0c3d28b-aa18-480b-8a8e-6639b78bd06e	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-16 05:49:52.645
508886e0-ffb2-42d5-93a3-391557e5eec0	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 09:23:21.665
d6838864-8111-48c5-bf25-909db7112186	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_IN	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "demo@growth.com"}	2026-11-16 05:50:56.84
71fe77bb-9cd2-4f8a-b8f1-8dc970388dff	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	SOCIAL_POST_PUBLISHED	SOCIAL_POST	ac156e6a-a5c8-4a5b-949f-295d10fcfe8a	SUCCESS	\N	\N	{"targetCount": 1}	2026-11-16 06:53:23.495
4002296e-bcf3-43b1-8720-fd757e725224	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	SOCIAL_POST_PUBLISHED	SOCIAL_POST	50dacf1d-d8bb-4af3-978a-d37be5622c06	SUCCESS	\N	\N	{"targetCount": 1}	2026-11-16 06:59:33.07
d5b8585a-5021-4f15-8006-a2ba5c2e69e5	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	SOCIAL_POST_PUBLISHED	SOCIAL_POST	fb1d0973-f287-48e6-b676-119de6d1c35e	SUCCESS	\N	\N	{"targetCount": 1}	2026-11-16 07:09:59.233
386dfed4-6a8c-4fc8-ad99-8bad9a150cb0	org-growthpilot-demo-01	\N	SOCIAL_POST_FAILED	SOCIAL_POST	fb1d0973-f287-48e6-b676-119de6d1c35e	FAILURE	\N	\N	{"finalStatus": "FAILED", "targetCount": 1, "successfulTargets": 0}	2026-11-16 07:09:59.817
4983570b-9b98-4e46-b7b7-0a65e81e19ad	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	SOCIAL_POST_PUBLISHED	SOCIAL_POST	7d4f998b-9298-440a-a0c0-542b35c861c1	SUCCESS	\N	\N	{"targetCount": 1}	2026-11-16 07:11:08.204
1e6060c5-d2c8-4897-9ba5-75e0737f22f7	org-growthpilot-demo-01	\N	SOCIAL_POST_PUBLISHED	SOCIAL_POST	7d4f998b-9298-440a-a0c0-542b35c861c1	SUCCESS	\N	\N	{"finalStatus": "PUBLISHED", "targetCount": 1, "successfulTargets": 1}	2026-11-16 07:11:09.058
5026c63d-49cf-444f-864c-e99b9a0fb180	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	SOCIAL_POST_PUBLISHED	SOCIAL_POST	7f364371-18f6-456f-944b-de9569972936	SUCCESS	\N	\N	{"targetCount": 1}	2026-11-16 07:15:35.71
1b7a70d8-3c22-4f59-834a-67ec74f3ee36	org-growthpilot-demo-01	\N	SOCIAL_POST_PUBLISHED	SOCIAL_POST	7f364371-18f6-456f-944b-de9569972936	SUCCESS	\N	\N	{"finalStatus": "PUBLISHED", "targetCount": 1, "successfulTargets": 1}	2026-11-16 07:15:36.619
b5fd4ebf-b60d-487e-bae0-f4efb25d7624	org-growthpilot-demo-01	\N	SOCIAL_POST_PUBLISHED	SOCIAL_POST	8a6b6426-3729-4ae3-80ef-03aa996f743d	SUCCESS	\N	\N	{"finalStatus": "PUBLISHED", "targetCount": 1, "successfulTargets": 1}	2026-11-16 07:34:37.208
8f1ad6e9-8924-40d3-aed8-884b169f9647	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	466a20c8-40cd-43f3-a3b9-684963c8f9ef	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_466a20c8-40cd-43f3-a3b9-684963c8f9ef", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-16 12:43:31.737
126f0ac2-0b2b-4c71-bf0b-f0a3e1390074	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	466a20c8-40cd-43f3-a3b9-684963c8f9ef	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_466a20c8-40cd-43f3-a3b9-684963c8f9ef", "healthScore": 95, "pagesCrawled": 1, "sitemapsFound": 0, "issuesDetected": 4, "pagesWithIssues": 1}	2026-11-16 12:43:32.446
70f3eb18-596f-424a-b869-27cef5615122	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	WEBSITE_CREATED	WEBSITE	b0a77ccf-bd3b-4138-b450-f979eb836e04	SUCCESS	\N	\N	{"domain": "web.bookmyaudition.com"}	2026-11-18 07:18:04.571
bbdc6088-daaa-4820-b504-c2e83d5b8182	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	e55340eb-6db5-4055-a8ef-6a0fd9336f09	SUCCESS	\N	\N	{"jobId": "crawl_b0a77ccf-bd3b-4138-b450-f979eb836e04_e55340eb-6db5-4055-a8ef-6a0fd9336f09", "queue": "crawler-queue", "websiteId": "b0a77ccf-bd3b-4138-b450-f979eb836e04"}	2026-11-18 07:18:07.366
cbca2485-cff6-4d39-ac08-9f1cd77b00c9	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	e55340eb-6db5-4055-a8ef-6a0fd9336f09	SUCCESS	\N	\N	{"jobId": "crawl_b0a77ccf-bd3b-4138-b450-f979eb836e04_e55340eb-6db5-4055-a8ef-6a0fd9336f09", "healthScore": 40, "pagesCrawled": 15, "sitemapsFound": 1, "issuesDetected": 75, "pagesWithIssues": 15}	2026-11-18 07:18:10.08
bec86777-88c5-4200-97da-3447bf0e128d	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	86f77a94-2108-4fd1-a914-39db77867c21	SUCCESS	\N	\N	{"opportunityScore": 0.92, "recommendationId": "6c18f529-f637-4dbb-ad38-22bd8d1c40da"}	2026-11-18 08:46:53.239
910cd559-9557-4ae2-8dcd-0ee43e0bd591	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	CRAWL_JOB_ENQUEUED	CRAWL_RUN	a6c7ea86-54be-4e7c-ab6d-632465e53073	SUCCESS	\N	\N	{"jobId": "crawl_b0a77ccf-bd3b-4138-b450-f979eb836e04_a6c7ea86-54be-4e7c-ab6d-632465e53073", "queue": "crawler-queue", "websiteId": "b0a77ccf-bd3b-4138-b450-f979eb836e04"}	2026-11-18 09:01:04.968
5f3ccd1a-bede-45e1-ac82-e76da59e4f40	org-growthpilot-demo-01	\N	CRAWL_JOB_COMPLETED	CRAWL_RUN	a6c7ea86-54be-4e7c-ab6d-632465e53073	SUCCESS	\N	\N	{"jobId": "crawl_b0a77ccf-bd3b-4138-b450-f979eb836e04_a6c7ea86-54be-4e7c-ab6d-632465e53073", "healthScore": 40, "pagesCrawled": 15, "sitemapsFound": 1, "issuesDetected": 75, "pagesWithIssues": 15}	2026-11-18 09:01:09.197
ec81f022-0c65-4ee2-b281-c30cbcfeb447	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	USER_LOGGED_OUT	USER	61598273-2178-4b24-91e8-6a38f0da5a0a	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{}	2026-11-18 09:04:11.719
aud-01	org-growthpilot-demo-01	\N	ORGANIZATION_CREATED	ORGANIZATION	org-growthpilot-demo-01	SUCCESS	192.0.2.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64)	{"orgName": "Acme Digital Global"}	2026-01-01 00:00:00
5dddb2c8-52c0-46a0-b89e-987de9c4b8e9	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 09:54:09.385
58ae8d4e-1497-4d57-a450-bb0af12f22a1	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 09:54:09.52
021f43d0-fcad-4baa-a2e1-ab0a463a07e3	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 09:54:09.613
7227b7ad-6576-4835-9807-7a43b8e06fcd	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	2628e628-f1cc-4bda-afc9-361ba19a60b9	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 09:54:09.738
40ba22cb-67e8-42a0-8a62-5d3b89e6266d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:10:04.365
4c4d8ee5-c009-48ca-a24a-0c4688590453	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:10:32.294
d4df55d9-4f6b-4f2a-a35c-9a2723caa2c4	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:10:55.368
39a2a284-52cd-4d64-a829-ffeac36be71a	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:14:56.038
2a98cd3e-8c67-428f-a497-d287c303acbf	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:15:37.603
bdef552b-d1bc-4dc0-be7d-1e0ed2885958	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:16:45.929
9ff32a70-d718-4248-bd54-3d0543d1e5ac	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	28d2c649-c970-406c-94be-ab5c427c8025	SUCCESS	\N	\N	{"jobId": "crawl:site-acme-cloud:28d2c649-c970-406c-94be-ab5c427c8025", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 10:16:46.104
3e87a608-646b-49bf-911e-57db23fb1e26	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:16:51.127
3fe5aed9-a513-4142-907e-eb661a3fe4a7	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	b3a3c9f6-b3ab-41f5-a991-705abfbd6d5b	SUCCESS	\N	\N	{"jobId": "crawl:site-acme-cloud:b3a3c9f6-b3ab-41f5-a991-705abfbd6d5b", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 10:16:51.395
67c9c350-8f11-477d-9733-c3a3a055ebb9	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:16:51.45
7a9af419-6c96-462a-8e07-0b9b46fe672f	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 10:16:51.594
e155d094-052a-4001-85b8-3d0804085cbd	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:16:51.697
031f1862-68eb-44ca-8c11-6af31f0e066d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:16:51.821
d6d09c67-87f5-4b31-8543-d7d6558bc6c5	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	6a582607-2eb7-4ae7-8914-703c8842f5af	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 10:16:51.901
ae5a0c8c-7d62-4dfc-94b4-1ce8ee98cd80	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:18:47.698
83fca9db-9943-4ba3-96cd-f9b9a171e2ae	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:25:22.38
7a013a37-c6c6-4c1e-9555-4955efb85848	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:26:06.903
55f219eb-5a10-490d-91f3-15b1ec6f2727	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	78197567-a47a-43a3-8046-f9c761a43f14	SUCCESS	\N	\N	{"jobId": "crawl:site-acme-cloud:78197567-a47a-43a3-8046-f9c761a43f14", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 10:26:06.995
40f0eadb-7744-4470-be25-95b09e7b0429	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:27:57.956
82acbdce-2569-45f2-a696-db7d8352ccb0	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	acdcfe00-4ce9-419f-8980-62b876a41294	SUCCESS	\N	\N	{"jobId": "crawl:site-acme-cloud:acdcfe00-4ce9-419f-8980-62b876a41294", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 10:27:58.071
c7712354-5836-457f-ab63-b6eef2eedf3f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:29:04.803
d20f6e35-e41a-4b72-9613-fd391fc4c766	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:29:13.996
d246d6cb-eb66-4fa3-a135-01ffeef1e555	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:29:24.167
7789f7e9-df8f-4a33-aec1-35658e278618	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:30:26.285
46dd9e7a-1d96-426c-b0d8-bfceff82783a	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:30:39.223
5408ca9a-7ecd-4e6c-991d-261a7210cc4d	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	c4f5a0cc-1b82-484c-91ea-be2d2690f222	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_c4f5a0cc-1b82-484c-91ea-be2d2690f222", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 10:30:39.402
3609aa0c-4c0b-4fbe-8d6b-d0cf0000d783	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:31:16.308
7a44137f-e4c1-47dd-81e7-e5bcadb4f82a	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	f018299e-a530-4e6a-ae78-4c83b27d1fbc	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_f018299e-a530-4e6a-ae78-4c83b27d1fbc", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 10:31:16.477
4edeabc2-bd0e-4b9d-af28-1b72cb1b128b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:31:28.458
6c97bc8a-d2e4-407f-b465-140c79e4d6d0	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	452b7ab0-a33d-426d-8409-43dd30917be9	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_452b7ab0-a33d-426d-8409-43dd30917be9", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 10:31:28.644
0573ebf3-6f8c-452a-8a79-f1a06e6c5cc0	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:31:28.703
da1d576c-d97a-4d1c-b395-519c41000d7f	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 10:31:28.832
e8c40a0e-9f41-4351-91e5-89a8121c2f49	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:31:28.917
2de6ad25-7d45-4bb4-b5b5-a3bfc5f8bf38	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:31:29.016
6fad0680-e177-43d4-a553-9276bc63e81f	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	e75a5441-d64d-407b-80a5-46f968cb1c67	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 10:31:29.048
316317c7-4310-4928-8d9a-96fced986668	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:32:09.787
fcddda1a-d7ea-4dde-8c56-77489589a299	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 10:32:09.915
f5cc01b1-f8b1-4ef1-9acf-26f9df1733fb	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:32:10.012
e67642ea-6625-49f1-b2cc-2c00c54439a0	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:32:10.114
4b530646-a2b4-4318-8ce7-afa8616fdb85	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	174b4960-5cba-4f9a-abad-7cd1afa69471	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 10:32:10.144
2e9aeeae-a2a5-4a7d-8aa4-d6f61ca7c976	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:32:48.386
c7bb7bb2-eab2-45aa-b364-28c8f566068a	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 10:32:48.547
4781492e-c801-4466-ad2f-e7c81cd1e579	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:32:48.64
143216c2-990b-4519-a88c-3ac354ce3bc8	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:32:48.882
8c1db390-b866-44ec-ba83-22809e34039f	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	00809460-8c8a-4bf1-b3c8-679303c1ed1b	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 10:32:48.919
8bf1cf9a-265b-4dbd-92ae-a77a100c5c2d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 10:33:04.908
17d7663b-aa98-4ee4-aaaf-d0496381ebe5	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	a8ad4327-83d2-4d6a-a934-e3313c757b61	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_a8ad4327-83d2-4d6a-a934-e3313c757b61", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 10:33:05.137
5ef6fd7a-3abe-42d2-a495-6ce27d3169e2	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:08:57.142
2a4e61f3-671b-4495-a10c-bccbda2f69b3	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	ed8ab356-afe6-4a77-8f7b-2aebba3991de	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_ed8ab356-afe6-4a77-8f7b-2aebba3991de", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 11:08:57.354
56bc27da-b11f-4a51-953b-72e08576ee0f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:09:52.77
02168549-cc48-430d-b86e-d6cca9074678	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 11:09:52.901
0cbd1c52-57d8-4288-a55b-2b3403ef6940	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:09:52.981
26df1539-6467-4e80-a94b-a17af5b2a76a	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:09:53.081
f955a619-550b-4283-a598-8e10d3f0892b	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	b8b8b085-8fdf-4f78-92fa-c9cb22a2b0d4	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 11:09:53.111
e1e5fd3b-e5c6-40e5-af87-a7154a1d44ce	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:10:15.959
ee20d74d-630c-4577-a54d-d4c2829cc54e	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	fd330554-771f-4029-8543-376870cf99f7	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_fd330554-771f-4029-8543-376870cf99f7", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 11:10:16.112
6fcb5109-f741-4404-b09d-8e1312cc4eeb	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:25:38.332
820ebffb-870e-4e9f-aef7-230e590db5e5	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:25:43.632
d6670c0f-3ded-4072-90c0-e86f59dff756	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:25:50.184
b2b717ed-7c2b-410c-808c-ca8b9e732c1d	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	47659f26-ba89-4da4-9b4f-482e3d8fbdfe	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_47659f26-ba89-4da4-9b4f-482e3d8fbdfe", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 11:25:50.235
4b3050ea-9e3b-45c4-b702-43f501fe7b73	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:26:02.688
a51fc278-a820-4dca-b2e3-04b1bd554f25	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:26:09.666
d2f34858-782a-4b0c-a416-3812df1a825e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:34:38.328
e56e6562-f864-438d-bced-8aa6d0f1c1f4	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 11:34:38.469
8ca85472-f8c9-4ea7-baca-5101ca9e5ddc	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:34:38.548
09a8f886-4276-4e4b-99f9-301512a1078b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:34:38.639
54475916-4294-4928-a12e-74f4157b1714	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	043ff8a1-3c29-4609-b33c-a89b15dab036	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 11:34:38.668
64acdee1-9cf1-4bc3-bb71-784de4db042e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:35:02.005
58bf99d2-c87d-4833-9611-615f2380b5e1	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	401cc41f-6da9-43bd-819e-7440b9a0f525	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_401cc41f-6da9-43bd-819e-7440b9a0f525", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 11:35:02.177
50fe63e7-28a2-4882-b5a5-aa3c3ea9791f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:39:46.028
23092c88-3ef6-4630-bdd1-aaae310cc4f4	org-growthpilot-demo-01	\N	WEBSITE_CREATED	WEBSITE	d0a5a7b8-a8b8-45c5-8309-ed323b208702	SUCCESS	\N	\N	{"domain": "tech-audit-test.com"}	2026-11-12 11:39:46.096
08f4227a-9862-4ef3-b6ec-52f2f3e862f8	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:40:37.086
8c1fe96a-96a3-4191-837d-032a528b5a4d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:40:37.202
46189ad4-f131-4e63-aa92-fcb6c32778db	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:40:37.987
492639a0-6802-4ed2-9a42-3484f472ccfd	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:40:38.109
0e5d8728-2ac3-43e2-977b-72443bd352dd	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:40:38.13
64970f9d-e2a8-4375-a02a-d7e8401cbc96	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:30:57.684
a39ae80e-2abe-47b1-9b8c-28a379e5f74e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:42:08.46
e993fec4-6deb-44e6-9962-891f7604a468	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:51:20.728
217b5418-7899-42e6-870d-8918a38a1a42	org-growthpilot-demo-01	\N	TASK_CREATED_FROM_SEO_ISSUE	TASK	6cec9016-9282-4c18-b1d0-0d3de6bbc0b3	SUCCESS	\N	\N	{"issueId": "issue-01"}	2026-11-12 11:51:52.191
1be06f28-be65-4dfc-b55a-e60b98f7ecb9	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:57:20.376
37a76494-8699-427b-994f-929bf44c2fb2	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:57:26.445
7c382902-e3cc-4368-a365-382acb4e77f0	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:57:32.532
73ec4db4-e425-440b-8ad3-a32e4a825d2c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:57:42.477
ef9bb838-c508-49b2-8371-12d85bf5b44b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:58:31.617
5b1b9912-2ec4-4b25-8a3e-db2eaba66c2a	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	26f0b3c2-e633-4283-bd38-3a2ad5f4d881	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_26f0b3c2-e633-4283-bd38-3a2ad5f4d881", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-12 11:58:31.644
5f15683a-8fa3-4337-975c-38772bdd7800	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:58:51.516
51908569-4c7a-4d5c-bea8-1e5587984219	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 11:59:13.274
970741ed-0611-4d31-b0f8-41b8485d7ad6	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 12:51:58.167
fa06296f-c2aa-414b-a74e-893177e029e8	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 12:51:58.299
0b7fc5c7-e3e5-493a-9e89-e1e51f498b5b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 12:51:58.376
fb49c775-bf6c-49ec-a16b-6cbab33313cd	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 12:51:58.468
0607a370-069c-4b78-8443-af5a22d88f99	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	90ae26b1-9f20-4197-9185-9cff0ce81311	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 12:51:58.503
b8276304-3f0b-4cf8-8227-4b1ff0da97c5	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 12:52:46.716
c3954fe2-e427-42a9-bb0a-6aedb0b11055	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 12:52:46.857
2448757d-7bb1-4234-a1e8-7515378b2e9c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 12:52:46.948
369db558-56ad-44df-9553-ac7822986704	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 12:52:47.052
f3918382-166c-406b-88a5-079cc251ee19	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	23cbde66-efa0-4727-b787-3cd346149a59	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 12:52:47.083
e046c67b-2983-482a-9e1b-515e634d4944	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 12:53:23.487
aa489495-7c1b-471a-ac46-7f06e12e0b34	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 12:53:23.626
c13aef00-7c78-42dd-b39b-2af39058cb67	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 12:53:23.71
ca0a431e-e4d2-4237-81d1-5f88dbec3afd	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 12:53:23.804
cf59474d-c118-4c64-991c-1bebe87eef27	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	59291dcf-103d-4570-85f6-0f6bdbfb7bf3	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 12:53:23.83
6d0e4c20-d412-46ea-b928-4688a9c83763	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 12:53:30.484
8b3e908a-dca8-4071-b204-dbc0883f0660	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:47:03.789
292efc62-6e20-4a1a-911b-0f0439e66f5e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 12:55:23.513
aefa27ad-8f19-4254-b7d1-edec56f3a39e	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	65a3f0a6-4032-4849-ab3c-f76614a53239	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_65a3f0a6-4032-4849-ab3c-f76614a53239", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-12 12:55:23.703
827db7ff-0d69-40e2-8959-2b6ae726a1fd	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:14:59.025
1db93300-3480-40f7-813a-aec8dc39f774	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 13:14:59.143
a408147c-5000-48bc-bccd-6abc3c464ae8	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:14:59.221
50a6a693-c56b-4001-b2b3-cd0a4925a408	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:14:59.31
050a9b8e-02b6-4f83-8604-6c20cf0e7169	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	5ad122fe-50c7-4d37-b32c-cd54c4c004f2	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 13:14:59.378
612824fd-c2c6-4f0d-9309-5e682541312c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:15:04.955
8db95ba1-f013-4b8c-932b-afe93c9ee88b	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	e36cc77d-562c-49eb-a925-1c8192839bb6	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_e36cc77d-562c-49eb-a925-1c8192839bb6", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-12 13:15:05.12
598b8351-df5f-4b6c-8e2b-3b4fca385777	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:16:44.49
fd0f5c9a-d882-46bb-8cc5-ebdeafeb9f78	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:17:12.472
fb9cf686-cb37-4b79-a5ad-09326a67c1f8	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-12 13:17:13.287
9021d4df-dbf7-4964-8e59-36aed2e9959a	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	SUCCESS	\N	\N	{"version": 2}	2026-11-12 13:17:13.306
98a7867d-7fa7-4869-a3d3-ef0f36cf0a08	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	SUCCESS	\N	\N	{"publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-12 13:17:13.313
68320cb2-654c-4898-9db8-140bc3785ec8	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:17:58.39
1b7ab9f5-5a24-465f-93a5-5401b255e07e	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 05:10:07.32
3b5ca390-3b9a-4526-a857-37a6c7af36dc	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	c0addf8f-ce0a-453e-86e3-a0aae293d920	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-12 13:17:59.187
51e3bd9c-b8a2-484f-a482-879b23dfc2d5	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	c0addf8f-ce0a-453e-86e3-a0aae293d920	SUCCESS	\N	\N	{"version": 2}	2026-11-12 13:17:59.21
b000930d-4274-4dd2-a606-356512e619a4	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	c0addf8f-ce0a-453e-86e3-a0aae293d920	SUCCESS	\N	\N	{"publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-12 13:17:59.218
ebd5e6ad-147e-4147-93b4-a8adcfb5d15d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:21:18.18
36366f15-c591-4cce-a568-dfc67f5aaa35	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:21:18.525
bdd6e8d8-0c2f-4f17-85bb-c81089b0e9ee	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 13:21:18.663
a0d92109-f298-40e1-8624-98e372670623	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:21:18.763
949ba4f5-d3d9-4b3b-8755-a1b575caf566	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:21:18.87
b0201148-09b1-4355-93ff-746e37d975c4	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	0813fdce-de85-4405-9756-2af8c3346012	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 13:21:19.061
20fbd2e5-64b4-42d6-be43-14d95cd64574	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	3f108b77-821e-4893-9e8c-44b9eb47bf0d	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-12 13:21:19.165
918998a6-55e1-4f65-9027-1f3cf5ac629d	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	3f108b77-821e-4893-9e8c-44b9eb47bf0d	SUCCESS	\N	\N	{"version": 2}	2026-11-12 13:21:19.189
2b08707f-78af-40c6-b612-01ffe1de07c3	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	3f108b77-821e-4893-9e8c-44b9eb47bf0d	SUCCESS	\N	\N	{"publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-12 13:21:19.204
cc9d5881-fdf7-4b8a-a60a-d8eb51396266	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:21:47.748
031855d1-f49b-4406-b752-76a252ac3e0f	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-12 13:21:48.581
a066ca75-3eaa-4c8e-a173-8b7999bf0912	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	SUCCESS	\N	\N	{"version": 2}	2026-11-12 13:21:48.601
657b1188-91ff-4cc7-b802-6d04f55ff6ec	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	SUCCESS	\N	\N	{"publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-12 13:21:48.61
b5421dc0-b688-4d46-982e-a99f6059fc5f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:23:23.488
418668f3-8c5f-4da9-97ca-2a9f6d289f0f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:47:14.585
907bf80b-ea96-4a3d-a8c6-52311276e01e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:47:32.21
911f812a-df7a-480a-8957-d882ea0c6878	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:47:59.948
30f3f86e-2c91-4250-ba5b-26d7db5876df	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	2b4de490-088e-496e-ac3a-0c53943e8d45	SUCCESS	\N	\N	{"jobId": "crawl_d0a5a7b8-a8b8-45c5-8309-ed323b208702_2b4de490-088e-496e-ac3a-0c53943e8d45", "queue": "crawler-queue", "websiteId": "d0a5a7b8-a8b8-45c5-8309-ed323b208702"}	2026-11-12 13:50:03.687
9aba1ae7-8da3-4553-9239-7b3371bb43c6	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	e7e21efa-6606-4f00-bf2c-ac1a7f84fa40	SUCCESS	\N	\N	{"jobId": "crawl_0849b9db-d0a3-48c9-8ff2-f6c98523981e_e7e21efa-6606-4f00-bf2c-ac1a7f84fa40", "queue": "crawler-queue", "websiteId": "0849b9db-d0a3-48c9-8ff2-f6c98523981e"}	2026-11-12 13:50:08.176
5aceb5e3-e0cd-4b44-b4f5-d223fab8d54f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:58:10.151
9f082be6-d2a8-4aef-a450-92df0f1cb7e0	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:58:10.906
207a6317-1ea2-4e5f-bfe8-2014d8135c01	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::1	node	{}	2026-11-12 13:58:10.923
ad9df96a-1a50-420a-aa12-c4b5593a3f31	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:58:36.031
c2fcbdb8-31e2-45ac-a46c-cfcb4b65dc8f	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-12 13:58:36.38
c24ca9a8-6896-4fd3-bce7-6b14378fc8d9	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:58:36.619
30b95310-ba73-4a53-aec7-e7e18443bd9c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:58:36.917
e3e7a4ba-31a9-42e0-b028-9a87c121b0e7	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	9f6318f7-9e0e-4b93-b12d-5401359f8749	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 13:58:37.135
0618ce80-fb55-411b-baae-47eeb3977df6	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-12 13:58:45.321
abbe61ce-0175-46f9-b002-3dfaa4a9e3a9	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	c26f1ca7-e8eb-465e-becb-813d46709601	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-12 14:00:02.553
efb6a48b-474c-47f7-aa0e-b46872e28956	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	c26f1ca7-e8eb-465e-becb-813d46709601	SUCCESS	\N	\N	{"version": 2}	2026-11-12 14:00:02.579
000bb7a4-c969-4359-8ee6-8612e7fc5083	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	c26f1ca7-e8eb-465e-becb-813d46709601	SUCCESS	\N	\N	{"publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-12 14:00:02.595
b118f2f2-c80c-4114-a27e-395a25a0b9f6	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:09:59.908
014a1ca6-48d1-4f89-824d-5dda3e22b8da	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:09:59.999
69d38e40-4c30-4ee4-a7fd-597ad94bf6eb	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:10:00.106
8fef94aa-63a2-4dbf-a756-9dba558d2b8d	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::1	node	{}	2026-11-13 05:10:00.126
d1112267-1b2c-48be-aacb-aab119619d2e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:10:07.192
a80b5958-aba5-4240-b39e-f02367b0ff8d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:46:35.202
ee8d73dd-cc45-4696-b904-f17fe79097b3	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	39a75d48-f31e-4675-afc7-6fe57acb2354	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794548795340"}	2026-11-13 05:46:35.356
eae9a1af-0a62-4255-9ca2-930f047f9844	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	39a75d48-f31e-4675-afc7-6fe57acb2354	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794548795340 - Version 2", "version": 2}	2026-11-13 05:46:35.43
5c53c9fe-73e6-4fb5-ab95-3b828a783db8	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	39a75d48-f31e-4675-afc7-6fe57acb2354	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-13T05:46:45.490Z"}	2026-11-13 05:46:35.511
dfc2f05f-f246-48b4-8323-245d6f91e564	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:47:05.261
9cee2199-e922-4d76-963f-45cec56c7e52	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	677de2dd-1a35-4634-8c2a-f91761d9c92a	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794548825375"}	2026-11-13 05:47:05.383
60bc3024-1f9b-408f-9605-c1c23e7ba255	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	677de2dd-1a35-4634-8c2a-f91761d9c92a	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794548825375 - Version 2", "version": 2}	2026-11-13 05:47:05.438
f2e7b76e-87fd-4f9f-a586-12ea2ef36187	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	677de2dd-1a35-4634-8c2a-f91761d9c92a	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-13T05:47:15.455Z"}	2026-11-13 05:47:05.469
4cc6bcb3-7e37-4e7c-bbdd-84bfeeb379ce	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:47:58.894
1af945ea-437e-4663-b24a-443892142969	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	8a40d939-6b19-4f0f-b3c6-d863d3f69098	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794548879013"}	2026-11-13 05:47:59.024
f4d07038-b385-4204-8d21-fbdca40c95c8	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	8a40d939-6b19-4f0f-b3c6-d863d3f69098	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794548879013 - Version 2", "version": 2}	2026-11-13 05:47:59.084
b749b7d8-5262-4176-b5b2-910cb3cb8991	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	8a40d939-6b19-4f0f-b3c6-d863d3f69098	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-13T05:48:09.237Z"}	2026-11-13 05:47:59.253
3ec59635-7e88-4f67-ac07-db89d67f5cd7	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:51:37.402
5a2cd11f-3d4a-4119-8e8b-1db2969b6719	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	92252fa3-51d3-4e98-97f1-a3189d3221d6	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794549097747"}	2026-11-13 05:51:37.776
8ba22470-242e-4610-bf22-3fd5d69a4e04	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	92252fa3-51d3-4e98-97f1-a3189d3221d6	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794549097747 - Version 2", "version": 2}	2026-11-13 05:51:37.908
d660e2bd-cd82-41f2-a3d2-86104b81fa7c	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	92252fa3-51d3-4e98-97f1-a3189d3221d6	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-13T05:51:47.992Z"}	2026-11-13 05:51:38.026
3ff37774-4aa6-4850-b599-fd39b4c31eab	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:54:56.012
7a7231a6-2932-4c8d-a90d-4b17d855c66d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:55:41.366
316ab412-9004-48a1-857b-5eecfd93234a	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:56:22.023
3140e174-c0a7-473d-a2dd-9ca2769c670c	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	ae85b05a-473a-4dfb-b89b-d34796e01c86	SUCCESS	\N	\N	{"title": "Test Item From CLI 1794549382029"}	2026-11-13 05:56:22.04
eed70f29-22e0-4194-a03d-dcc5da3664fb	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:56:46.913
df95bc31-46e3-42cc-b5ca-50dd32116652	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	a6cdb285-34a3-4a7a-b6ab-160d3272fd94	SUCCESS	\N	\N	{"title": "Scheduled Publish Audit Item"}	2026-11-13 05:56:47.01
7c6d78de-e2f0-493f-ba59-5e3b4233dc51	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	83e2ad6a-e670-44ba-b3d1-756851ce4056	SUCCESS	\N	\N	{"title": "Draft Rejection Audit Item"}	2026-11-13 05:56:52.585
501a2c81-82aa-43dd-babf-4b6ed9d445c2	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	447ced83-8aeb-41a6-8d8d-3f5875b5469e	SUCCESS	\N	\N	{"title": "Reschedule Replace Audit Item"}	2026-11-13 05:56:55.117
dad9fd1b-141a-4646-8ec0-dbd2a734af67	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	d61a87e5-3826-4d7c-bcf0-62c3262e15f5	SUCCESS	\N	\N	{"title": "Snapshot Base Title"}	2026-11-13 05:56:55.145
257e349f-769f-4190-87ae-be50fe2fe6ed	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:57:30.756
d076a97f-f583-411d-99fd-b68cea89c895	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 05:57:30.884
ec2d5e84-9889-400f-8a82-02dc8f8ff622	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:57:30.967
87e50139-e7a8-42d0-8165-c333d37da894	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:57:31.054
51f2bebf-c5f6-46e2-b8c1-ae9e3e7c06c9	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	fc1aedee-babb-4669-bdc8-2124e998f72f	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 05:57:31.126
02a633bd-e0ec-45dd-bc88-b7c435fe4468	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:57:37.441
b22539a6-6310-4220-9ca1-86ff69ca8d75	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	bdb0544e-fe9e-4c40-9575-408cc70eefaa	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_bdb0544e-fe9e-4c40-9575-408cc70eefaa", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 05:57:37.607
98a7ed85-7331-4503-9801-e185d504432f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 05:58:19.589
fb02f64b-03ce-4334-afa3-3e063120d987	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 05:58:20.466
871495e0-5343-4c09-ab93-77942232a370	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T05:58:20.399Z"}	2026-11-13 05:58:20.487
a1ba2853-3a0a-4ba7-9a51-fc6cd335c7c3	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	SUCCESS	\N	\N	{"publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 05:58:20.497
f960d4be-ce5b-42e9-9b0d-e802af5b190a	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:11:48.412
7622799a-c3a5-462a-865d-b7b820018206	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	b263235f-f423-48f5-8795-2972c012a38a	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 06:11:49.273
341f00a9-1af1-4477-af94-93316b2bc103	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	b263235f-f423-48f5-8795-2972c012a38a	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T06:11:49.205Z"}	2026-11-13 06:11:49.294
f2d104c6-deb9-49b3-8988-6a9ab80cd543	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	9f5ebb21-aec9-4f5a-b778-73bc20ec4cb1	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 06:11:49.308
dc97891c-7304-4798-9f55-6e835239ce88	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	b263235f-f423-48f5-8795-2972c012a38a	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 06:11:49.317
9d814f3b-f507-4d07-b0b1-e210a09bb39c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:13:23.872
c6c20484-6ecc-42e8-9c2d-f8de73fd9c29	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	67f7fabc-c076-499a-8d7a-6c5279116e39	SUCCESS	\N	\N	{"title": "OCC Concurrency Target Article"}	2026-11-13 06:13:24.018
ab0f583f-f07f-484d-bd07-5a5607fc5d07	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:13:49.378
c74c90ab-68ea-49ba-b249-d3f4a1917f3e	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	d8640bf5-71dd-4641-81b2-0aa8853eafff	SUCCESS	\N	\N	{"title": "OCC Concurrency Target Article"}	2026-11-13 06:13:49.504
01f71622-5c60-4c79-b141-361e8df4c361	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	6be2963a-520f-43da-90b2-dcb863cc82ee	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://example.com/blog/immediate-worker"}	2026-11-13 06:13:50.168
d3b287d5-f372-4baf-8462-5443ce185b31	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:14:01.146
0e3d35f5-1eea-4b50-a222-3f47cf808f51	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 06:14:01.263
a4119ff4-c6a8-4dc0-b96c-32486ffde40c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:14:01.344
59404bc3-5e51-455b-aae6-cef19cbbf8a7	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:14:01.434
7537d9b8-45d7-47e8-821c-96df746d257a	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	7a59e924-e455-4baf-8165-5ad0797b97b6	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 06:14:01.505
a36867fc-0e9d-4d69-9e7c-a8ad510f5020	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:14:07.629
8363af5e-cfac-4917-8b02-df705fab186c	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	bf708cff-29bd-4d68-a231-45458c4604dc	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_bf708cff-29bd-4d68-a231-45458c4604dc", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 06:14:07.803
3329c6c3-0aa5-4077-bb0e-ce97ab868a22	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:14:22.806
d60ac66b-e95e-4b7e-bf7a-64a8a2549e3f	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	87103be8-6b87-43f9-be97-189eeaf24a21	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794550471064 - Version 2", "version": 2}	2026-11-13 06:14:31.192
c002777a-e9d3-4ed5-8343-451eeca6db74	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	87103be8-6b87-43f9-be97-189eeaf24a21	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-13T06:14:41.223Z"}	2026-11-13 06:14:31.246
adcb95cf-6a97-47f0-9145-525058c05026	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:23:54.216
15623014-ed53-419d-be0c-c1a81480c598	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 06:23:54.338
8869d30a-62b0-4188-a71b-f784090e1ea4	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:23:54.421
c922a7be-fccd-4401-a0e2-d5aae94295b1	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:23:54.514
7dc0de79-5d77-4ca2-bb54-1d66b5e23d2c	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	15ea476a-aa51-4e90-8d31-9f6aa2a6856a	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 06:23:54.589
51b5cdf8-9724-4c71-9d0b-7b5b52ca7dea	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:24:01.223
8c021e83-8c20-4740-bf44-93a13de8afb0	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	1ad6a9da-bf44-4c19-be0a-c088d56e666c	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_1ad6a9da-bf44-4c19-be0a-c088d56e666c", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 06:24:01.413
df6e4b71-0cd4-44a0-a28b-591e82bd3964	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:24:17.704
aabb66a3-9ff1-48ae-8567-214f0ac4bb41	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	556a5e3f-698d-41b2-8343-7751d70e696b	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 06:24:18.568
f4e1c1bf-95c3-4694-a2b3-b7380e2b2603	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	556a5e3f-698d-41b2-8343-7751d70e696b	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T06:24:18.497Z"}	2026-11-13 06:24:18.593
7d31c100-b8fb-4681-8c81-7ccc5b992098	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	e74aeda1-0d5d-422c-95d0-dcb36624ebba	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 06:24:18.61
7057da70-6366-442e-9124-1afa32f5b92d	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	556a5e3f-698d-41b2-8343-7751d70e696b	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 06:24:18.621
c5f3b17e-ed1e-4a43-9066-b78e7224cb9e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:24:23.708
a1ab891f-449f-419d-9d14-9b1b86894f97	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794551063820"}	2026-11-13 06:24:23.833
d16c1cd8-eb7a-45fa-8a20-9f50e43c904b	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794551063820 - Version 2", "version": 2}	2026-11-13 06:24:23.891
ac25758d-e10a-4a73-b3e7-f30471d92d92	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-13T06:24:33.911Z"}	2026-11-13 06:24:23.927
4128e29a-4771-4a13-9984-86e3a674d1ef	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 06:24:29.259
d932481b-f11c-4155-b3a9-b18522d4338f	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	9144b562-ad99-486e-8047-821f3ba15e33	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://example.com/blog/immediate-worker"}	2026-11-13 06:24:30.062
c4e456eb-03fa-4de9-9340-aa2ef3c57c2b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:08:27.927
f470edb0-8329-421c-aaf6-1e264dd5fb5c	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	18cb8052-788c-4a46-bc52-bd14d9aeabb9	SUCCESS	\N	\N	{"title": "Scheduled Publish Audit Item"}	2026-11-13 07:08:28.048
1af68068-466d-4501-a118-efc531d03c3b	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	784283be-a9d0-410d-a2b5-b4b1e0817962	SUCCESS	\N	\N	{"title": "Draft Rejection Audit Item"}	2026-11-13 07:08:33.632
5fecd2ae-e8ac-442e-8876-d71b42b28f9d	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	8daf00af-179a-4e7e-9c65-f82f6674de21	SUCCESS	\N	\N	{"title": "Reschedule Replace Audit Item"}	2026-11-13 07:08:36.161
a8d427d9-3d81-4023-906c-a9af48d45d84	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	90d1021d-ab92-4ad0-a9a5-e00ea02b8953	SUCCESS	\N	\N	{"title": "Snapshot Base Title"}	2026-11-13 07:08:36.187
55926973-4488-4a84-bc1a-7ff5f3d4f943	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:09:04.895
e486fee8-6ebf-4220-a29b-9a1db36794ee	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	87c1ba14-34dc-417f-bc87-bb21b26065dc	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_87c1ba14-34dc-417f-bc87-bb21b26065dc", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 07:09:05.098
eb8d5e46-0a60-4a0a-ac32-09575c3cf18b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:09:35.503
2892e10a-6913-44e2-b177-eb6cc595073a	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	400a5d90-6f37-489a-9a44-4373c92822ef	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 07:09:36.477
073b6697-f42c-4077-affd-fe4905acdd30	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	400a5d90-6f37-489a-9a44-4373c92822ef	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T07:09:36.399Z"}	2026-11-13 07:09:36.501
c983c9e8-55ef-4d6e-bb7f-99c3b30863a9	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	17ef62b1-06b2-4d42-8813-2294d40dd3f2	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 07:09:36.516
069e8d10-7fb0-4bd8-9f07-5e7f39923898	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	400a5d90-6f37-489a-9a44-4373c92822ef	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 07:09:36.526
438e0959-86f4-47e0-95c1-afe4d9fb25bb	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:09:43.97
cceabdf1-7414-48f6-a5ef-cc54d84f7338	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 07:09:44.096
9f86662c-7163-4c21-8e08-4705d10e0d10	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:09:44.182
f691ff85-0a53-4698-987d-b322556a5ccb	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:09:44.273
a89bcf79-8f47-43ad-b133-562a9208eca2	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	8adcab90-96d8-4e31-a2cf-580f8cb28266	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 07:09:44.352
760683bd-ab37-4288-b8b1-5ad6613caaec	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:09:52.13
84a0d7f1-0ea1-499f-b490-05293f6fd66c	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	a8e49ac7-97ed-4ccb-8778-d80957e17d0b	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_a8e49ac7-97ed-4ccb-8778-d80957e17d0b", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 07:09:52.348
79a29c94-a2ff-4ac5-9d58-0e8cdff4e5f6	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:27:39.416
625a94f6-3c88-436a-8255-82e1c935165f	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 07:27:39.536
c5829871-50c8-4180-8f41-68a2a69c2691	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:27:39.615
f122de02-d8f1-4704-a73e-41d58d37f7ce	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:27:39.703
2932325c-22c9-4f82-b60c-ecb44708f855	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	5f291774-b5ae-4104-9af8-9d4b0849a3a4	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 07:27:39.78
210ead5c-6fed-4a42-be83-ed8a43409e2b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:27:45.486
58b533e9-d1c7-4398-a00a-98193d086ef3	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	21ee1b2a-b0c1-439f-91cd-7f11de3311bd	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_21ee1b2a-b0c1-439f-91cd-7f11de3311bd", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 07:27:45.671
5a839d6f-b4ed-4e38-884e-0af10f258aaa	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:27:53.998
8a9728fb-f12b-428d-94c8-8c02b0902501	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	caaeec7d-40f3-4a0f-9b19-ca5980f91982	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 07:27:54.831
c514eb89-a278-4ae3-853f-6efa228de564	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	caaeec7d-40f3-4a0f-9b19-ca5980f91982	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T07:27:54.765Z"}	2026-11-13 07:27:54.855
fc8cf47b-b7fb-4821-97cd-e0a14f925189	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	b990fcaf-d42c-4b23-bd5a-06ed880ead0e	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 07:27:54.869
557d3f26-b4fb-4baa-adfb-8591e0921993	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	caaeec7d-40f3-4a0f-9b19-ca5980f91982	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 07:27:54.878
d4975b12-c008-49f6-985d-0f2100a6b438	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	6dd256c6-6aa2-47d4-9362-1e0302902435	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 09:35:05.393
f6daa2a9-0649-4c65-a373-14f5cd070225	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:28:09.237
69eb1d2d-d426-4f07-af49-a7d55b1a3cd2	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	6a4e68c7-5148-4124-9f36-5b8849645d42	SUCCESS	\N	\N	{"title": "Scheduled Publish Audit Item"}	2026-11-13 07:28:09.345
bbd4a2d4-ac1e-420d-829d-dab273582346	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	d73abda4-a31a-4f6a-94db-204c697a932c	SUCCESS	\N	\N	{"title": "Draft Rejection Audit Item"}	2026-11-13 07:28:14.917
bce265a8-c7ba-41a9-b602-4a6d295f6553	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	a093e9e5-2830-4cf5-9d20-0eab9f0548d3	SUCCESS	\N	\N	{"title": "Reschedule Replace Audit Item"}	2026-11-13 07:28:17.44
5c62c6ff-5f9c-4651-aeac-9dc629893e3a	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 10:18:39.62
1ab88ea8-732d-4fb1-9097-d3396f5b1036	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	c153485f-443f-4a15-8dbb-62ba1cff3137	SUCCESS	\N	\N	{"title": "Snapshot Base Title"}	2026-11-13 07:28:17.468
4231f7f9-021e-4c4d-b725-178898f3f4a6	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:33:20.621
7ba50547-7ee2-4505-9e98-d5a6797daa58	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 07:33:20.734
302fa3ba-67a3-44fe-94ee-0b2f8fa1f54f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:33:20.812
b51b2dfb-35e1-4e6b-96e4-51def20e6537	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:33:20.9
a78e0cd4-2c69-4a3b-8e02-5a6be649eb21	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	6c64361c-9b01-4da3-a68c-5611424f83da	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 07:33:20.973
11b87d83-062c-4c4c-a034-2840b112394b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:33:27.155
1f5d9874-ed3c-41f9-a83f-eb888dab06cd	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	f6acae37-4726-44f5-a991-f547996307a9	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_f6acae37-4726-44f5-a991-f547996307a9", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 07:33:27.353
ad7c4425-76ec-4f54-9f45-ced09a99eb98	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:33:34.309
132ad32a-aa5e-4281-a0f8-38e5da55b62a	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	badb79fd-fe30-4149-af54-c44d974d6bae	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 07:33:35.164
a3c27815-7caa-42e7-8ecc-76987b7b7576	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	badb79fd-fe30-4149-af54-c44d974d6bae	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T07:33:35.097Z"}	2026-11-13 07:33:35.185
0f908bb8-95b1-4998-b719-927ac810df39	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	5b81892b-c4de-471f-8a80-cf5352973fb7	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 07:33:35.198
bd642b67-775f-4386-81c4-175df41044a7	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	badb79fd-fe30-4149-af54-c44d974d6bae	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 07:33:35.207
6c8c1255-a319-4b0a-aa5f-e917b1add262	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:34:02.684
bf1f8043-8560-4107-8f29-072b68074fa6	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	31f3d1d5-09a8-4c87-a0b1-c6e85262170f	SUCCESS	\N	\N	{"title": "Scheduled Publish Audit Item"}	2026-11-13 07:34:02.893
a6e54c9c-a05b-4c00-a704-dc73c71be165	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	b1c69f29-e164-4b65-9048-a16f6adf62a0	SUCCESS	\N	\N	{"title": "Draft Rejection Audit Item"}	2026-11-13 07:34:08.585
fb59cc69-6694-4c96-987a-3fc7cd7f386a	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	e0d54ba0-109b-478d-b3d7-5a3a79fde46a	SUCCESS	\N	\N	{"title": "Reschedule Replace Audit Item"}	2026-11-13 07:34:11.124
44856139-1c42-4e3f-aade-f3e9122b9c5a	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	e8291e8a-4b4d-4828-979e-573b6a62f596	SUCCESS	\N	\N	{"title": "Snapshot Base Title"}	2026-11-13 07:34:11.154
cdbf6c1a-8d29-49ca-9dc3-4c146211f6b0	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:54:06.518
7258d2f2-80d4-4321-898f-e7b9a0d06ca3	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:54:38.374
890b5bae-8eae-4c2e-a3c8-80a85f8f3051	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	55dd3731-4545-4170-8c63-7f0862a89b4e	SUCCESS	\N	\N	{"title": "Scheduled Publish Audit Item"}	2026-11-13 07:54:38.505
7e034fe5-5e7d-4c43-b222-066603a1a8e0	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	a2b8c30c-c3aa-49dd-887b-e06096910c76	SUCCESS	\N	\N	{"title": "Draft Rejection Audit Item"}	2026-11-13 07:54:44.086
5477599f-aaf6-4953-b025-301bd783997e	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	d534da64-6d70-48e5-9d23-ec607c98acd2	SUCCESS	\N	\N	{"title": "Reschedule Replace Audit Item"}	2026-11-13 07:54:46.61
4e9d79d3-a9fd-432e-bf89-d12a9fddcfb5	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	acda6dae-f676-4071-80d9-ec061f65014d	SUCCESS	\N	\N	{"title": "Snapshot Base Title"}	2026-11-13 07:54:46.637
22e5af2c-c26f-4eec-9a30-8c68adc44a44	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:55:06.201
7be7d424-77af-4f37-ad6a-827e02b73213	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 07:55:07.161
ffd076fe-d25e-41f0-bc4b-4452245cdf81	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T07:55:07.101Z"}	2026-11-13 07:55:07.18
4cf09bb2-56e8-494d-8555-86fef3852a73	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	d3e28286-97d9-42d3-b01b-7f50eb40b9bb	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 07:55:07.191
ef01699e-7f3c-42e1-a95e-28937feaa82a	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 07:55:07.2
01651d81-a156-42fa-b370-ee4c4c5687ab	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 07:55:13.783
2ceb8afb-812a-4622-9e23-15926e3c9784	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	57bf04f8-7df3-46f8-9e5c-3d125926cf9c	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_57bf04f8-7df3-46f8-9e5c-3d125926cf9c", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 07:55:13.987
79aa5ef5-c7cd-412f-8c77-2a845e933849	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 08:51:49.32
af685d59-6a73-467b-a344-695f12ce930e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 08:56:27.9
93866000-fff2-4b1f-ba81-6489ad3aa05f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 09:23:21.545
410fd315-5eb1-43b8-9ca7-332c8939fb2f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 09:23:21.746
823c14dc-8e34-460e-8cd4-6877023dcb37	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 09:23:21.841
b3c8dca3-c84a-41f7-b968-4e850915a3e4	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	23880121-cf79-4a3b-80ce-79b5ada8c541	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 09:23:22.037
3be7d77c-fcce-43af-820a-28862de80bc8	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 09:26:04.937
e12af61f-3e75-4a74-923a-da4856b38bda	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	c145204d-5cb5-49d2-8f90-8a4a3d51ae3f	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_c145204d-5cb5-49d2-8f90-8a4a3d51ae3f", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 09:26:05.142
6e742131-8694-4c0f-ba20-361b46f94db7	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 09:26:40.417
c7ea18fc-7178-4f82-9502-b2bc85f726af	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	3dd1a52d-4666-41dd-971a-936b0ca63287	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 09:26:41.288
3e25f9aa-c64f-406e-bfad-883958b36ad3	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	3dd1a52d-4666-41dd-971a-936b0ca63287	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T09:26:41.221Z"}	2026-11-13 09:26:41.309
36436d49-98b7-422c-ac84-c8574cc447ae	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	a9b022a8-c4de-4a12-9139-7221ac58ee02	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 09:26:41.322
de9ecf57-e72f-4551-9056-d68aa5348304	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	3dd1a52d-4666-41dd-971a-936b0ca63287	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 09:26:41.333
80e1117f-d309-479f-86a7-3d0803966199	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 09:26:46.467
67c52d5e-09ac-471d-a668-9fc10cadb4ea	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	bf2424f7-d047-4252-a9ec-aa7ac14415f7	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_bf2424f7-d047-4252-a9ec-aa7ac14415f7", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 09:26:46.663
561b848a-9b7f-4d70-be44-179cdaf1d5de	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 09:34:45.718
547f8187-52f5-4dc1-b694-aa93991a883d	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 09:34:45.848
571e148f-8157-45e4-842b-21659a79ded0	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 09:34:45.928
7b0aa6e0-6f3f-4cd1-a69c-3d48dad5d62e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 09:34:46.021
57899241-98b0-4640-b79c-f8018dfd5095	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	dbe6553f-1974-48da-8d5e-246cd0f533c2	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 09:34:46.098
e486b7d7-50fd-46af-a05b-4f15c4e3b20e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 09:34:50.409
d8182a45-9bc1-4d2c-842e-be3638be1bbd	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	2fecb895-7b8e-4055-9759-6a9baa1b417b	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_2fecb895-7b8e-4055-9759-6a9baa1b417b", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 09:34:50.603
4a7b60c1-9d40-4341-a828-28c1879109fa	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 09:35:04.427
7216dbc5-7d76-4c2f-b8d0-4b01593552d7	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	6dd256c6-6aa2-47d4-9362-1e0302902435	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 09:35:05.347
96727746-ff93-4a13-bd79-fadae163f34b	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	6dd256c6-6aa2-47d4-9362-1e0302902435	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T09:35:05.266Z"}	2026-11-13 09:35:05.368
2e692a9c-b6a7-47c7-aa1b-a37c18796c70	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	aad86bf5-6a4f-4743-bcdd-ef11ad0e8f57	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 09:35:05.382
29d903bb-e153-4263-8ec3-78a9dc93303b	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	58e87181-7331-41e0-b80b-b668165859a8	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 09:57:28.33
fff1a6e1-8a74-4265-8ee6-af4adc9d4eb3	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	759cfa97-6a98-4284-a3a8-aff7973e0d91	SUCCESS	\N	\N	{"taskId": "d9ade706-f9aa-4539-8b89-59052a6594e1", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 09:57:28.343
8d7482c4-a723-4846-adc8-675b56fc90e6	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 2, "skippedCount": 0, "updatedCount": 0, "candidatesCount": 2}	2026-11-13 09:57:30.507
d1070f58-36e4-4951-bfe6-71578d1a17e9	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	948604a1-2588-4e58-ae91-5d089c9294f5	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 09:58:13.389
30c98501-a46c-45f0-8b0c-1401b277648f	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	f29d19a2-0ddf-415c-906c-fb9a9173b61a	SUCCESS	\N	\N	{"taskId": "af6ff9cb-8e45-44f7-b36f-424bace69794", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 09:58:13.405
4bd5ce21-b461-45dd-bd41-f735cf81128f	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	7c33113b-40ac-4536-94ea-c63889f8f88a	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 10:00:40.253
7fc2045f-3a07-42fa-9b74-e62d8445aa44	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	ef10a2a4-5306-4b37-8cb6-e1265e3f16ab	SUCCESS	\N	\N	{"taskId": "feac6ddd-b5e6-4814-a7e5-c33fb7709440", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 10:00:40.267
e53a6066-cc81-44f4-a39f-c675937620c9	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 2}	2026-11-13 10:00:42.649
e2e3d6cd-4b92-4882-805d-b9cccbb67339	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	7a975a0b-f054-430b-8c98-5f880666e13d	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 10:01:06.398
c3dff3b2-e488-412d-b864-b0bb3cc3a945	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	c9c990aa-fe0c-457e-8b82-4fe68fa18b14	SUCCESS	\N	\N	{"taskId": "b645e3e5-a79f-43e8-bba1-9f8b7aecc7f0", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 10:01:06.427
b72c4918-ac91-4054-800d-2471f61630f5	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 10:01:06.674
0786c633-6337-45b8-ae23-20eb5ee4f3aa	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	d5fe60ab-6b98-4259-afe9-c4a8d54a9998	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_d5fe60ab-6b98-4259-afe9-c4a8d54a9998", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 10:01:06.943
98921a80-6d0d-4f51-ada5-143b2db039fd	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	4a536275-3bc3-46e0-a14b-a85f67c79b65	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 10:02:26.927
9a7b9fa5-fb76-4119-8415-610aa8475314	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	ac8dfaee-3040-47b4-be8c-5c77367d9da2	SUCCESS	\N	\N	{"taskId": "ee7a3856-49b0-45ab-b1cf-c04e2b92679a", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 10:02:26.942
dc6be1a9-2cc9-42f5-9052-c090259e58aa	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	8e33fa5e-b329-48b6-b6ed-f0133c83d129	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 10:03:34.78
90f0a8d6-0d16-4ce0-8cd4-c155515b3431	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	ea6498d6-3208-4467-a7b9-c88e051760d1	SUCCESS	\N	\N	{"taskId": "6c466658-1b34-40ae-ab5a-3601ced981c4", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 10:03:34.795
d94a4da3-4ecc-4958-98df-fb0f0ac3b17e	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	12e070ab-af1d-4fa2-8c5a-0890a8de62cb	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 10:04:38.239
0b96f2e7-ec3e-4db6-be3c-e355a5e324ff	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	297be7fb-8f3f-45b0-871b-af23d08dc7bc	SUCCESS	\N	\N	{"taskId": "846910e5-f7ec-4fbe-803e-836d1f38f4f1", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 10:04:38.252
375acd21-ad7a-48f6-b919-a9638fe922bf	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	539cd193-8bec-4507-9b89-38e4f1441afa	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 10:07:44.523
70cee976-f06a-4249-9681-7f9e6f4aecac	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	339a3ac2-7f0d-4efa-a95d-5536d3ef831e	SUCCESS	\N	\N	{"taskId": "bd2c8e0b-ec95-4b55-aaf4-9b4051651e8d", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 10:07:44.536
61b0600a-aab8-4c9b-a599-da3a27efb5a2	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 2}	2026-11-13 10:07:46.798
6ce893b7-e1a3-4f2a-babd-cf7cd909d3c8	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 10:08:09.725
b9ae262e-a8ff-485c-be17-20a8fedf8f30	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	93d735c5-276b-4ac3-ba5c-0f8bca209672	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 10:08:10.63
76de1b3d-7936-4edc-910c-9302e6b8f645	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	93d735c5-276b-4ac3-ba5c-0f8bca209672	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T10:08:10.558Z"}	2026-11-13 10:08:10.652
a70f3cec-ff54-463c-9ca4-4796c3287539	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	a5144ced-dc03-4b01-8211-7b114ca31e87	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 10:08:10.667
47b09a63-cb60-4251-ab7a-2dc701652fc1	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	93d735c5-276b-4ac3-ba5c-0f8bca209672	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 10:08:10.677
58d510a3-954a-4de0-bc77-15882ec99b4b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 10:08:25.889
446ed132-6b1e-4ffa-bafc-07e938eaaff8	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	e3d028e8-146e-4f11-a78c-ded8e0718ed7	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_e3d028e8-146e-4f11-a78c-ded8e0718ed7", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 10:08:26.133
12f2f548-5921-44e3-aba9-b607a39366eb	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 10:08:32.003
e2f1616b-3a4a-4088-bf58-6b9361ab09ef	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 10:08:32.159
902fad4e-ed5a-4941-90ff-d1a526ad683c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 10:08:32.241
a30fd443-8e51-4b44-9b1c-a99faecf50c8	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 10:08:32.328
0f4b14c1-5427-4a60-b7b7-210819e6f591	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	e34ff6aa-9502-487c-b9ea-a72acd3247c0	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 10:08:32.369
2ca1706c-840d-4fb4-8bba-9d7cf29647ef	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 2}	2026-11-13 10:09:21.649
17276909-dd8b-4189-98bf-32d17e15c82b	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 2, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 4}	2026-11-13 10:09:25.699
af827324-9042-4a27-b9fc-8df641e3533f	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 2}	2026-11-13 10:09:27.864
1013abbb-fb5f-44f7-9ad9-7497a2ac8b79	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 2}	2026-11-13 10:09:50.405
b3c28a9f-36e8-4a96-8a76-99e0275cddaa	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 10:18:39.476
d601c867-c605-4999-b170-0355a2b22526	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 10:18:39.701
ac83e56a-7ca9-4c99-bfe1-1793a4cd14f9	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 10:18:39.789
e7deadf5-d029-431b-bcc7-6cdd4280166a	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	4322c781-3d55-4c33-ba87-f896f7989bc2	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 10:18:39.975
2bfcf349-c612-422d-8a85-2b1227e9cb38	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 10:18:46.228
7daf22f3-a347-42d2-9834-2d56936749ea	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	f3737407-6f86-4387-9494-0a68119890b8	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_f3737407-6f86-4387-9494-0a68119890b8", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 10:18:46.407
faa99a12-d0ba-4f02-b3ed-1fc6a450222c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 10:18:59.487
7143f28c-b8ac-4a3f-bbdf-5174555c3cc5	org-growthpilot-demo-01	\N	CONTENT_CHANGES_REQUESTED	CONTENT_ITEM	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	SUCCESS	\N	\N	{"feedback": "Please refine the introduction and clarify H2 hierarchy."}	2026-11-13 10:19:00.479
92a5bf2b-e34b-414e-ad67-3707594ad40d	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T10:19:00.406Z"}	2026-11-13 10:19:00.502
fd4efd6a-6865-4d62-81a0-3d76f36babcf	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	a683c05e-0a91-48f5-9f60-96668a375750	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 10:19:00.517
c2e69e3b-e869-4450-92b4-ea28883ff3c7	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 10:19:00.527
c93acc69-f75e-4976-adc8-806958ff7fe9	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	2092ce76-1322-4560-b7ac-0d3f47065a6c	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 10:19:17.084
3cf108fa-b457-4046-8925-c4baae38a9f4	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	365d86c5-78db-4932-a11b-5cba29c26ae0	SUCCESS	\N	\N	{"taskId": "05a243f8-57e1-412e-8baf-397e5f8bbee5", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 10:19:17.1
567eeb8b-b65d-4b74-8027-7d5c1e1412b8	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 1, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 3}	2026-11-13 10:19:19.835
6fcc7f90-e91b-4a73-827b-c73451d41fe3	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 2}	2026-11-13 10:19:20.452
cf526780-6c62-4f51-9d2b-e5f35852f01c	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	c23ba0d3-3c53-43ff-ac82-ab275cb6e2b2	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 10:31:46.982
ddcec924-c3a4-462d-bde8-539b2a27fc7d	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	ac69b8fe-dc17-48bf-89a9-bacd4537bbe5	SUCCESS	\N	\N	{"taskId": "2a0b2c49-b0df-48e4-8a7b-a54bf4f59950", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 10:31:46.999
d77b8a89-d20a-45b3-8c4e-4a3d311e6831	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 1, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 3}	2026-11-13 10:31:49.382
be487d37-da30-475b-bef9-89703c3846d8	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 1, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 3}	2026-11-13 10:31:49.888
b19d22b3-4425-4b9c-bcc3-97bcf985c40a	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	bce1c941-f6d1-492e-99eb-1cdafa9d0d2a	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794567210463.com"}	2026-11-13 10:53:30.476
936b6c2c-409e-4d15-ae6b-7143ef09c5c3	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:17:50.438
9ca584f8-6a7d-4f48-9a90-06ffbea08237	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	503b369a-e77f-4e98-a850-24a9ebbe7413	SUCCESS	\N	\N	{"domain": "rival-unique-1794567735377.com"}	2026-11-13 11:02:15.451
bf15ccc7-a511-42cc-9c71-5ddb36bb79d4	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	076fb05d-53db-4ed2-8e8a-ed258d78355f	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794567735452.com"}	2026-11-13 11:02:15.46
8dbb0923-b9db-4856-987e-616494e93546	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	076fb05d-53db-4ed2-8e8a-ed258d78355f	SUCCESS	\N	\N	{"domain": "rival-isolation-1794567735452.com"}	2026-11-13 11:02:15.476
ebfb1c8e-564b-492a-81a8-bd2bf3acab4f	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	0abcda49-8bb3-45f2-99ec-dbac7f210774	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794567735697.com"}	2026-11-13 11:02:15.713
3051377a-1aec-41e7-8c6e-66f66292b362	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	ef2116d1-bb06-4fcb-99cc-c0483c067352	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "2d604142-adba-491d-9a4b-904b058e7c16"}	2026-11-13 11:02:17.804
ee80aba3-047b-451b-aacb-c133ac0d60f7	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	0abcda49-8bb3-45f2-99ec-dbac7f210774	SUCCESS	\N	\N	{"domain": "rival-worker-1794567735697.com"}	2026-11-13 11:02:17.811
f3e2b379-4d5c-48a4-badb-38bd86257fe6	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	f9c9a0d8-c048-4dc0-b7d1-e90e21ed0635	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794567784095.com"}	2026-11-13 11:03:04.135
bf308ee0-f40f-489d-b102-ed90e416bb55	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	f9c9a0d8-c048-4dc0-b7d1-e90e21ed0635	SUCCESS	\N	\N	{"domain": "rival-unique-1794567784095.com"}	2026-11-13 11:03:04.147
e4e0546e-193b-4c69-aa38-8ad22f8e47ff	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	876a44b3-c5df-4651-b583-71a70b4436db	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794567784147.com"}	2026-11-13 11:03:04.153
126f4a6a-28a4-44cc-b9da-cf3a1f2f4dd2	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	876a44b3-c5df-4651-b583-71a70b4436db	SUCCESS	\N	\N	{"domain": "rival-isolation-1794567784147.com"}	2026-11-13 11:03:04.164
8001e628-acb1-4f92-9e8b-bdc0b1d3f747	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	941ec5de-722d-46ba-a41f-bab4b743d0f2	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794567784249.com"}	2026-11-13 11:03:04.261
42e3d009-71dc-4f86-b0a2-9e4886b9ff3c	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	770639cf-d1be-4390-9f5f-abffb710920e	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "4ae4313e-0cd6-4ad1-852f-2ed46dc57eec"}	2026-11-13 11:03:06.313
7dac2539-f644-431c-8667-cfd30583dcc6	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	941ec5de-722d-46ba-a41f-bab4b743d0f2	SUCCESS	\N	\N	{"domain": "rival-worker-1794567784249.com"}	2026-11-13 11:03:06.322
4a4cc490-9b2a-4a94-9c3b-1354696e0303	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	f12eb275-54e1-4cfa-8e7e-9b08c92618c6	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794567806057.com"}	2026-11-13 11:03:26.117
e5c88aa6-33c5-405d-8e58-2b6ac4bc4cef	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	f12eb275-54e1-4cfa-8e7e-9b08c92618c6	SUCCESS	\N	\N	{"domain": "rival-unique-1794567806057.com"}	2026-11-13 11:03:26.132
75096a2a-14d9-4475-b108-603386d74838	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	a80fa276-5a45-4a8b-ac38-8b6bb8f147aa	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794567806133.com"}	2026-11-13 11:03:26.142
bcbf3db1-eb15-4d4d-a04e-3e66697345a6	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	a80fa276-5a45-4a8b-ac38-8b6bb8f147aa	SUCCESS	\N	\N	{"domain": "rival-isolation-1794567806133.com"}	2026-11-13 11:03:26.162
754d9c46-d9bd-4f2e-ae00-959199992e4b	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	8266172b-b30a-464b-bfaf-5f1053babb1c	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794568670567"}	2026-11-13 11:17:50.579
b9fb932a-cb65-493f-aff1-b036fda2f1d2	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 1, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 3}	2026-11-13 11:18:14.273
e6541da8-0389-451c-9b44-0e2427ba6cc8	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	f87452db-5271-4d50-bda9-3a545a6c15fb	SUCCESS	\N	\N	{"title": "Scheduled Publish Audit Item"}	2026-11-13 11:18:57.559
3cfc3062-984b-4b29-b568-26e4510e30c9	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	75442eb9-d37a-4c4f-ad3d-473519999bb4	SUCCESS	\N	\N	{"title": "Draft Rejection Audit Item"}	2026-11-13 11:19:03.135
b661785a-1ab6-4e56-b5d8-e37e400be6fd	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 1, "skippedCount": 0, "updatedCount": 3, "candidatesCount": 4}	2026-11-13 11:03:30.102
da0b21df-40d9-440e-9358-4e3c32e99454	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	81968698-a9ff-4185-86ca-b265a67a5646	SUCCESS	\N	\N	{"taskId": "4b494e07-9e15-453f-a457-43c999b07ce8", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 11:04:37.181
0af5a5ef-5aeb-4c55-b9fb-b07f89c53103	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 2}	2026-11-13 11:04:39.703
f6cc2267-1520-4e71-a430-b8b191ba5831	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	81700622-8388-48c5-9eda-60965a4fdee3	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794567891738.com"}	2026-11-13 11:04:51.786
b38345d4-7fae-465f-9410-fc2dd304b091	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	81700622-8388-48c5-9eda-60965a4fdee3	SUCCESS	\N	\N	{"domain": "rival-unique-1794567891738.com"}	2026-11-13 11:04:51.806
10208c18-ace5-46d4-b370-a9c83ca5831f	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	85295153-2246-4123-bd38-ab9f5783d77c	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794567891807.com"}	2026-11-13 11:04:51.813
54a1a098-eaa3-4199-bbe7-5abf8d5747b6	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	85295153-2246-4123-bd38-ab9f5783d77c	SUCCESS	\N	\N	{"domain": "rival-isolation-1794567891807.com"}	2026-11-13 11:04:51.828
88b0c6cf-cef8-4012-a73a-eca4df5b2497	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	c7f4cdde-1545-4bfb-b666-26c5470c999c	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794567891941.com"}	2026-11-13 11:04:51.954
79f56009-377b-4371-9346-50bfd548b9c9	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	56e654af-4433-4460-abb3-23f86504be4b	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "6b0d3249-31fc-49a3-80e9-330e2f4291be"}	2026-11-13 11:04:54.312
0f7777c6-2896-4b2e-a99f-686f016051d0	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	c7f4cdde-1545-4bfb-b666-26c5470c999c	SUCCESS	\N	\N	{"domain": "rival-worker-1794567891941.com"}	2026-11-13 11:04:54.32
98e05bc0-2c47-4c3d-8f3b-eb684c7c39ad	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 1, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 3}	2026-11-13 11:05:14.204
40a59155-af03-4503-a090-2af9395445d3	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	d9184a03-5fb3-44c6-9a25-bef280578da3	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 11:05:31.831
e3bccc26-4276-4eaf-8191-d56b9bfe9f85	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	20ab5994-24c1-4939-81e9-178cd98270a2	SUCCESS	\N	\N	{"taskId": "fcec3302-0d2d-4967-829d-8ef2a32d3204", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 11:05:31.846
ebf11bb2-b712-4508-824c-9cc31392d077	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 1, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 3}	2026-11-13 11:05:35.416
2359e67b-133e-4934-82e7-86f091665480	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	0b83847f-2170-4f37-be11-70b371efad97	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794568034998.com"}	2026-11-13 11:07:15.05
e4a6c8ba-8df9-4c2f-8121-83ce7a52dea3	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	0b83847f-2170-4f37-be11-70b371efad97	SUCCESS	\N	\N	{"domain": "rival-unique-1794568034998.com"}	2026-11-13 11:07:15.07
f2498119-54c8-4739-8d55-9cfba9a2188c	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	6c5ed0e3-ae24-491e-943e-7e6d0a2c25c2	SUCCESS	\N	\N	{"domain": "rival-isolation-1794568035072.com"}	2026-11-13 11:07:15.098
f344a6f5-e524-45cc-a607-0cf0bcc57d19	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	0130ee95-f416-40e5-9659-6e63d0e0f5d9	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "eff7eb39-8e08-4402-945b-be6aacc91056"}	2026-11-13 11:07:17.653
aa58cc62-b4d6-4d6b-b1b4-4cc088e29758	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	fb6468ed-0453-4d05-a471-33c629a9167a	SUCCESS	\N	\N	{"domain": "rival-worker-1794568035330.com"}	2026-11-13 11:07:17.664
ca1d402f-e005-4e7f-a7e7-fb173572ed09	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	547c52b8-580d-4230-91f9-8f0bd409b9c2	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794568079097.com"}	2026-11-13 11:07:59.14
1835adeb-82df-43a3-9dfd-08db1eaaca92	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	547c52b8-580d-4230-91f9-8f0bd409b9c2	SUCCESS	\N	\N	{"domain": "rival-unique-1794568079097.com"}	2026-11-13 11:07:59.155
1df0b9a4-bb78-4b74-b1f1-110fd9147e7a	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	cda5933f-6477-493b-9bdb-cabad79f0afd	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794568079156.com"}	2026-11-13 11:07:59.163
22fff5cf-d831-4eb5-b11f-2ba386f87ba1	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	cda5933f-6477-493b-9bdb-cabad79f0afd	SUCCESS	\N	\N	{"domain": "rival-isolation-1794568079156.com"}	2026-11-13 11:07:59.175
611442ce-68d4-4b98-ab22-37c4ac232109	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	bcaf0e4b-d53f-468e-b881-785024c562c4	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794568079271.com"}	2026-11-13 11:07:59.284
8ff314fb-4dff-4e63-a438-ff0b90774d9e	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	8f4c1ee6-5d4a-4355-b1c3-8629b02fca1a	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "a0ff50fa-1577-4d37-8a07-c4300434fbdd"}	2026-11-13 11:08:01.426
81530f06-6fb4-4010-accc-cf2708d9614a	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	bcaf0e4b-d53f-468e-b881-785024c562c4	SUCCESS	\N	\N	{"domain": "rival-worker-1794568079271.com"}	2026-11-13 11:08:01.436
01caed97-abeb-4945-b878-52e0c055f3aa	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	12928453-40bc-4b90-bc7d-335b0b2361cf	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 11:08:14.693
04192c6e-ceb4-43fa-910e-f599d2d5821a	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	3aea1705-5df7-41d9-99a2-fe484fff1966	SUCCESS	\N	\N	{"taskId": "710cadc6-48ea-496d-998f-91d60d4001da", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 11:08:14.707
3db232b9-fc03-44ef-8136-8dc1b99a27d8	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 3, "candidatesCount": 3}	2026-11-13 11:08:18.734
bc6594d1-47d3-49f6-81a7-241113f9e02b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:17:15.282
c4840bee-5714-4a72-ad27-d5ca06894f54	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 11:17:15.418
da4a4fdc-3e3d-49a2-8cf4-f992cbebd10b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:17:15.499
3943cc3f-e0fd-4554-815d-bea81c6009c1	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:17:15.599
6e6a2b4b-30c7-4228-ae78-203592c08515	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	7cec6fd8-0278-4a27-aa54-a4b5becc429f	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 11:17:15.675
6e9899f5-b532-42d5-a5ae-433d8417af1a	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:17:21.41
478652a5-9fd1-4b89-935d-e882609d5708	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	84c96169-3565-4b1e-b998-4eb1804d3672	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_84c96169-3565-4b1e-b998-4eb1804d3672", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 11:17:21.612
0b68932d-8e9f-44ba-8c83-98468427cdea	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:17:44.291
8d355815-7fda-48d0-98c8-8f0c7a6c0ff5	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	63525043-4e7c-4881-b465-a13a14468314	SUCCESS	\N	\N	{"taskId": "2ba24a58-a4d3-4f97-b237-50c3308512cb", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 11:18:11.41
310ae035-4662-4e4b-8942-1436b3c0377b	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	7db13445-8020-462c-902e-6f103af85e10	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794568729157.com"}	2026-11-13 11:18:49.201
3aba6cc0-df70-4c55-af46-472044e4a830	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	eb5f8cc2-1a2d-455e-a788-ab54d73231a1	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794568729218.com"}	2026-11-13 11:18:49.223
cc6bd094-5ab7-41c8-8e72-1a29e4eeb5db	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	eb5f8cc2-1a2d-455e-a788-ab54d73231a1	SUCCESS	\N	\N	{"domain": "rival-isolation-1794568729218.com"}	2026-11-13 11:18:49.236
86f58e78-a8e4-4ea7-a5c6-632264a2faf4	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	b8c7f015-30fe-4a69-be95-d71016f21dfb	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794568729333.com"}	2026-11-13 11:18:49.344
d1759f22-6f25-45fa-90f4-2c6667c9c692	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	0b425feb-8edd-4d4f-960e-87e654dbbdc6	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "154e0038-6666-486e-ae58-e6039abd3b6b"}	2026-11-13 11:18:51.503
0ae00154-d59a-4ed2-95f2-04297a14b679	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	b8c7f015-30fe-4a69-be95-d71016f21dfb	SUCCESS	\N	\N	{"domain": "rival-worker-1794568729333.com"}	2026-11-13 11:18:51.512
5d68a533-3efb-4205-b803-5027f7be46a1	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	ab432f18-3da1-4f94-a47d-ae3af2d5d5e1	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794569475282.com"}	2026-11-13 11:31:15.289
2a637435-31ed-418b-ad69-7a0f068ae8b3	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	ab432f18-3da1-4f94-a47d-ae3af2d5d5e1	SUCCESS	\N	\N	{"domain": "rival-isolation-1794569475282.com"}	2026-11-13 11:31:15.317
4202c507-9936-4511-a551-8a6189f847e2	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	054944c4-73ad-42c1-8d2b-91f429562ea1	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794569475490.com"}	2026-11-13 11:31:15.507
90724ffe-a688-42c0-bd1a-8ab37ac0937d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:31:15.767
5e75b1d2-6b82-43a0-992f-4af483a337e5	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	a857366f-e389-4336-8d1a-64779e51bc03	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_a857366f-e389-4336-8d1a-64779e51bc03", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 11:31:16.032
23bf2141-17ab-43ae-b26c-902d800b63bf	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:31:16.238
50c58575-a902-43e1-8740-614b42e2208f	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 11:31:16.368
aa5867bf-7a66-458f-9a91-2b7f428271d8	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:31:16.466
50ae87e0-5054-4d23-845a-5b5ff124f9af	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:31:16.571
d919bbea-5b01-4323-8741-f96c20b72de5	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	41584960-6825-4486-8ac9-5c183a29cb93	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 11:31:16.758
0049a5c0-d4e9-4bed-8122-72e594b20cad	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	f851b05f-e903-4140-b969-9f527b04b4cd	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "78a5984a-2721-48b9-a4e3-b12e7eef2dd5"}	2026-11-13 11:31:17.594
902d4fee-1fd8-4410-ad0f-3ddd6be747b4	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	054944c4-73ad-42c1-8d2b-91f429562ea1	SUCCESS	\N	\N	{"domain": "rival-worker-1794569475490.com"}	2026-11-13 11:31:17.604
3f83df37-cb22-406c-9243-f575dd5849ac	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:35:55.12
856cb37d-4176-4c0b-8fca-d107ae03c3f1	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:38:31.372
a05e1d2f-1dbc-4c9d-b8e6-587d49b219c8	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 11:38:31.486
d5fa4361-7875-4d61-b4a7-ace997cbaabb	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:38:31.565
ba4da77e-f37a-4809-9db4-c749126cbb82	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:38:31.655
5e7ef867-176e-4cf8-a8bf-faa3390d4aaf	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	ed0183f5-22e6-4df3-911f-eb306908d8d3	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 11:38:31.721
e5c8d285-84d5-4d35-ae80-0f5d49d889a1	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:41:05.173
1e1bd010-1c9f-4e30-aaf5-08d1e6c1163d	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 11:41:05.31
bc5d8e66-7093-4114-a916-837765df26ea	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:41:05.398
f364d8c8-f1dc-419a-a344-c9010d5f66d7	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:41:05.506
283fa13a-2667-4d58-bfa7-54e5d07b52c9	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	1e746457-4e12-458a-aee7-67a67284b2ef	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 11:41:05.592
372a23c7-8968-48ca-b38a-6f53ae1ab113	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Antigravity/2.31.0 Chrome/152.0.7977.167 Electron/44.9.1 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 11:41:41.581
2a822b1a-862a-41ea-a8e3-4af235c5197b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:04:43.365
2a979c10-ed1f-4198-9e38-6a7e78d7e5bd	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 12:04:43.502
40702d26-da39-4a5a-bc1f-e541f30dd1e4	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:04:43.581
061bb052-873f-4558-8073-6ca20a81a916	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:04:43.673
96ce97aa-39c9-4f44-ac63-39ccd04f5506	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	4aed46de-09b5-49d7-81e1-0ca542865f2f	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 12:04:43.865
6386c099-ff46-499b-9382-508d48f516fd	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:04:50.482
14e84a4f-7bf7-4c51-b5db-1e5cb9ce9704	org-growthpilot-demo-01	\N	TASK_CREATED_FROM_SEO_ISSUE	TASK	835d2461-34ee-4efe-912e-673820709d6e	SUCCESS	\N	\N	{"issueId": "8e8287a9-8780-4f16-a5ec-fc6c5bf9f0a0"}	2026-11-13 12:58:34.577
3185c2fb-0fa0-4bcc-b28d-ee7698df6ee4	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-27T12:05:44.889Z"}	2026-11-13 12:05:45.008
e1e06e14-c472-44ca-b0a8-e553943e1e60	org-growthpilot-demo-01	\N	CONTENT_APPROVED	CONTENT_ITEM	acee0459-4277-4e99-861d-8c49bbbcb591	SUCCESS	\N	\N	{"version": 1, "scheduledFor": null}	2026-11-13 12:05:45.022
56b4ce45-82e2-428b-95cc-3fb155d14ab2	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 12:05:45.034
8b632c66-bcda-4307-805f-b64319c41796	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	e5867379-58eb-4e78-91e7-c454f194b6ba	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 12:11:07.591
9720af24-3e50-40d8-b436-5978d2c37734	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	02a335f3-087c-471d-a84e-ca73738d7743	SUCCESS	\N	\N	{"taskId": "b40bfeeb-6ca6-4d29-9f85-a38ed9426813", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 12:11:07.605
ca12d8c2-c40b-4fa7-acc8-8e349449be64	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 4, "candidatesCount": 4}	2026-11-13 12:11:11.403
6d9aca2a-f8f1-450c-820b-087c146be8e8	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 3, "skippedCount": 0, "updatedCount": 0, "candidatesCount": 3}	2026-11-13 12:11:20.698
6f430dfd-1d8f-4110-a3cf-5dbc2b0b66d6	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	5a857e2d-add9-492b-b43a-b00a138d5c89	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794571891163.com"}	2026-11-13 12:11:31.314
30ab200a-4261-45cc-935e-102bb1b66a11	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	5a857e2d-add9-492b-b43a-b00a138d5c89	SUCCESS	\N	\N	{"domain": "rival-unique-1794571891163.com"}	2026-11-13 12:11:31.33
0c54115d-9e4e-463d-8ac8-7a1087b1b1bd	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	3a3f4e17-cf96-4982-98a2-9e0ea7204015	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794571891330.com"}	2026-11-13 12:11:31.336
0a49d4cb-e68e-4af9-986e-129ef809fdb1	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	3a3f4e17-cf96-4982-98a2-9e0ea7204015	SUCCESS	\N	\N	{"domain": "rival-isolation-1794571891330.com"}	2026-11-13 12:11:31.347
08801345-6c24-4b92-a4c9-88de31131d9f	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	ecefbaf7-c2cd-411d-96c4-09217c03e7a7	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794571891437.com"}	2026-11-13 12:11:31.45
a4bbfc22-6c86-422e-b091-880eba3fa296	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	69303f9f-64db-45ef-b86e-4dec427a9598	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "2c02ad51-e485-4ea4-b7ed-67a9e73cb265"}	2026-11-13 12:11:33.563
660e4961-4dc1-4cac-852b-ee26df2eaf63	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	ecefbaf7-c2cd-411d-96c4-09217c03e7a7	SUCCESS	\N	\N	{"domain": "rival-worker-1794571891437.com"}	2026-11-13 12:11:33.572
e6779c6c-5252-4189-a06e-49b852bf83f5	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	127.0.0.1	\N	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:11:46.591
b0bf845d-58c0-48e1-9339-347a158a1675	org-growthpilot-demo-01	\N	TASK_CREATED_FROM_SEO_ISSUE	TASK	ba58a8b2-1eb3-4cc5-9d72-c7850957a680	SUCCESS	\N	\N	{"issueId": "0ba6f4a5-e6e9-444b-a214-52ff17a8965c"}	2026-11-13 12:11:46.719
6af38b53-3d2b-4a36-bae3-f77f1295e910	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	910890cf-3b8a-451b-b387-03638279b24b	SUCCESS	\N	\N	{"title": "E2E Test FinOps Guide"}	2026-11-13 12:11:46.738
97f4f97c-7909-4b8d-84db-002cb4d9d83b	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	910890cf-3b8a-451b-b387-03638279b24b	SUCCESS	\N	\N	{"title": "E2E Test FinOps Guide", "version": 1}	2026-11-13 12:11:46.749
a23924f8-4ec0-41f5-a063-c79689160484	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:12:59.279
3805a16d-356a-45c5-aaf5-5e8e23b50b45	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:55:28.088
3958471a-554c-4c64-bbf8-4031f457fe40	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794574528216"}	2026-11-13 12:55:28.229
e60c3df7-2993-4fec-b477-f5b213e5180c	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794574528216 - Version 2", "version": 2}	2026-11-13 12:55:28.331
b50b5f89-c587-425a-be5e-85a62a0da3d8	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-13T12:55:38.354Z"}	2026-11-13 12:55:28.371
350a4c51-a699-41c9-88c7-ac4e954a5b81	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:55:45.335
761ce851-6e29-470c-ac76-71f2a60ead3b	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	197d99e1-2395-4722-9a1d-1f36a916a9c6	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_197d99e1-2395-4722-9a1d-1f36a916a9c6", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 12:55:45.591
5df9b188-a483-4edc-b2d8-d6fe597d73eb	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:56:08.726
67c62b22-1504-4720-87d2-a3639ae7dedf	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 12:56:08.854
828ab905-435b-4389-b5fc-f8824188fc5a	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:56:08.934
1bf420f3-2822-4c6a-9e35-20c6f10e6de9	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:56:09.023
c9baefad-3b5f-4b1a-aa57-15f9e8c4e961	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	2d0d1a8a-9098-4a45-b576-5e961427bccc	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 12:56:09.212
4f3d1b4d-d221-4f30-a3d2-61fc6767d66e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:56:16.743
afa2ce99-8cb3-4900-8514-d4327686deee	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 4, "candidatesCount": 4}	2026-11-13 12:57:22.236
93a67630-f893-4227-b631-dd92ee89b64f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 05:27:41.625
acea33b5-46be-4175-b2a8-db8926f98bbd	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	33d51453-1725-43db-8628-dc0741dfcff3	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 12:57:01.936
138caef8-e50a-4215-8546-b3eca0702369	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	6c5d4d88-ee39-4853-a2a6-5130181c8fad	SUCCESS	\N	\N	{"taskId": "d705d775-bff8-4326-94a0-f3e515955f82", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 12:57:18.813
576be66c-2aa3-45bd-a319-bb00d2584e06	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 2}	2026-11-13 12:57:21.443
fdb8f1e0-8ddb-4c07-b06d-518688dc09ab	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	8f3740a1-89aa-4157-bcf6-4983c7a138aa	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794574675585.com"}	2026-11-13 12:57:55.627
880da0f1-3ec6-471f-971a-92c7935fa40c	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	8f3740a1-89aa-4157-bcf6-4983c7a138aa	SUCCESS	\N	\N	{"domain": "rival-unique-1794574675585.com"}	2026-11-13 12:57:55.644
8e440c20-f46b-4b7f-baf8-b42192bd1575	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	dd786b09-be3f-44a3-92be-2b46960c0b21	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794574675645.com"}	2026-11-13 12:57:55.651
be7253e0-1bdf-4142-a8b4-6e98629eb94c	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	dd786b09-be3f-44a3-92be-2b46960c0b21	SUCCESS	\N	\N	{"domain": "rival-isolation-1794574675645.com"}	2026-11-13 12:57:55.664
60a31f98-789c-49e2-bcf8-b5ecce12a50f	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	f7f8bf17-8fe0-48c5-97c6-9d1bf57c02b0	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794574675875.com"}	2026-11-13 12:57:55.887
495a21f7-8aee-4da6-b217-92bdb0913ed7	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	582c4628-cb34-4a87-be1e-219f8ce1a40a	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "cb2cc725-91d9-4404-85f6-e24929f7bc4b"}	2026-11-13 12:57:58.053
ebc6ee28-9176-4dd0-8289-80d715ff6253	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	f7f8bf17-8fe0-48c5-97c6-9d1bf57c02b0	SUCCESS	\N	\N	{"domain": "rival-worker-1794574675875.com"}	2026-11-13 12:57:58.062
07c96023-e7f2-472c-9fa0-fb5eb8a24b4f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	127.0.0.1	\N	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:58:34.457
4c63a7fc-a0ef-4787-9e71-f197a614549d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 12:59:58.594
9086a894-180c-455d-ab27-b10c0cd94db5	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	924e7225-f507-4fa6-ac20-321e5d0fd429	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794575394146 - Version 2", "version": 2}	2026-11-13 13:09:54.228
79790858-df41-4925-a6e0-86386da50be3	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	924e7225-f507-4fa6-ac20-321e5d0fd429	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-13T13:10:04.256Z"}	2026-11-13 13:09:54.276
317b93c0-c7d3-4a54-a0fd-bee269276c88	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 13:38:23.997
df33747b-5df2-4c86-a409-822e035fe4d5	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	2166321a-7816-4d09-9e96-4c7c7fcd5f8f	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_2166321a-7816-4d09-9e96-4c7c7fcd5f8f", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 13:38:24.302
7c7fa448-e77a-4451-a34c-b2793f229f4a	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	127.0.0.1	\N	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 13:38:24.852
a2aefc28-cdf7-461b-af90-af07a43706f9	org-growthpilot-demo-01	\N	TASK_CREATED_FROM_SEO_ISSUE	TASK	596702cc-9f6f-4cf6-9b32-35ff337fd6de	SUCCESS	\N	\N	{"issueId": "5b4b011e-0d0a-4532-8d31-9b41d6ce9d6e"}	2026-11-13 13:38:25.137
84a07e82-d784-4ad3-8308-0af475da7247	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	cf64bf05-1a52-48eb-b62b-24cefa01bd4b	SUCCESS	\N	\N	{"title": "E2E Test FinOps Guide"}	2026-11-13 13:38:25.198
b8112ad4-f798-4c34-a747-3fc59116d71f	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	cf64bf05-1a52-48eb-b62b-24cefa01bd4b	SUCCESS	\N	\N	{"title": "E2E Test FinOps Guide", "version": 1}	2026-11-13 13:38:25.22
025c10cf-2b79-4a99-aa08-308995a49f4b	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	b76855dc-ec33-4698-a968-9112b28fe00e	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794577105433.com"}	2026-11-13 13:38:25.495
07ff7bf2-5344-427c-955f-bdb524a466fd	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	b76855dc-ec33-4698-a968-9112b28fe00e	SUCCESS	\N	\N	{"domain": "rival-unique-1794577105433.com"}	2026-11-13 13:38:25.519
3bdea4fb-31c1-4bff-8680-819af1e4b656	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	764dd401-a718-40c8-885e-4035309b0160	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 13:38:25.526
1e6bf639-907a-4d71-bd8b-5954e767add1	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	ea385b94-7ac3-452d-8c8a-894da930fa9e	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794577105520.com"}	2026-11-13 13:38:25.528
bf4c4ede-bf80-4eb7-ac9a-23b6dc9eeeaa	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	ea385b94-7ac3-452d-8c8a-894da930fa9e	SUCCESS	\N	\N	{"domain": "rival-isolation-1794577105520.com"}	2026-11-13 13:38:25.543
b8d8768c-2345-420b-a2db-301048b8e6e8	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	94801d07-2792-44bf-b311-3127655d92b1	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794577105793.com"}	2026-11-13 13:38:25.805
24e52c4c-0a63-47f0-a2b3-fc42659d3dd2	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 2}	2026-11-13 13:38:27.728
8053d8e6-3130-44ab-bce7-c54507333da9	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 1, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 3}	2026-11-13 13:39:04.582
97b98259-bea4-4d1b-9714-e98b12ba7d66	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	17e2db9d-6986-4cc6-b51f-e3580844f7c5	SUCCESS	\N	\N	{"name": "Unique Rival 1", "domain": "rival-unique-1794577125945.com"}	2026-11-13 13:38:45.985
9d0c45c0-0eb4-465a-bf56-f7b74ead078d	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	17e2db9d-6986-4cc6-b51f-e3580844f7c5	SUCCESS	\N	\N	{"domain": "rival-unique-1794577125945.com"}	2026-11-13 13:38:46.004
daacd81a-4ff0-48ab-a05c-b2dedd3bd8a6	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	f58f5eb6-5d23-4d02-ab38-58b9016e18c9	SUCCESS	\N	\N	{"name": "Org A Rival", "domain": "rival-isolation-1794577126006.com"}	2026-11-13 13:38:46.012
b898acab-e900-4838-b207-f27160541239	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	f58f5eb6-5d23-4d02-ab38-58b9016e18c9	SUCCESS	\N	\N	{"domain": "rival-isolation-1794577126006.com"}	2026-11-13 13:38:46.025
3220a045-7d68-4c87-889a-d6d791e212cf	org-growthpilot-demo-01	\N	COMPETITOR_ADDED	CompetitorDomain	d8da7376-ff33-4ed0-8f56-bcf2147b844f	SUCCESS	\N	\N	{"name": "Worker Rival", "domain": "rival-worker-1794577126121.com"}	2026-11-13 13:38:46.132
30dceacb-0fba-4f6b-863c-cfb8242b9a09	org-growthpilot-demo-01	\N	OPPORTUNITY_CONVERTED_TO_RECOMMENDATION	CompetitorOpportunity	c13507d3-55ce-4c54-afd0-d352940de45d	SUCCESS	\N	\N	{"opportunityScore": 0.84, "recommendationId": "0b2f54b8-73bc-4abc-9770-df4f3e6bc012"}	2026-11-13 13:38:48.281
c1da0905-6b9a-4b0d-855f-68a6c372c638	org-growthpilot-demo-01	\N	COMPETITOR_DELETED	CompetitorDomain	d8da7376-ff33-4ed0-8f56-bcf2147b844f	SUCCESS	\N	\N	{"domain": "rival-worker-1794577126121.com"}	2026-11-13 13:38:48.29
66857ea2-b100-4e41-9736-3126b1c6d443	org-growthpilot-demo-01	\N	RECOMMENDATION_DISMISSED	RECOMMENDATION	28b9cfc5-3f12-4067-b2b9-8633d0194afa	SUCCESS	\N	\N	{"reason": "Testing 7-day cooldown skip", "category": "TECHNICAL_SEO"}	2026-11-13 13:38:52.806
ce24b104-1c20-4853-99b6-a56a7967f7f3	org-growthpilot-demo-01	\N	RECOMMENDATION_ACCEPTED	RECOMMENDATION	0805c509-2571-4c0d-8daa-1e2bc75da2b5	SUCCESS	\N	\N	{"taskId": "7becd340-fec5-445c-8ec9-820acfeff6cb", "category": "TECHNICAL_SEO", "confidence": 0.92}	2026-11-13 13:38:52.819
af21fa1f-6271-4d5c-8fb0-a685ea555838	org-growthpilot-demo-01	\N	RECOMMENDATIONS_GENERATED	RECOMMENDATION	site-acme-cloud	SUCCESS	\N	\N	{"websiteId": "site-acme-cloud", "createdCount": 0, "skippedCount": 0, "updatedCount": 2, "candidatesCount": 2}	2026-11-13 13:38:55.349
a530388b-afa9-44d3-ba5e-68e9fe3bc5e7	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 13:39:10.636
984c8415-265f-4dd2-bba4-768b34d58155	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794577177449 - Version 2", "version": 2}	2026-11-13 13:39:37.61
3eb9f5c3-5d5c-4e48-9605-8715544aa134	org-growthpilot-demo-01	\N	CONTENT_SCHEDULED	CONTENT_ITEM	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	SUCCESS	\N	\N	{"version": 2, "scheduledFor": "2026-11-13T13:39:47.648Z"}	2026-11-13 13:39:37.679
8f38d34b-eec4-44b8-a3ce-5cf20188a3ef	org-growthpilot-demo-01	\N	CONTENT_PUBLISHED	CONTENT_ITEM	a769a4f5-6df5-4424-91a1-286b66ada36a	SUCCESS	\N	\N	{"isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026"}	2026-11-13 13:39:11.61
b1a88008-3a5d-4183-b63c-f41d979b0b5c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 13:39:24.708
aa5eac40-3667-4039-9088-122a60273f9b	org-growthpilot-demo-01	\N	CRAWL_JOB_ENQUEUED	CRAWL_RUN	c449295d-f437-4c54-890f-d9674a0d14d4	SUCCESS	\N	\N	{"jobId": "crawl_site-acme-cloud_c449295d-f437-4c54-890f-d9674a0d14d4", "queue": "crawler-queue", "websiteId": "site-acme-cloud"}	2026-11-13 13:39:24.964
f42a1d40-0d23-4f42-b547-55189738b664	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 13:39:26.64
3b90134f-eb76-4ea8-af66-a1304a890b21	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{}	2026-11-13 13:39:26.793
643ed978-c04a-4458-b5ba-6e0909c47f13	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 13:39:26.911
2d2252be-0b57-43fb-8755-4c468b7ae187	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 13:39:27.054
509c3468-e88d-4765-a103-b3400b41ec25	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	73c1fcdc-eeaa-426a-8ea4-91e3f0993dea	SUCCESS	\N	\N	{"title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 13:39:27.156
9afca01a-6b2a-4658-8bab-fdd5ef4fdc2e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 13:39:37.155
cccc09b0-9541-4e42-91c4-27c5c3267a79	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	SUCCESS	\N	\N	{"title": "E2E Test Content Article 1794577177449"}	2026-11-13 13:39:37.472
3126d098-8902-47ec-acbf-22c5c3b0bec7	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 14:08:14.888
b1cbeee6-3598-4a7a-96c0-5c7cb596a2c2	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 14:08:21.584
c0fadf33-b1e1-4a99-a8e6-7d842c1a706d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 14:08:28.068
47fd23d7-2b84-4800-a870-e9deeacfeee9	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-13 14:08:34.162
69c647b4-3de8-4821-b243-f9ea59abcc54	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 05:28:37.758
2c39884c-9014-4dbe-873b-3b73c74ec8e6	org-growthpilot-demo-01	\N	INTEGRATION_CONNECTED	INTEGRATION	int-gsc-01	SUCCESS	\N	\N	{"mode": "SANDBOX_DEV", "provider": "GSC", "displayName": "Google Search Console (Sandbox)"}	2026-11-14 05:28:37.88
b4846256-5362-4947-bc1d-bef9f12268e8	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 05:28:50.681
df0dde0c-0a90-4a4d-b808-32541d3380d6	org-growthpilot-demo-01	\N	INTEGRATION_CONNECTED	INTEGRATION	int-ga4-01	SUCCESS	\N	\N	{"mode": "SANDBOX_DEV", "provider": "GA4", "displayName": "Google Analytics 4 (Sandbox)"}	2026-11-14 05:28:50.776
7304ece5-a76e-47d4-8a6f-f4a5da606b7d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 06:31:35.949
16d000f1-fbf9-46e2-ba8a-70c627eaf269	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 06:32:10.021
2ccd0f8e-77a4-468a-b1eb-0bdcfe79dccd	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 06:32:26.219
9717ab18-a38e-4f1e-823b-b71f94284aa4	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Antigravity/2.31.0 Chrome/152.0.7977.167 Electron/44.9.1 Safari/537.36	{}	2026-11-14 06:42:11.832
f83f36cf-fc40-436f-ba39-38ba7c67b45d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Antigravity/2.31.0 Chrome/152.0.7977.167 Electron/44.9.1 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 06:42:20.258
d9d9bb66-92ca-43f5-abf4-7309d9b5eabd	org-growthpilot-demo-01	\N	USER_LOGGED_OUT	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Antigravity/2.31.0 Chrome/152.0.7977.167 Electron/44.9.1 Safari/537.36	{}	2026-11-14 06:43:22.064
79a7c18b-64b9-4a2f-b0cf-a437dcbb50c0	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Antigravity/2.31.0 Chrome/152.0.7977.167 Electron/44.9.1 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 06:43:23.535
9b935e94-261a-4b3c-b412-852e99b3e78c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 09:22:50.708
974c7a58-afd5-4e17-b05f-09144004a3d4	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 09:59:13.568
81dafbf7-f9ec-47f4-9bac-521d7e4bfd95	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 09:59:20.694
5e8a7778-441a-476f-9845-683b2ddb609c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 09:59:30.146
a4a5ec26-df94-4bde-91bc-ef460577c0fc	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 09:59:41.047
8dcb07ea-5eb5-47a7-b1b1-3494784c42d2	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 10:15:51.948
bae26c48-152e-41a1-9df5-b13cb393c9c6	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 10:24:07.866
a3e65ef8-a960-4141-ad83-7a31c29436b9	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 10:25:15.878
fabac187-85d6-45cf-a96b-9f3357b2a420	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	node	{"email": "alex.chen@acmeglobal.com"}	2026-11-14 10:50:44.294
a193819f-cab4-431c-8721-19a6ae736993	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-admin-01	SUCCESS	::1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Antigravity/2.31.0 Chrome/152.0.7977.167 Electron/44.9.1 Safari/537.36	{"email": "alex.chen@acmeglobal.com"}	2026-11-16 05:58:58.311
f8fd75fd-587f-49b4-b7e4-d4015e36f641	org-growthpilot-demo-01	\N	SOCIAL_POST_PUBLISHED	SOCIAL_POST	b206549a-b560-4630-aab3-b9eb94d7c17e	SUCCESS	\N	\N	{"targetCount": 1}	2026-11-16 06:51:02.563
03405576-1905-471e-8b85-d146b01ab372	org-growthpilot-demo-01	\N	SOCIAL_POST_PUBLISHED	SOCIAL_POST	1574d435-1da6-4ae9-96cb-2621a8826ded	SUCCESS	\N	\N	{"targetCount": 1}	2026-11-16 06:51:30.772
708a6dd3-cf2b-47c8-ad41-cc45028602b4	org-growthpilot-demo-01	\N	SOCIAL_POST_PUBLISHED	SOCIAL_POST	8a6b6426-3729-4ae3-80ef-03aa996f743d	SUCCESS	\N	\N	{"targetCount": 1}	2026-11-16 07:34:37.196
82aedbf4-4236-4a59-84ff-1acd21683d5d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 10:10:55.462
31aecbbd-5908-46c7-8c46-a2321a3f2d9f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 10:14:56.143
0f12aa49-38a1-450c-9ff9-48610757b309	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 10:15:37.702
7609756c-4eca-4e95-9e83-15766683416a	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 10:16:46.025
7e785084-40aa-4a9a-8aff-85da29146caa	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 10:16:51.279
f58e3a7e-382a-428e-a532-d77940dc158a	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 10:27:58.049
ee92e292-4510-458f-b347-46b5f4b92e4b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 10:29:04.898
8f445392-03de-43f4-b570-8ef65bd84df6	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 10:30:39.334
adf36065-d5d5-4099-8b3f-88ab75039cd3	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 10:31:16.413
70788d04-0220-4f3d-bb0a-5fc0edfc5ffc	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 10:31:28.582
ffd71210-6222-4f5a-ba9e-4e248336ff6f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 10:33:05.064
b448bdca-cc55-4a39-86a1-820009d01bfd	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 11:08:57.278
e34683d7-9cce-42c6-aeb3-7affcff3d04b	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 11:10:16.053
d0bf86a5-decc-4fb4-991c-0caffbdf1bfb	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 13:17:58.484
35929f63-2974-48d5-a0c9-4fccace42c37	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 11:35:02.102
7dd778d0-58b5-4d6b-a4f5-fee1cc9f04b8	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 12:53:30.584
722d58aa-9edc-4d0a-9def-1a26edd08af0	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 13:15:05.055
207088a2-e359-4394-a046-7ffb9670c6b7	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 13:16:44.584
26967430-6731-4913-8a11-6541ddb0bb96	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 13:16:51.025
99651165-bd3a-48bd-a3a4-10ae044dc3f7	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 13:17:12.573
23097e71-2992-43eb-8e1a-07200e5fa35c	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-12 13:17:13.125
94603159-15cd-4542-bd48-76b01784e979	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-12 13:17:13.271
2e82bb75-ae13-435d-a694-613b6474f706	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-12 13:17:13.295
f647d3e2-8ea1-4548-8083-78d7752a72a8	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	c0addf8f-ce0a-453e-86e3-a0aae293d920	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-12 13:17:59.027
111efb75-940a-45b9-b11a-fdd36990d0dd	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	c0addf8f-ce0a-453e-86e3-a0aae293d920	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-12 13:17:59.169
cfaf2033-e330-4fba-93e3-8bbe1d1f3a6f	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	c0addf8f-ce0a-453e-86e3-a0aae293d920	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-12 13:17:59.196
3e92083f-c59f-4442-ad0d-95173632299d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 13:21:18.289
39b06284-2dbb-424a-b49a-e3bc64cfbccc	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	3f108b77-821e-4893-9e8c-44b9eb47bf0d	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-12 13:21:18.982
0f2966ab-ea6b-44b1-82a6-a23c453212b5	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	3f108b77-821e-4893-9e8c-44b9eb47bf0d	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-12 13:21:19.148
c74204b8-6c8e-4695-bf52-abd8a1fb4fae	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	3f108b77-821e-4893-9e8c-44b9eb47bf0d	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-12 13:21:19.174
12f08080-46b7-4720-8a9e-d015acb95601	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 13:21:47.848
56af6ecc-a13f-41ee-ab46-8bb3bc32f02a	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-12 13:21:48.421
db8399ac-2f84-412d-abdd-0a6b03359678	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-12 13:21:48.565
ae439963-d536-4fe2-8eda-9b96f3974251	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-12 13:21:48.589
a63343dc-5b85-414e-87dd-9e80c92f9946	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 13:47:03.953
bd0592fd-2916-4578-8e6e-4c48004693dc	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 13:47:37.062
8a3fd67f-57e1-4585-80f4-5446c1844466	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 13:58:10.457
f6911473-5cb9-4949-b55d-288100520282	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-12 14:00:00.381
ff86fd00-462f-4fbb-99f0-7beed9261671	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	c26f1ca7-e8eb-465e-becb-813d46709601	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-12 14:00:02.188
febc7bd3-1111-453e-9729-a348a9f9700d	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	c26f1ca7-e8eb-465e-becb-813d46709601	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-12 14:00:02.516
851f1bd5-671a-47f6-862a-2026688acee3	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	c26f1ca7-e8eb-465e-becb-813d46709601	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-12 14:00:02.563
35576179-76a7-478b-a970-aa41beb0c508	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 05:46:35.301
456328ff-2771-43cb-8592-180ef5904b87	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 05:47:05.354
539ff644-500b-4b9a-87de-e708299fafad	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 05:47:58.985
ec3da294-cdb5-422e-ac09-09a905d88bd2	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 05:51:37.678
bee33142-0fdd-446e-905d-1e3783f59b46	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 05:54:56.098
6df9c3e1-568b-44d6-b7b1-a3c64f83d194	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 05:55:41.451
67f6f777-29f8-45c5-89ad-512a0386b9ca	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 05:56:46.999
155d7a1e-cb0b-4a75-b882-537b9c42e02e	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	8337f4f6-e52d-46b6-bb71-ec78d094b0d7	SUCCESS	\N	\N	{"title": "SEO Owned Item"}	2026-11-13 05:56:55.244
1edcccf1-251d-44e0-b9f3-dd022adaa077	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 05:57:37.537
9528b1d2-1a65-4685-a4c4-fbd8002cecfb	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 05:58:19.691
aa614a77-a6ab-4667-8abd-d5a54368d02a	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 05:58:20.302
46ecfe9b-711c-497a-ac98-6268cb241b65	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 05:58:20.449
4544f08e-5ebc-403f-9274-45b5b5ed6386	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 05:58:20.474
07aff848-fc21-4691-b30b-c10bcfb05adb	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 06:11:48.509
ba67352a-3059-4101-ac61-df724628e3d8	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	b263235f-f423-48f5-8795-2972c012a38a	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 06:11:49.097
37571851-b528-4a70-bb8f-4c98afe8f047	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	b263235f-f423-48f5-8795-2972c012a38a	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 06:11:49.254
e9cd063d-d91b-4615-8fa0-bce174f252c2	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	b263235f-f423-48f5-8795-2972c012a38a	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 06:11:49.281
9e239596-3370-4a2e-a930-fd054d5f0484	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 06:13:13.341
23ccf057-bb1c-4564-8266-b273f2eba07e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 06:13:23.967
63f7bfaf-6915-4c5f-bb08-ab7773fe4b36	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 06:13:49.46
24e8c53a-d1f3-4a7a-82bf-c5bbaa94d50f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 06:14:07.73
7c6325c0-c504-40c3-9c1c-402cd6a9bc81	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 06:14:22.915
fbe2e666-b4a3-4538-850e-cc68df2344b4	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 06:24:01.322
6c3f50a7-d5e5-4955-8807-943098a5ce69	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 06:24:17.808
c0fbb3d8-6bdb-4532-becb-d8dd128cfcc1	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	556a5e3f-698d-41b2-8343-7751d70e696b	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 06:24:18.396
594e4e3e-82f0-4115-82af-b34d28b2a763	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	556a5e3f-698d-41b2-8343-7751d70e696b	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 06:24:18.548
70c97299-7134-4c0b-b7c4-f74e2c9554af	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	556a5e3f-698d-41b2-8343-7751d70e696b	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 06:24:18.575
020d03fd-7bcd-485a-971c-613efd6f3b67	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 06:24:23.798
dffd38ae-3d0c-4d54-bd96-8c7cdee013c6	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:08:28.033
d73b97e3-abbd-4926-b18a-4d6d705226e0	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	359c482f-b1b8-4f95-837e-f992c04bc089	SUCCESS	\N	\N	{"title": "SEO Owned Item"}	2026-11-13 07:08:36.286
1f3ed2ac-1b85-4163-be30-c1df59e4b8a4	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:09:05.02
c1285594-0f44-45e3-a72f-2940c10e0e47	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:09:35.598
8ec8790f-3a30-4825-92a3-793196399a66	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	400a5d90-6f37-489a-9a44-4373c92822ef	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 07:09:36.174
65f5c07e-978b-4e4c-b152-64c37edc4982	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	400a5d90-6f37-489a-9a44-4373c92822ef	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 07:09:36.457
08c029d1-f69f-4f13-b4e7-36b8668cdb1f	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	400a5d90-6f37-489a-9a44-4373c92822ef	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 07:09:36.486
321058d2-32b3-4427-88e2-2f8096241628	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:09:52.268
64d55a50-59e5-4a7a-a531-a4175ddefd30	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:27:45.583
167ed709-5af5-4877-9838-369caea50c59	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:27:54.088
be55357b-0402-4c5d-a781-adba4552d20b	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	caaeec7d-40f3-4a0f-9b19-ca5980f91982	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 07:27:54.653
eea90404-b22e-46d3-a784-f1881bd0f914	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	caaeec7d-40f3-4a0f-9b19-ca5980f91982	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 07:27:54.812
fd92d104-1749-422b-a0cf-eec7f60e793c	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	caaeec7d-40f3-4a0f-9b19-ca5980f91982	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 07:27:54.84
01df6b8b-27cd-4d85-bc9b-703a29401e51	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:28:09.331
37ec21b6-2174-4873-8b38-7b0158fdc625	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	cc93d895-44c0-4916-86c9-78760c8d8755	SUCCESS	\N	\N	{"title": "SEO Owned Item"}	2026-11-13 07:28:17.585
6c6a3fe1-7c42-4137-9b9b-33d68c036e5f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:33:27.259
30066229-62a9-4587-8bd4-ce5a15e495b9	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:33:34.409
8cdbc6aa-bae9-481a-abe8-c98480ef3abd	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	badb79fd-fe30-4149-af54-c44d974d6bae	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 07:33:34.984
f158cdeb-7aa5-4c83-b769-9e332df33ff8	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	badb79fd-fe30-4149-af54-c44d974d6bae	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 07:33:35.144
88cfb552-623b-4f52-b9b6-4f18242d9360	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	badb79fd-fe30-4149-af54-c44d974d6bae	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 07:33:35.172
54d581de-d174-4548-93d8-bcf6bac34dd6	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 10:08:09.862
930e9da4-dc0d-440a-ab35-6aff09b0a151	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:34:02.874
f8550a25-a648-4437-a522-34ac59bd97f9	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	4bd2df26-3a9c-468f-bec8-9aa7010a9764	SUCCESS	\N	\N	{"title": "SEO Owned Item"}	2026-11-13 07:34:11.409
550dc9b4-2bf5-4189-a4f7-6b5360f898bc	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:54:38.49
03692255-678f-40cd-9964-a7e0f9d9ad5f	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	8f8d21ce-2987-4389-8818-78a1c0cfe54e	SUCCESS	\N	\N	{"title": "SEO Owned Item"}	2026-11-13 07:54:46.74
cb46441d-4466-479e-8cf5-0726c7c0c5bc	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:55:06.295
a1cf762a-e8cc-4622-8b16-839a7a08a68a	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 07:55:06.89
066bc515-201a-4886-b6df-1346a622d5c5	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 07:55:07.145
88911fc0-988d-4df2-9df8-42e44835ace4	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 07:55:07.168
0d6ce0a2-6b92-4d2c-a3c9-40d83f2770c9	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 07:55:13.912
ebfffdf1-2133-4da5-a774-5897fd0bd715	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 09:26:05.045
42859635-51f3-4cc8-9b7e-08672637891e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 09:26:40.537
49b1f73c-a1e1-48c1-84d8-71a2580f5143	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	3dd1a52d-4666-41dd-971a-936b0ca63287	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 09:26:41.142
77f007c8-6665-4de6-9a22-cc02104a6cfb	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	3dd1a52d-4666-41dd-971a-936b0ca63287	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 09:26:41.27
e44ffbbe-58a6-4ee7-9bac-5bb5c7e262f1	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	3dd1a52d-4666-41dd-971a-936b0ca63287	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 09:26:41.296
34dd8a23-1530-4068-833d-95b8516229e0	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 09:26:46.561
fe7b927d-eb9b-4588-9ab4-12fba562e7c1	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 09:34:50.504
823477a6-3185-4ecd-b02e-7ea640e04db6	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 09:35:04.525
07aed380-3d7a-44e8-8b17-4563f03a8e6d	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	6dd256c6-6aa2-47d4-9362-1e0302902435	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 09:35:05.153
70f3348d-5be1-402c-adff-1d2c0f8fad1c	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	6dd256c6-6aa2-47d4-9362-1e0302902435	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 09:35:05.323
c5e187b5-6286-4c8d-b84f-da1aefdb0793	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	6dd256c6-6aa2-47d4-9362-1e0302902435	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 09:35:05.355
94ac3558-fd4f-47f9-91b2-67f72b54ca37	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 10:18:46.321
0f0c3608-89d8-4fe6-8c68-1abde04203ab	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 10:01:06.813
21762be6-c6c3-4bf2-8d61-ca4ad018a649	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	93d735c5-276b-4ac3-ba5c-0f8bca209672	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 10:08:10.482
05de53c8-a8b6-4a23-b614-e4b4e7a3b32d	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	93d735c5-276b-4ac3-ba5c-0f8bca209672	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 10:08:10.612
7340bc14-e644-404c-a284-1264670ef3bd	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	93d735c5-276b-4ac3-ba5c-0f8bca209672	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 10:08:10.638
a534d23a-b8b5-4c6b-8dd5-6ef90fa3b89c	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 10:08:26.011
b22b506b-4b5f-4a46-a0b7-023583fc6ef4	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 10:18:59.589
6195f241-5a0d-412d-9a21-0eae3d5d6eb7	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 10:19:00.19
6440a4ad-e533-4ea6-81ba-3418dcb9382b	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 10:19:00.458
0c8cde79-6b64-4e96-bf6f-76486815d7ad	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 10:19:00.487
bbf98a92-716a-48ab-9fc6-66c6f08c6296	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 11:17:50.538
efc20ad7-fa47-4169-af12-1962b2234b6f	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 11:18:57.55
4a8ba852-0e26-4e66-9ede-0e2f5118cfa7	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 11:17:21.519
06a73889-85dc-4313-b3ae-3c183409bbba	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 11:17:44.392
523d8111-a387-4010-b9ef-b30c4a66991d	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	508b78a7-9ed5-4d5b-9289-ec19f500478b	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 11:17:44.982
4e904fa8-ebbb-4ab8-97f6-2db52b52e889	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	508b78a7-9ed5-4d5b-9289-ec19f500478b	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 11:17:45.132
551e6581-1909-42e3-b905-dac31ae8e9b3	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 11:31:15.886
ef14919e-b013-4e59-90b7-2be4de40ae5e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 12:04:50.578
dc71a57d-ba1a-4dce-930d-2aab355103d1	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 12:05:05.951
6437886f-d604-4cc7-856b-7c4d3219f0d0	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 12:05:44.034
a0cf346e-c3a7-491e-bd0a-718aaa94a4a5	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 12:05:44.658
63f989e0-ccc0-422c-9a20-ad37e89a60e9	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 12:05:44.953
2bac4d88-dc2d-4767-8670-85d81d210cf1	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 12:05:44.985
7f9b1fb3-9dd0-44e5-a06c-4ac704f02fa6	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 12:55:28.183
6ca4caf3-870e-4520-abdb-b5fda7193ea8	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 12:55:45.465
1c0f8047-a497-4d2c-ab36-e3ae50e6f63d	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 12:56:16.881
8fd500c3-5451-4387-acf3-4dc7a6315fab	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 12:57:01.019
6df89f23-0d5f-4e60-a88c-02dfb121b02c	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	33d51453-1725-43db-8628-dc0741dfcff3	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 12:57:01.702
ed0b2785-4388-4c8d-a49c-382819d89a4d	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	33d51453-1725-43db-8628-dc0741dfcff3	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 12:57:01.861
b0d2363f-f15b-499f-b69c-24326d0c86f1	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	33d51453-1725-43db-8628-dc0741dfcff3	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 12:57:01.89
89f2744a-fda3-4f02-819a-8eadec29890e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 13:09:54.116
f8bec931-1bac-4ce2-93a1-fe92aa77e59e	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 13:38:24.175
974a7ba9-f48b-4c47-a799-c3c2a81aa171	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 13:39:10.746
473c367b-16b0-4cce-a051-50ca171cf03e	org-growthpilot-demo-01	\N	CONTENT_ITEM_CREATED	CONTENT_ITEM	a769a4f5-6df5-4424-91a1-286b66ada36a	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 13:39:11.359
88824671-b6b4-4c6b-85e4-f1cbe26d1b75	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	a769a4f5-6df5-4424-91a1-286b66ada36a	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 13:39:11.54
c40cd354-fd2a-45c2-9e80-f5f93044f340	org-growthpilot-demo-01	\N	CONTENT_SUBMITTED_FOR_REVIEW	CONTENT_ITEM	a769a4f5-6df5-4424-91a1-286b66ada36a	SUCCESS	\N	\N	{"title": "Complete Guide to B2B SaaS Growth Marketing 2026", "version": 2}	2026-11-13 13:39:11.571
4f5639dd-0d58-43f4-b367-36e577321672	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::ffff:127.0.0.1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 13:39:24.836
821d177d-5dbe-42a6-87af-713409aca021	org-growthpilot-demo-01	\N	USER_LOGGED_IN	USER	user-seo-01	SUCCESS	::1	node	{"email": "sarah.miller@acmeglobal.com"}	2026-11-13 13:39:37.403
c8802c48-990b-4001-ab0e-e0e193683056	0dc6e08d-977f-4b86-8b65-254f755ff8a3	\N	USER_LOGGED_IN	USER	ce3b08df-2710-4f02-a106-c99f46955a7d	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794489404585@competitor.com"}	2026-11-12 13:16:45.112
dfc7ed94-7810-4be8-ab0e-6b58193bfa2f	d387a7c5-e890-4083-b504-52b056756fac	\N	USER_LOGGED_IN	USER	9563b854-140c-4b88-af72-fe53724e9d8a	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794489432574@competitor.com"}	2026-11-12 13:17:13.11
80f755c1-6c5e-497a-87bb-0094e61fd9c8	2adeebea-d4bf-4261-9963-aa5373b915fe	\N	USER_LOGGED_IN	USER	dbd93241-8547-40af-8219-fcf70a86ee00	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794489478486@competitor.com"}	2026-11-12 13:17:59.011
d79cd682-5d05-4b48-a99e-e0d134fdcaf5	0c4eab0f-cbf8-4083-8496-0aa46a0381ab	\N	USER_LOGGED_IN	USER	8609e82f-bdba-4850-ad72-4905fcb2ba89	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794489678291@competitor.com"}	2026-11-12 13:21:18.966
1c5e507c-9fd1-4d2d-9676-4ee08f339230	a141f16d-4540-4063-91fd-d9fe34355306	\N	USER_LOGGED_IN	USER	f10a41de-8dab-4a63-bc59-d8ead7fea154	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794489707850@competitor.com"}	2026-11-12 13:21:48.404
cb9f4140-f10c-4cf0-b39a-1a54291e1e79	098b6dca-f764-498b-b400-9f7762114726	\N	USER_LOGGED_IN	USER	1c689e99-216e-4780-987c-d7cb324ed139	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794492000406@competitor.com"}	2026-11-12 14:00:02.155
ec9b8cfa-2c1d-4093-b749-80d56fd622bb	1f547163-057e-414f-aa8a-438b97abb54d	\N	USER_LOGGED_IN	USER	ad0daf7b-5434-4828-bab8-6203b6f4e566	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794549499691@competitor.com"}	2026-11-13 05:58:20.285
0629ff66-8677-4448-97f1-f17caa88dedb	12be5853-fe3d-4159-a741-6676336420a5	\N	USER_LOGGED_IN	USER	aab8f45c-d02c-44b0-85f8-cc0844c9da80	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794550308510@competitor.com"}	2026-11-13 06:11:49.081
099068d4-b4a6-4e8e-b053-67e469c3a679	fe08e21a-3a67-4296-abc6-7694dcf6a242	\N	USER_LOGGED_IN	USER	b0499dda-13ba-4f38-9072-1a3a23a3af3f	SUCCESS	::1	node	{"email": "competitor-1794550429834@other.com"}	2026-11-13 06:13:50.105
df0b9b20-d2ba-46b4-8f74-3064b60822ea	bf346379-4baa-4fa5-a2cb-6b7878cbe8db	\N	USER_LOGGED_IN	USER	1b14d8a3-d568-4585-8ad8-b31b5e9d058d	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794550462918@competitor.com"}	2026-11-13 06:14:23.561
c4afe7e5-1140-4adf-9d75-20de838a2bb1	60a5c25f-04b6-4ebe-b48e-06ab0947991b	\N	USER_LOGGED_IN	USER	ffa64eb1-1057-4b38-9ac3-8f6da4202157	SUCCESS	::1	node	{"email": "competitor-1794550478065@other.com"}	2026-11-13 06:14:38.901
dfa4eb9c-59f9-4a4d-ba82-1398ff9bb701	edc3ef9b-01e4-4124-89c1-0937abd5c828	\N	USER_LOGGED_IN	USER	2887a872-9bef-43f6-ad75-c05ffe0722ce	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794551057810@competitor.com"}	2026-11-13 06:24:18.379
377e8549-0749-4221-b398-2079f6178688	318b954f-59ae-4d8f-8aa0-f41bd0071080	\N	USER_LOGGED_IN	USER	93f2e68f-70e4-449c-9048-d3c53b29f402	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794553775600@competitor.com"}	2026-11-13 07:09:36.155
beba1a43-6be4-49bb-94c7-c51ff8b315f0	8ddc723f-61d8-4fc9-9755-5600a868dcee	\N	USER_LOGGED_IN	USER	b57545f9-bcfa-4027-b22b-a8e05f8a00cd	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794554874090@competitor.com"}	2026-11-13 07:27:54.637
beb3c4ff-568e-4862-90c2-ba705cb46f52	28a1ead7-6bc8-46d0-be94-c21aeb4a21fa	\N	USER_LOGGED_IN	USER	fe1cf6f0-c086-494f-82c4-af33eca599f4	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794555214411@competitor.com"}	2026-11-13 07:33:34.967
1d2eb6c5-16a7-4efb-b357-a223ac392086	afa69125-fbf8-4724-a945-dde3fc056b94	\N	USER_LOGGED_IN	USER	0babfd48-dae7-445d-9e1f-23d9b296c209	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794556506296@competitor.com"}	2026-11-13 07:55:06.876
ca461504-dea5-41ae-af67-39f6ad15020f	794458ff-e3cc-4685-a602-ea184fb8c8ad	\N	USER_LOGGED_IN	USER	50eb9144-815a-43c3-b170-0737c3e86c0f	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794562000540@competitor.com"}	2026-11-13 09:26:41.125
8faf6044-15da-4524-b295-e462ccb6a6c2	2daed82d-6cf7-460c-8afd-8f1b8854a922	\N	USER_LOGGED_IN	USER	897cef86-9b2d-48e1-ac4d-e30b07350316	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794562504526@competitor.com"}	2026-11-13 09:35:05.135
5a4d6893-c3f2-4198-9ad5-1425220e20c3	1fe0c920-57b2-478c-a98e-efcf5655599f	\N	USER_LOGGED_IN	USER	9565d20c-103c-4867-a714-e4b914682411	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794564489867@competitor.com"}	2026-11-13 10:08:10.458
cc8b4a76-a3b9-4e1d-a599-db3950cc82c9	098d5b0a-9b39-475b-a884-6c9bc30a4e17	\N	USER_LOGGED_IN	USER	cf1f1186-a6e7-4598-881a-9c95ff637eaa	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794565139590@competitor.com"}	2026-11-13 10:19:00.171
cf333d56-a865-45f8-a9fb-9fc2760cb2f1	beecf5bc-524d-4b17-a815-3a58909ef28e	\N	USER_LOGGED_IN	USER	13a44669-08ab-4377-8b95-47bf38af2f33	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794568664392@competitor.com"}	2026-11-13 11:17:44.962
db7a0e4d-ea65-424c-a34c-32171bafed86	409aaa0e-216e-4123-8b22-56d0264c0b33	\N	USER_LOGGED_IN	USER	8cb8dabe-fbe0-47ad-bba7-230bee9953bc	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794571544036@competitor.com"}	2026-11-13 12:05:44.639
aabed63d-e1f9-4238-9257-66b5c65e5af5	f2ff7b6c-9504-4ccd-952d-2a87ee3cf3fc	\N	USER_LOGGED_IN	USER	873df37b-047b-497a-bb96-47097fd677b3	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794574621020@competitor.com"}	2026-11-13 12:57:01.684
126d71db-7264-4677-b475-f0f8bd7449a1	e25ce8d3-236d-4a9d-923f-87164e1c661d	\N	USER_LOGGED_IN	USER	677b032d-8f44-4701-9fed-ed0b29a3aed4	SUCCESS	::ffff:127.0.0.1	node	{"email": "tenant-b-1794577150748@competitor.com"}	2026-11-13 13:39:11.338
\.


--
-- Data for Name: backlink_history; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.backlink_history (id, backlink_id, previous_status, new_status, http_status, rel_attribute, anchor_text, reason, recorded_at) FROM stdin;
3e48ce70-2e04-44a1-9b21-65958612a441	bl-demo-05	ACTIVE	LOST	404	dofollow	read full benchmark analysis	Source page is no longer accessible (404)	2026-11-14 09:46:28.154
849dcd48-3dd6-4a56-b63e-a44343399011	bl-demo-04	ACTIVE	LOST	404	dofollow	documentation & API specs	Source page is no longer accessible (404)	2026-11-14 10:38:15.574
\.


--
-- Data for Name: backlinks; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.backlinks (id, website_id, source_url, source_domain, target_url, anchor_text, attributes, provider, status, first_seen_at, last_seen_at, organization_id, anchor_category, rel_attribute, http_status, verification_result, last_verified_at, created_at, updated_at) FROM stdin;
bl-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	https://techcrunch.com/2026/08/top-marketing-ai-startups	techcrunch.com	https://www.mywplan.com/	MyWPlan autonomous growth platform	{dofollow}	CSV_IMPORT	ACTIVE	2026-11-14 09:21:37.429	2026-11-14 09:21:37.429	org-growthpilot-demo-01	BRANDED	dofollow	\N	\N	\N	2026-11-14 09:21:37.429	2026-11-14 09:21:37.429
bl-demo-02	0849b9db-d0a3-48c9-8ff2-f6c98523981e	https://searchenginejournal.com/modern-crawl-health-audits	searchenginejournal.com	https://www.mywplan.com/features	modern real-time crawler	{dofollow}	CSV_IMPORT	ACTIVE	2026-11-14 09:21:37.432	2026-11-14 09:21:37.432	org-growthpilot-demo-01	EXACT_MATCH	dofollow	\N	\N	\N	2026-11-14 09:21:37.432	2026-11-14 09:21:37.432
bl-demo-03	0849b9db-d0a3-48c9-8ff2-f6c98523981e	https://forbes.com/business/innovations-in-b2b-saas	forbes.com	https://www.mywplan.com/	GrowthPilot intelligence engine	{nofollow}	CSV_IMPORT	ACTIVE	2026-11-14 09:21:37.434	2026-11-14 09:21:37.434	org-growthpilot-demo-01	BRANDED	nofollow	\N	\N	\N	2026-11-14 09:21:37.434	2026-11-14 09:21:37.434
bl-demo-05	0849b9db-d0a3-48c9-8ff2-f6c98523981e	https://dev.to/engineering/building-high-throughput-crawlers	dev.to	https://www.mywplan.com/blog	read full benchmark analysis	{dofollow}	CSV_IMPORT	LOST	2026-11-14 09:21:37.437	2026-11-14 09:21:37.437	org-growthpilot-demo-01	PARTIAL_MATCH	dofollow	404	Source page returned HTTP 404 Not Found.	2026-11-14 09:46:28.163	2026-11-14 09:21:37.437	2026-11-14 09:46:28.164
bl-demo-04	0849b9db-d0a3-48c9-8ff2-f6c98523981e	https://github.com/growthpilot/awesome-marketing-tools	github.com	https://www.mywplan.com/docs	documentation & API specs	{dofollow}	CSV_IMPORT	LOST	2026-11-14 09:21:37.436	2026-11-14 09:21:37.436	org-growthpilot-demo-01	GENERIC	dofollow	404	Source page returned HTTP 404 Not Found.	2026-11-14 10:38:15.577	2026-11-14 09:21:37.436	2026-11-14 10:38:15.579
\.


--
-- Data for Name: brands; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.brands (id, organization_id, name, market, language, tags, created_at, updated_at) FROM stdin;
brand-acme-cloud	org-growthpilot-demo-01	Acme Cloud Platform	North America	en	{B2B,SaaS,Cloud}	2026-11-12 09:39:33.827	2026-11-12 09:39:33.827
49949786-7991-4508-914d-7d7e15673f91	6812a468-c31a-40f2-9bf0-8de61c01cd5f	Enterprise Brand A	\N	en	{}	2026-11-12 09:54:09.167	2026-11-12 09:54:09.167
d3bcd828-5dac-4725-8b6f-f85e2a1857a2	422b13d0-5532-44c9-910f-aa489badd8e1	Enterprise Brand A	\N	en	{}	2026-11-12 10:16:51.239	2026-11-12 10:16:51.239
9d7e7f25-d0d6-4e2b-a998-e94e42a00edb	6e6ce481-d728-4df8-aea2-ee6ff8153a60	Enterprise Brand A	\N	en	{}	2026-11-12 10:31:28.523	2026-11-12 10:31:28.523
68909964-d0c6-48c1-a648-69f34e31ec8a	468c3eb2-f71d-4c5a-8cc0-43da661818e2	Enterprise Brand A	\N	en	{}	2026-11-12 10:32:09.623	2026-11-12 10:32:09.623
5b0257f1-36fe-4295-b714-ca280212e36e	387e03e2-2ca2-4815-8dac-26dc11ebfd08	Enterprise Brand A	\N	en	{}	2026-11-12 10:32:48.204	2026-11-12 10:32:48.204
af051d36-00e6-4db7-96d3-0bedabaf1da0	d49afefd-6104-43af-9549-9fc39641da2d	Enterprise Brand A	\N	en	{}	2026-11-12 11:08:57.43	2026-11-12 11:08:57.43
880103cf-e740-4eea-948a-f82455851cb7	af8c1ebc-be0a-44e2-9684-5fff5687f3b4	Enterprise Brand A	\N	en	{}	2026-11-12 11:09:52.634	2026-11-12 11:09:52.634
866782aa-987f-4e17-bc7c-af1cd10806af	ecf40247-5127-4947-9700-2b1ab903180d	Enterprise Brand A	\N	en	{}	2026-11-12 11:34:38.188	2026-11-12 11:34:38.188
64dc0268-6486-432c-92bc-39702f73e5a7	2082231f-e929-42b1-9335-b4c418bc312b	Enterprise Brand A	\N	en	{}	2026-11-12 12:51:58.03	2026-11-12 12:51:58.03
2854b92d-dc43-448b-ab9d-708af801cedf	31e718ff-6104-4d9d-80a9-2efe829ea287	Enterprise Brand A	\N	en	{}	2026-11-12 12:52:46.588	2026-11-12 12:52:46.588
3815a21d-4f59-41ab-af79-16271cdeda70	f3ada2e9-136c-4829-b98f-9ff07d88a0a6	Enterprise Brand A	\N	en	{}	2026-11-12 12:53:23.356	2026-11-12 12:53:23.356
2f5beaa2-32cb-4ecc-a8b1-75e503c40ffe	a794456e-aeda-49bc-9cf8-bb39382b2fb5	Enterprise Brand A	\N	en	{}	2026-11-12 13:14:58.901	2026-11-12 13:14:58.901
ddb278fe-a6b6-4314-b615-e336bf332871	63224157-a7cd-43f2-8ef4-14686d2bdc79	Enterprise Brand A	\N	en	{}	2026-11-12 13:21:18.379	2026-11-12 13:21:18.379
316de666-cbcf-4066-8524-b38e9d558223	96bba7df-bb90-42bd-8eb4-585a313b5db4	Enterprise Brand A	\N	en	{}	2026-11-12 13:58:35.681	2026-11-12 13:58:35.681
6434c1c7-a989-4fa6-a78e-fbc464f7d843	4675a24d-e266-4d4a-889a-309a282d1e03	Enterprise Brand A	\N	en	{}	2026-11-13 05:10:07.05	2026-11-13 05:10:07.05
22d76c81-8315-4e1e-9af2-537892e1068f	4f82700c-5d0b-4220-88f7-ad6c326d9e63	Enterprise Brand A	\N	en	{}	2026-11-13 05:57:30.618	2026-11-13 05:57:30.618
50f369e9-5709-4e88-9b7c-82bed418e22a	d019c819-6fe9-4c9d-b9e6-478949bd6f97	Enterprise Brand A	\N	en	{}	2026-11-13 06:14:01.019	2026-11-13 06:14:01.019
8de3cb65-35c9-4fcb-8cde-bb2335de75de	1d2fb2c2-36ac-4bce-8300-5af72f3addd8	Enterprise Brand A	\N	en	{}	2026-11-13 06:23:54.085	2026-11-13 06:23:54.085
c8b5da52-cd25-41af-9182-4e5569a67330	9f9e10a8-229f-468b-8c9f-8febffba47ba	Enterprise Brand A	\N	en	{}	2026-11-13 07:09:05.165	2026-11-13 07:09:05.165
2ae62359-0bee-4230-a1b3-c03e9699168f	b47ae7e6-32f0-4c23-9efd-d7485417c131	Enterprise Brand A	\N	en	{}	2026-11-13 07:09:43.833	2026-11-13 07:09:43.833
1352c403-7e54-43f8-9241-269e4c421819	ed00b976-280a-40b7-927c-7cb4984a0f0d	Enterprise Brand A	\N	en	{}	2026-11-13 07:27:39.286	2026-11-13 07:27:39.286
6d11183b-54ae-4201-95e5-66ad72444918	42ca1fc1-daea-43ee-ad9a-4a7b17782bc0	Enterprise Brand A	\N	en	{}	2026-11-13 07:33:20.499	2026-11-13 07:33:20.499
dc58e74b-4d95-44d7-9c5a-dc29a3787e2d	7bb5a7dc-ab15-4055-bfb9-e5cb37042d09	Enterprise Brand A	\N	en	{}	2026-11-13 07:55:13.997	2026-11-13 07:55:13.997
38621e83-9203-45c6-9928-94edd2e52574	ee2eaac5-d987-42b5-97d5-b0b2062d4e51	Enterprise Brand A	\N	en	{}	2026-11-13 09:23:21.412	2026-11-13 09:23:21.412
f403a05b-4e8a-48f7-8c3e-4082e34b135c	f8242a61-d198-4414-ae17-8c4e98fdb758	Enterprise Brand A	\N	en	{}	2026-11-13 09:26:05.129	2026-11-13 09:26:05.129
e3ce80a7-7835-4b00-a392-9e6c9d5ac199	4c6beff6-9426-412f-8432-fe952e403f49	Enterprise Brand A	\N	en	{}	2026-11-13 09:34:45.579	2026-11-13 09:34:45.579
66696a94-f132-48e9-8fdb-2cf7df0db3f0	fa564d44-5c7c-47f1-a73c-d085e3cb1469	Enterprise Brand A	\N	en	{}	2026-11-13 10:01:06.907	2026-11-13 10:01:06.907
b25f2299-b071-4348-bec7-8f4000f4d2ea	3c881021-631a-4e61-b5f5-74a806b56ad8	Enterprise Brand A	\N	en	{}	2026-11-13 10:08:31.838	2026-11-13 10:08:31.838
08d42f64-ad0a-433e-81e9-805625216462	e6f1afe2-ddf6-4778-bed1-0c95883c5db7	Enterprise Brand A	\N	en	{}	2026-11-13 10:18:39.336	2026-11-13 10:18:39.336
7d0bbaa6-dcc6-4524-88c7-4766d4be5222	d28b2bd5-a4c8-4b98-b1c9-03b12596eae4	Enterprise Brand A	\N	en	{}	2026-11-13 11:17:15.145	2026-11-13 11:17:15.145
747d4b75-c660-4797-847f-5e053c9a9247	5284f257-e33b-49e0-b98b-23d2a173b020	Enterprise Brand A	\N	en	{}	2026-11-13 11:31:16.086	2026-11-13 11:31:16.086
d50dcdb2-bf28-44d9-95fa-c02d907f34b4	d33d4551-c14b-472d-8edf-2df8d787f972	Enterprise Brand A	\N	en	{}	2026-11-13 11:38:31.242	2026-11-13 11:38:31.242
16221455-87a3-409e-b607-798e5ba35570	d52adb5b-903c-420a-93b7-4711f463177c	Enterprise Brand A	\N	en	{}	2026-11-13 11:41:05.011	2026-11-13 11:41:05.011
29bb9e32-a8b6-4136-b6e7-bee966871145	18624d76-3ffc-4c6b-8578-39533157bcd6	Enterprise Brand A	\N	en	{}	2026-11-13 12:04:43.221	2026-11-13 12:04:43.221
56c22acf-73da-4ee0-88d3-416c99a505a8	d161646a-ca1b-4be3-9a6f-81ab9771f5de	Enterprise Brand A	\N	en	{}	2026-11-13 12:55:45.542	2026-11-13 12:55:45.542
fed8b985-5f46-48b5-91f3-ed0e5b599775	1d34cfc3-8903-473f-9919-9e6f90629001	Enterprise Brand A	\N	en	{}	2026-11-13 12:56:08.594	2026-11-13 12:56:08.594
2b4edc4a-bdc6-4221-8047-0d1f635d06bc	39067caf-0c7f-4030-b3b0-448b02594ea0	Enterprise Brand A	\N	en	{}	2026-11-13 13:38:24.305	2026-11-13 13:38:24.305
bc6509c3-8d91-4178-98c9-a5759c14dd97	f3ab0521-b73f-4cb9-aa63-ed162e7f6c5d	Enterprise Brand A	\N	en	{}	2026-11-13 13:39:26.407	2026-11-13 13:39:26.407
\.


--
-- Data for Name: campaigns; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.campaigns (id, organization_id, name, channel, goal, budget_micros, currency, start_date, end_date, status, owner_id, created_at, updated_at) FROM stdin;
f61f1107-2168-4508-883c-17586638b606	org-growthpilot-demo-01	MyWPlan - DIY Wealth Search	PAID_ADS	\N	1500000000	USD	2026-10-15	\N	ACTIVE	\N	2026-11-14 11:59:08.49	2026-11-14 11:59:08.49
camp-01	org-growthpilot-demo-01	Q4 Enterprise Cloud Acceleration	MULTI_CHANNEL	LEAD_GENERATION	45000000000	USD	2026-10-01	2026-12-31	ACTIVE	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-12 09:39:33.851	2026-11-18 09:07:33.085
camp-q4-acceleration	org-growthpilot-demo-01	Q4 Enterprise Cloud Acceleration	MULTI_CHANNEL	LEAD_GENERATION	50000000000	USD	2026-10-01	2026-12-31	ACTIVE	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-14 09:22:31.692	2026-11-18 09:07:33.085
\.


--
-- Data for Name: competitor_analysis_runs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.competitor_analysis_runs (id, organization_id, website_id, competitor_domain_id, analysis_type, status, job_id, started_at, completed_at, failure_reason, provider, provider_cost, provider_request_count, metrics_summary, created_at) FROM stdin;
24df08de-b007-4995-ba9c-62e4d30f33ab	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	60a3e081-a131-4039-801a-dddeb9500d48	FULL	COMPLETED	\N	2026-11-18 08:38:21.905	2026-11-18 08:38:53.803	\N	DATAFORSEO	0.0000	2	{"backlinkGapsFound": 3, "keywordsDiscovered": 5, "contentPagesAudited": 1, "opportunitiesGenerated": 6}	2026-11-18 08:38:21.884
\.


--
-- Data for Name: competitor_backlink_gaps; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.competitor_backlink_gaps (id, competitor_domain_id, referring_domain, domain_authority, competitor_links_count, user_links_count, target_competitor_url, data_source, discovered_at) FROM stdin;
57169c80-27e8-4a85-b272-119d0b31269e	60a3e081-a131-4039-801a-dddeb9500d48	cloudcomputing-digest.org	68	4	0	https://castingcall.in/cloud-orchestration	SYNTHETIC	2026-11-18 08:38:53.791
d4eca382-5b60-4edf-a0b4-a3f25eb399b4	60a3e081-a131-4039-801a-dddeb9500d48	devops-weekly-newsletter.io	54	2	0	https://castingcall.in/blog/k8s-cost-optimization	SYNTHETIC	2026-11-18 08:38:53.795
bac80d29-1fbb-4b2b-955d-27e9dd9528ad	60a3e081-a131-4039-801a-dddeb9500d48	enterprise-tech-trends.com	72	5	0	https://castingcall.in/governance-framework	SYNTHETIC	2026-11-18 08:38:53.797
\.


--
-- Data for Name: competitor_content_audits; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.competitor_content_audits (id, competitor_domain_id, keyword, competitor_url, user_url, crawl_status, failure_reason, competitor_title, competitor_meta_desc, competitor_word_count, competitor_h1_count, competitor_h2_count, competitor_schema_types, competitor_internal_links, competitor_external_links, user_title, user_meta_desc, user_word_count, user_h1_count, user_h2_count, user_schema_types, user_internal_links, user_external_links, comparison_summary, audited_at) FROM stdin;
ef4f94f7-b565-4647-8dbf-fc8716d0827c	60a3e081-a131-4039-801a-dddeb9500d48	enterprise cloud orchestration	https://castingcall.in/cloud-orchestration	https://web.bookmyaudition.com/solutions/cloud-orchestration	SUCCESS	\N	castingcall.in	Find the best information and most relevant links on all topics related to castingcall.in.	0	0	0	{}	0	0	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	14	1	0	{}	0	0	{"hasUserMeta": true, "schemaOverlap": [], "wordCountDelta": 14, "hasCompetitorMeta": true}	2026-11-18 08:38:53.781
\.


--
-- Data for Name: competitor_domains; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.competitor_domains (id, organization_id, website_id, domain, name, status, first_tracked_at, last_analyzed_at, metadata) FROM stdin;
1e76a8a4-8856-444f-9f92-26a7b49c942a	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	bollywoodcasting.com	Bollywood Casting	ACTIVE	2026-11-18 08:37:20.901	\N	{"overview": "Platform dedicated to Bollywood film auditions, offering talent listings and casting call submissions.", "gapPoints": {"vulnerabilities": ["Higher pricing tier", "Complex legacy interface"], "untappedOpportunities": ["Modern AI workflows", "Agile responsive support"], "missingFeaturesOrContent": ["Detailed integration guides", "Lightweight pricing options"]}, "threatLevel": "DIRECT_RIVAL", "whatTheyUse": {"conversionHooks": ["Free trial premium listing for casting directors", "Success‑story showcase carousel"], "marketingAndSeo": ["Targeted Google Ads on Bollywood keywords", "Instagram influencer partnerships", "SEO‑optimized blog on film casting trends"], "techAndFeatures": ["Online casting call submissions", "Portfolio video hosting", "Paid premium listings for talent"]}, "discoveredBy": "GROQ_NEURAL_ENGINE", "overlapScore": 85, "howToBeatThem": {"actionSteps": ["1. Publish comparison landing pages.", "2. Target their branded keywords.", "3. Emphasize speed and affordability."], "recommendedTask": {"title": "Launch Competitor Outranking Campaign vs Bollywood Casting", "priority": "MEDIUM", "description": "Execute SEO and content strategy to target bollywoodcasting.com keyword gaps."}, "targetContentIdea": {"title": "Top 5 Reasons to Choose WEB Over Competitors", "contentFormat": "Comparison Hub & In-Depth Review", "targetKeyword": "Bollywood Casting alternatives"}, "strategicAdvantage": "Deliver faster time-to-value and superior AI-assisted execution."}}
60a3e081-a131-4039-801a-dddeb9500d48	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	castingcall.in	Casting Call India	ACTIVE	2026-11-18 08:37:20.878	2026-11-18 08:38:53.801	{"overview": "India‑focused casting platform that connects actors with casting directors through searchable audition listings.", "gapPoints": {"vulnerabilities": ["Outdated UI/UX", "Limited social‑media integration for talent showcases", "Slow page load times on mobile"], "untappedOpportunities": ["Live virtual audition streaming", "AI‑driven role‑matching recommendations"], "missingFeaturesOrContent": ["Comprehensive industry salary guide", "Regional‑language audition filters"]}, "threatLevel": "DIRECT_RIVAL", "whatTheyUse": {"conversionHooks": ["Free talent registration", "Featured casting director listings", "Instant audition alert subscription"], "marketingAndSeo": ["Keyword‑optimized blog on audition tips", "YouTube tutorial series", "Local SEO for city‑specific casting calls"], "techAndFeatures": ["Searchable audition database", "Talent profile builder", "Mobile app with push alerts", "Email notification system"]}, "discoveredBy": "GROQ_NEURAL_ENGINE", "overlapScore": 92, "howToBeatThem": {"actionSteps": ["1. Develop and launch an AI‑powered audition recommendation engine that matches talent profiles to suitable roles.", "2. Release a multilingual mobile app with real‑time push notifications for new auditions.", "3. Produce a weekly SEO‑optimized video series featuring interviews with top casting directors and audition success stories."], "recommendedTask": {"title": "Launch AI Recommendation Feature", "priority": "HIGH", "description": "Build, test, and integrate an AI matching algorithm; pilot with a select talent group; promote via email, social, and on‑site banners."}, "targetContentIdea": {"title": "The Ultimate Comparison: BookMyAudition vs Casting Call India – Which Platform Gets You Auditioned Faster?", "contentFormat": "Comparison Hub & In-Depth Guide", "targetKeyword": "BookMyAudition vs Casting Call India"}, "strategicAdvantage": "Leverage a modern tech stack, AI‑driven matching, and richer multilingual content to become the definitive hub for Indian performers."}}
6124515e-4ef0-46ca-bc48-23dcd939a734	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	castingbay.com	Casting Bay	ACTIVE	2026-11-18 08:43:30.237	\N	{"overview": "A digital casting portal that lists auditions for Bollywood, regional cinema, TV serials and advertising, focusing heavily on video‑based talent showcases.", "gapPoints": {"vulnerabilities": ["High churn on subscription model", "Limited content for non‑Hindi markets", "User interface feels cluttered"], "untappedOpportunities": ["AI‑generated audition scripts for talent prep", "Localized community forums per state language"], "missingFeaturesOrContent": ["Comprehensive audition preparation guides", "Live Q&A webinars with casting directors"]}, "threatLevel": "DIRECT_RIVAL", "whatTheyUse": {"conversionHooks": ["30‑day free premium trial for casting directors", "Referral bonuses for talent who bring new members"], "marketingAndSeo": ["Aggressive backlink campaign from film‑school blogs", "Targeted Google Ads on \\"casting calls\\" keywords", "Instagram reels featuring audition snippets"], "techAndFeatures": ["Video‑first talent portfolios", "Live chat between talent and casting directors", "Subscription tiers for premium audition access"]}, "discoveredBy": "GROWTHPILOT_NEURAL_ENGINE", "overlapScore": 88, "howToBeatThem": {"actionSteps": ["1. Redesign the talent dashboard with a minimalist layout and faster navigation.", "2. Add regional language filters (Tamil, Telugu, Marathi, etc.) and localized content hubs.", "3. Publish a weekly “Casting Director Masterclass” webinar series and archive it for SEO."], "recommendedTask": {"title": "Multilingual Content Expansion Initiative", "priority": "MEDIUM", "description": "Create dedicated landing pages and blog posts in the top 5 regional languages, optimized for local audition keywords."}, "targetContentIdea": {"title": "Regional Audition Playbook 2025: How to Land Roles in Tamil, Telugu & Marathi Cinema", "contentFormat": "Guide & Downloadable Checklist", "targetKeyword": "regional cinema auditions India"}, "strategicAdvantage": "Offer a cleaner UI, multilingual support, and free high‑value educational resources to attract talent that abandons Casting Bay."}}
d45e962d-8341-4125-b79d-549e76ee10df	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	starnow.co.in	StarNow India	ACTIVE	2026-11-18 08:43:30.256	\N	{"overview": "The Indian arm of the global talent marketplace StarNow, connecting performers with casting calls for film, TV, theatre and commercials across India.", "gapPoints": {"vulnerabilities": ["Generic global branding dilutes local relevance", "Higher pricing for premium features", "Limited focus on Bollywood‑specific nuances"], "untappedOpportunities": ["Partnerships with Indian film schools", "Exclusive backstage access content for Indian festivals"], "missingFeaturesOrContent": ["Localized salary benchmarks for Indian talent", "Community‑driven audition feedback system"]}, "threatLevel": "DIRECT_RIVAL", "whatTheyUse": {"conversionHooks": ["Free basic profile, paid premium visibility boost", "Success‑story case studies featured on homepage"], "marketingAndSeo": ["Strong brand authority backlinks, PR releases for major casting events", "Targeted LinkedIn outreach to casting directors", "SEO clusters around \\"modeling auditions\\" and \\"film casting\\""], "techAndFeatures": ["Global talent database with advanced search filters", "Automated audition reminder system", "Integrated portfolio analytics"]}, "discoveredBy": "GROWTHPILOT_NEURAL_ENGINE", "overlapScore": 85, "howToBeatThem": {"actionSteps": ["1. Launch a \\"Bollywood Insider\\" badge program offering discounted premium slots for students of top Indian film schools.", "2. Publish monthly salary & compensation reports specific to Indian acting, dancing and singing markets.", "3. Introduce a peer‑review feedback loop where audition participants can rate casting experiences, boosting trust."], "recommendedTask": {"title": "Film‑School Partnership Outreach", "priority": "HIGH", "description": "Negotiate co‑branding agreements with at least three leading Indian film institutes to embed BookMyAudition resources into their curricula."}, "targetContentIdea": {"title": "Bollywood Salary Guide 2025: What Actors, Dancers & Singers Really Earn", "contentFormat": "Data‑Driven Report & Interactive Calculator", "targetKeyword": "Bollywood actor salary guide"}, "strategicAdvantage": "Capitalize on hyper‑local branding, lower‑cost premium options, and exclusive collaborations with Indian film institutes."}}
3a8e9c3a-75b3-4d21-b280-5a437b44f261	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	castingnetworks.com	Casting Networks	ACTIVE	2026-11-18 08:51:31.295	\N	{"overview": "A global casting platform connecting talent with casting directors, with a strong presence in Bollywood.", "gapPoints": {"vulnerabilities": ["Limited localized Indian language support", "Higher subscription fees for talent"], "untappedOpportunities": ["Regional language audition listings", "Partnerships with Indian film schools"], "missingFeaturesOrContent": ["Live virtual audition rooms", "Comprehensive Bollywood-specific casting news"]}, "threatLevel": "DIRECT_RIVAL", "whatTheyUse": {"conversionHooks": ["Free talent profile signup", "Instant audition alerts via SMS", "Limited-time premium subscription discount"], "marketingAndSeo": ["Keyword-optimized blog posts on audition tips", "YouTube tutorial series", "Paid search for 'casting calls India'"], "techAndFeatures": ["Online casting call database", "Talent profile videos", "Integrated scheduling tool", "Mobile app (iOS/Android)"]}, "discoveredBy": "GROWTHPILOT_NEURAL_ENGINE", "overlapScore": 90, "howToBeatThem": {"actionSteps": ["1. Build a mobile app with regional language support and push notifications for local auditions.", "2. Launch a content hub with SEO‑optimized guides on 'How to ace Bollywood auditions' targeting long‑tail Indian keywords.", "3. Offer a free premium trial for the first 30 days and partner with top Indian acting institutes for exclusive audition feeds."], "recommendedTask": {"title": "Regional Language Mobile App Launch", "priority": "HIGH", "description": "Develop and release iOS/Android app with Hindi, Tamil, Telugu interfaces, integrate push notifications for new casting calls, and promote via Indian acting schools."}, "targetContentIdea": {"title": "The Ultimate Guide to Bollywood Auditions 2024: Platforms Compared & Insider Tips", "contentFormat": "Comparison Hub & In-Depth Guide", "targetKeyword": "Bollywood audition platforms"}, "strategicAdvantage": "Leverage hyper‑local focus, lower cost, and exclusive Bollywood partnerships to outpace Casting Networks in India."}}
e18c4b24-cda4-49bf-84aa-1c1f56d27489	org-growthpilot-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	mint.com	Mint	ACTIVE	2026-11-18 08:57:38.423	\N	{"overview": "Free budgeting and expense‑tracking tool that aggregates bank accounts, credit cards, and bills for consumers.", "gapPoints": {"vulnerabilities": ["Limited long‑term wealth planning tools", "No comprehensive goal‑based planning module"], "untappedOpportunities": ["Integrating insurance and life‑goal tracking", "Advanced retirement projection"], "missingFeaturesOrContent": ["Holistic net‑worth dashboard", "AI‑driven financial forecasts"]}, "threatLevel": "DIRECT_RIVAL", "whatTheyUse": {"conversionHooks": ["Free instant account sync signup", "Gamified budgeting challenges"], "marketingAndSeo": ["High‑volume keyword targeting for budgeting and credit score", "Finance‑tips content hub", "Bank partnership integrations"], "techAndFeatures": ["Automatic transaction categorization", "Bill reminders", "Free credit score monitoring"]}, "discoveredBy": "GROWTHPILOT_NEURAL_ENGINE", "overlapScore": 88, "howToBeatThem": {"actionSteps": ["1. Publish a pillar guide comparing Mint vs MyWPlan focusing on long‑term planning.", "2. Implement an AI‑driven net‑worth forecasting tool.", "3. Run targeted PPC ads on keywords like 'wealth planning software' and 'goal based budgeting'."], "recommendedTask": {"title": "Launch a 'Financial Freedom Challenge' campaign", "priority": "HIGH", "description": "Create a 30‑day challenge encouraging users to set and track a major financial goal using MyWPlan, promoted via email and social media."}, "targetContentIdea": {"title": "Mint vs MyWPlan: Which Platform Gives You True Financial Freedom?", "contentFormat": "Comparison Hub & In-Depth Guide", "targetKeyword": "mint vs mywplan"}, "strategicAdvantage": "Offer deeper wealth‑planning and goal‑tracking features beyond budgeting, positioning MyWPlan as the only all‑in‑one DIY wealth planner."}}
f5b58dd1-dbc5-4eb1-ad46-1a92ded742cc	org-growthpilot-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	personalcapital.com	Personal Capital	ACTIVE	2026-11-18 08:57:38.442	\N	{"overview": "Free financial dashboard with paid advisory services, focusing on investment tracking and retirement planning.", "gapPoints": {"vulnerabilities": ["Paid advisory services can be cost‑prohibitive", "Interface can be complex for non‑investors"], "untappedOpportunities": ["Simplified DIY planning for non‑investors", "Insurance and life‑goal modules"], "missingFeaturesOrContent": ["Comprehensive insurance tracking", "Holistic life‑goal planning"]}, "threatLevel": "DIRECT_RIVAL", "whatTheyUse": {"conversionHooks": ["Free dashboard after email signup", "Invitation to paid advisory services"], "marketingAndSeo": ["SEO for 'retirement calculator' and 'investment tracker'", "Thought‑leadership articles", "Webinars"], "techAndFeatures": ["Investment account aggregation", "Retirement planner", "Fee analyzer"]}, "discoveredBy": "GROWTHPILOT_NEURAL_ENGINE", "overlapScore": 92, "howToBeatThem": {"actionSteps": ["1. Publish comparison landing pages.", "2. Target their branded keywords.", "3. Emphasize speed and affordability."], "recommendedTask": {"title": "Launch Competitor Outranking Campaign vs Personal Capital", "priority": "MEDIUM", "description": "Execute SEO and content strategy to target personalcapital.com keyword gaps."}, "targetContentIdea": {"title": "Top 5 Reasons to Choose MYWPLAN Over Competitors", "contentFormat": "Comparison Hub & In-Depth Review", "targetKeyword": "Personal Capital alternatives"}, "strategicAdvantage": "Deliver faster time-to-value and superior AI-assisted execution."}}
\.


--
-- Data for Name: competitor_keyword_rankings; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.competitor_keyword_rankings (id, competitor_domain_id, keyword, search_intent, search_volume, keyword_difficulty, cpc, competitor_rank, competitor_url, user_rank, user_url, gap_category, search_engine, country, language, device, data_source, observed_at) FROM stdin;
5a8f704b-43b4-4d27-b8a0-0339e38c348f	60a3e081-a131-4039-801a-dddeb9500d48	enterprise cloud orchestration	COMMERCIAL	5400	48	8.50	2	https://castingcall.in/cloud-orchestration	14	https://web.bookmyaudition.com/solutions/cloud-orchestration	RANKING_OPPORTUNITY	google	us	en	desktop	SYNTHETIC	2026-11-18 08:38:21.917
ceb0fcb0-ce6e-4aa4-b55e-44b22b569cdf	60a3e081-a131-4039-801a-dddeb9500d48	kubernetes multi-cloud cost	INFORMATIONAL	3200	35	6.20	3	https://castingcall.in/blog/k8s-cost-optimization	\N	\N	MISSING_KEYWORD	google	us	en	desktop	SYNTHETIC	2026-11-18 08:38:21.923
3200a4d1-61d1-4d1b-bee2-4621abc695db	60a3e081-a131-4039-801a-dddeb9500d48	cloud infrastructure automation tool	TRANSACTIONAL	1900	52	12.00	4	https://castingcall.in/platform/automation	12	https://web.bookmyaudition.com/products/automation	RANKING_OPPORTUNITY	google	us	en	desktop	SYNTHETIC	2026-11-18 08:38:21.925
27382809-c9c7-4160-9e2c-c9b7f5627692	60a3e081-a131-4039-801a-dddeb9500d48	hybrid cloud deployment architecture	INFORMATIONAL	2800	65	9.40	8	https://castingcall.in/architecture-guide	4	https://web.bookmyaudition.com/resources/hybrid-architecture	SHARED_KEYWORD	google	us	en	desktop	SYNTHETIC	2026-11-18 08:38:21.928
65d5d229-0ec0-48ab-850d-3c2549d89c3d	60a3e081-a131-4039-801a-dddeb9500d48	multi-cloud governance framework	COMMERCIAL	1200	28	7.10	5	https://castingcall.in/governance-framework	\N	\N	MISSING_KEYWORD	google	us	en	desktop	SYNTHETIC	2026-11-18 08:38:21.93
\.


--
-- Data for Name: competitor_opportunities; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.competitor_opportunities (id, organization_id, website_id, competitor_domain_id, type, title, description, priority, opportunity_score, confidence, formula_version, scoring_inputs, evidence, suggested_action, status, recommendation_id, deduplication_key, created_at, updated_at) FROM stdin;
a5ebc8a6-4d26-4076-84bd-e287f92061a4	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	1e76a8a4-8856-444f-9f92-26a7b49c942a	CONTENT_DEFICIT	Launch Competitor Outranking Campaign vs Bollywood Casting	Bollywood Casting (bollywoodcasting.com) holds high market overlap (85%). Vulnerabilities: Higher pricing tier; Complex legacy interface	MEDIUM	0.85	0.95	GROQ_NEURAL_v2.4	{}	{"gapPoints": {"vulnerabilities": ["Higher pricing tier", "Complex legacy interface"], "untappedOpportunities": ["Modern AI workflows", "Agile responsive support"], "missingFeaturesOrContent": ["Detailed integration guides", "Lightweight pricing options"]}, "whatTheyUse": {"conversionHooks": ["Free trial premium listing for casting directors", "Success‑story showcase carousel"], "marketingAndSeo": ["Targeted Google Ads on Bollywood keywords", "Instagram influencer partnerships", "SEO‑optimized blog on film casting trends"], "techAndFeatures": ["Online casting call submissions", "Portfolio video hosting", "Paid premium listings for talent"]}, "targetContentIdea": {"title": "Top 5 Reasons to Choose WEB Over Competitors", "contentFormat": "Comparison Hub & In-Depth Review", "targetKeyword": "Bollywood Casting alternatives"}}	1. Publish comparison landing pages. 2. Target their branded keywords. 3. Emphasize speed and affordability.	OPEN	\N	\N	2026-11-18 08:37:20.904	2026-11-18 08:37:20.904
c7b18881-9826-4cd2-8221-7a78b5b7c90d	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	60a3e081-a131-4039-801a-dddeb9500d48	CONTENT_DEFICIT	Target "enterprise cloud orchestration" to counter castingcall.in	Closing the gap for 'enterprise cloud orchestration' allows us to capture high-intent organic traffic from a lucrative 5,400 monthly search volume. By breaking into the top 3 currently held by an anomalous competitor, we can significantly accelerate lead generation and authority in the enterprise cloud space.	HIGH	0.79	1.00	v1.0	{"sKd": 0.52, "sGap": 0.9, "sVolume": 0.79, "weights": {"kd": 0.2, "gap": 0.45, "volume": 0.35}, "rawValues": {"userRank": 14, "searchVolume": 5400, "competitorRank": 2, "keywordDifficulty": 48}, "completeness": {"hasKd": true, "hasRanks": true, "hasVolume": true}}	{"keyword": "enterprise cloud orchestration", "userRank": 14, "gapCategory": "RANKING_OPPORTUNITY", "searchVolume": 5400, "competitorUrl": "https://castingcall.in/cloud-orchestration", "competitorRank": 2, "keywordDifficulty": 48}	1. Conduct a comprehensive SERP intent analysis to determine why the current top-ranking domain is succeeding despite potential topical misalignment. 2. Develop an authoritative, in-depth guide on enterprise cloud orchestration that surpasses competitor depth and directly answers key user queries. 3. Build targeted internal links from high-authority cloud architecture pages and acquire contextual backlinks to accelerate rank progression.	OPEN	\N	b79d176f12f220964fc2f866f0147c9363a9a7833291bcb4707aa97e2fd71891	2026-11-18 08:38:27.685	2026-11-18 08:38:27.685
2e7078ab-a51c-43b8-ab85-80bcfdc41af2	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	60a3e081-a131-4039-801a-dddeb9500d48	BACKLINK_INTERSECT	Acquire backlink from cloudcomputing-digest.org	cloudcomputing-digest.org (DA: 68) links to castingcall.in with 4 link(s), but does not link to your site. High-value outreach prospect.	HIGH	0.78	0.90	v1.0	{"domainAuthority": 68, "referringDomain": "cloudcomputing-digest.org", "competitorLinksCount": 4}	{"domainAuthority": 68, "referringDomain": "cloudcomputing-digest.org", "competitorDomain": "castingcall.in"}	1. Identify the editor or content manager at cloudcomputing-digest.org. 2. Pitch resource addition or broken link replacement citing your existing authority guide. 3. Add to outreach campaign pipeline.	OPEN	\N	953ea12897ecd42fb88b77d7d91820b47000e6730653df24e702b6d9b73fdcba	2026-11-18 08:38:53.8	2026-11-18 08:38:53.8
86f77a94-2108-4fd1-a914-39db77867c21	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	60a3e081-a131-4039-801a-dddeb9500d48	CONTENT_DEFICIT	Launch AI Recommendation Feature	Casting Call India (castingcall.in) holds high market overlap (92%). Vulnerabilities: Outdated UI/UX; Limited social‑media integration for talent showcases; Slow page load times on mobile	HIGH	0.92	0.95	GROQ_NEURAL_v2.4	{}	{"gapPoints": {"vulnerabilities": ["Outdated UI/UX", "Limited social‑media integration for talent showcases", "Slow page load times on mobile"], "untappedOpportunities": ["Live virtual audition streaming", "AI‑driven role‑matching recommendations"], "missingFeaturesOrContent": ["Comprehensive industry salary guide", "Regional‑language audition filters"]}, "whatTheyUse": {"conversionHooks": ["Free talent registration", "Featured casting director listings", "Instant audition alert subscription"], "marketingAndSeo": ["Keyword‑optimized blog on audition tips", "YouTube tutorial series", "Local SEO for city‑specific casting calls"], "techAndFeatures": ["Searchable audition database", "Talent profile builder", "Mobile app with push alerts", "Email notification system"]}, "targetContentIdea": {"title": "The Ultimate Comparison: BookMyAudition vs Casting Call India – Which Platform Gets You Auditioned Faster?", "contentFormat": "Comparison Hub & In-Depth Guide", "targetKeyword": "BookMyAudition vs Casting Call India"}}	1. Develop and launch an AI‑powered audition recommendation engine that matches talent profiles to suitable roles. 2. Release a multilingual mobile app with real‑time push notifications for new auditions. 3. Produce a weekly SEO‑optimized video series featuring interviews with top casting directors and audition success stories.	CONVERTED_TO_RECOMMENDATION	6c18f529-f637-4dbb-ad38-22bd8d1c40da	\N	2026-11-18 08:37:20.891	2026-11-18 08:46:53.229
4b0ce64e-08e1-4759-8032-a24925bdcc01	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	60a3e081-a131-4039-801a-dddeb9500d48	KEYWORD_GAP	Target "kubernetes multi-cloud cost" to counter castingcall.in	Capturing the term 'kubernetes multi-cloud cost' targets an audience with high commercial intent and a moderate difficulty of 35%, allowing us to capture significant search volume from an unranked baseline. Publishing optimized content addressing this specific cloud management pain point will establish topical authority and drive qualified DevOps traffic directly to our domain.	HIGH	0.84	1.00	v1.0	{"sKd": 0.65, "sGap": 1, "sVolume": 0.75, "weights": {"kd": 0.2, "gap": 0.45, "volume": 0.35}, "rawValues": {"userRank": null, "searchVolume": 3200, "competitorRank": 3, "keywordDifficulty": 35}, "completeness": {"hasKd": true, "hasRanks": true, "hasVolume": true}}	{"keyword": "kubernetes multi-cloud cost", "userRank": null, "gapCategory": "MISSING_KEYWORD", "searchVolume": 3200, "competitorUrl": "https://castingcall.in/blog/k8s-cost-optimization", "competitorRank": 3, "keywordDifficulty": 35}	1. Conduct a detailed content audit of the competitor ranking at position 3 for 'kubernetes multi-cloud cost' to identify missing subtopics, key features, and pain points. 2. Draft a comprehensive, data-driven guide focusing on multi-cloud Kubernetes cost optimization strategies, cost allocation tools, and FinOps best practices. 3. Optimize the new page with targeted metadata, internal links from existing cloud infrastructure pages, and structured data to accelerate indexing and ranking potential.	OPEN	\N	0e4b6d596c0acf3d54270534fecab790bcbff734cca60d3337050490f167a003	2026-11-18 08:38:34.977	2026-11-18 08:38:34.977
cd8551d1-86ac-4a15-ac69-73b7ff873833	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	60a3e081-a131-4039-801a-dddeb9500d48	CONTENT_DEFICIT	Target "cloud infrastructure automation tool" to counter castingcall.in	By moving from position 12 to the top 5 for the high‑intent keyword "cloud infrastructure automation tool", we can capture a significant share of its 1,900 monthly searches, boosting organic traffic and leads. The competitor’s rank 4 indicates strong relevance, so closing the gap will likely increase click‑through rates and domain authority.	HIGH	0.75	1.00	v1.0	{"sKd": 0.48, "sGap": 0.9, "sVolume": 0.7, "weights": {"kd": 0.2, "gap": 0.45, "volume": 0.35}, "rawValues": {"userRank": 12, "searchVolume": 1900, "competitorRank": 4, "keywordDifficulty": 52}, "completeness": {"hasKd": true, "hasRanks": true, "hasVolume": true}}	{"keyword": "cloud infrastructure automation tool", "userRank": 12, "gapCategory": "RANKING_OPPORTUNITY", "searchVolume": 1900, "competitorUrl": "https://castingcall.in/platform/automation", "competitorRank": 4, "keywordDifficulty": 52}	1. Conduct comprehensive on‑page optimization targeting the keyword, including title tag, meta description, H1, and content depth. 2. Build high‑quality backlinks from tech and cloud‑focused sites to improve domain authority for this term. 3. Publish a detailed, data‑rich guide or case study on cloud infrastructure automation tools to outrank the competitor’s content.	OPEN	\N	d868bfdc190fbfe363e82a80a191166976806b6b4898eb4dcd6615c470afad94	2026-11-18 08:38:36.296	2026-11-18 08:38:36.296
212559b9-d6ce-4740-876c-abd3628f0de6	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	60a3e081-a131-4039-801a-dddeb9500d48	CONTENT_DEFICIT	Target "hybrid cloud deployment architecture" to counter castingcall.in	Although our domain currently ranks slightly ahead of castingcall.in for 'hybrid cloud deployment architecture', the high search volume of 2,800 combined with a 65% keyword difficulty indicates substantial untapped traffic potential. Capturing the top position will establish authoritative market share in enterprise cloud infrastructure and drive high-intent technical leads.	MEDIUM	0.51	1.00	v1.0	{"sKd": 0.35, "sGap": 0.4, "sVolume": 0.73, "weights": {"kd": 0.2, "gap": 0.45, "volume": 0.35}, "rawValues": {"userRank": 4, "searchVolume": 2800, "competitorRank": 8, "keywordDifficulty": 65}, "completeness": {"hasKd": true, "hasRanks": true, "hasVolume": true}}	{"keyword": "hybrid cloud deployment architecture", "userRank": 4, "gapCategory": "SHARED_KEYWORD", "searchVolume": 2800, "competitorUrl": "https://castingcall.in/architecture-guide", "competitorRank": 8, "keywordDifficulty": 65}	1. Conduct a comprehensive content audit of our existing page to ensure deep coverage of hybrid cloud topologies, security considerations, and orchestration tools. 2. Integrate advanced semantic entities and schema markup related to cloud architecture to capture Google's featured snippets. 3. Acquire high-authority backlinks from DevOps and cloud computing publications to solidify domain authority against competing pages.	OPEN	\N	9358483ea905c96b45fbdbb7bf2dc99b30cf38dd780f17c78d0fa3988bb374d2	2026-11-18 08:38:39.259	2026-11-18 08:38:39.259
d9798ab9-62cf-4b41-b430-bd1955c6f031	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	60a3e081-a131-4039-801a-dddeb9500d48	KEYWORD_GAP	Target "multi-cloud governance framework" to counter castingcall.in	Capturing the term 'multi-cloud governance framework' addresses a high-intent B2B search query with low keyword difficulty and steady monthly volume. By establishing authority on this topic, our domain can capture valuable organic traffic currently flowing to competitors like castingcall.in.	HIGH	0.82	1.00	v1.0	{"sKd": 0.72, "sGap": 1, "sVolume": 0.66, "weights": {"kd": 0.2, "gap": 0.45, "volume": 0.35}, "rawValues": {"userRank": null, "searchVolume": 1200, "competitorRank": 5, "keywordDifficulty": 28}, "completeness": {"hasKd": true, "hasRanks": true, "hasVolume": true}}	{"keyword": "multi-cloud governance framework", "userRank": null, "gapCategory": "MISSING_KEYWORD", "searchVolume": 1200, "competitorUrl": "https://castingcall.in/governance-framework", "competitorRank": 5, "keywordDifficulty": 28}	1. Conduct comprehensive keyword and user intent research to identify key subtopics, pain points, and enterprise requirements surrounding multi-cloud governance frameworks. 2. Outline and publish a definitive, long-form guide that outclasses existing ranking content by including architectural diagrams, compliance checklists, and best practices. 3. Optimize the on-page SEO elements—including title tags, H1/H2 hierarchy, and internal linking structures—while securing authoritative backlinks to accelerate ranking momentum.	OPEN	\N	10ba5b8d425ba824389d9c0d809b32555826df131bba09440ffe95ea59f242dc	2026-11-18 08:38:45.492	2026-11-18 08:38:45.492
0ba08d6c-4ad9-4cab-b156-843d6e5c797c	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	6124515e-4ef0-46ca-bc48-23dcd939a734	CONTENT_DEFICIT	Multilingual Content Expansion Initiative	Casting Bay (castingbay.com) holds high market overlap (88%). Vulnerabilities: High churn on subscription model; Limited content for non‑Hindi markets; User interface feels cluttered	MEDIUM	0.88	0.95	NEURAL_v2.4	{}	{"gapPoints": {"vulnerabilities": ["High churn on subscription model", "Limited content for non‑Hindi markets", "User interface feels cluttered"], "untappedOpportunities": ["AI‑generated audition scripts for talent prep", "Localized community forums per state language"], "missingFeaturesOrContent": ["Comprehensive audition preparation guides", "Live Q&A webinars with casting directors"]}, "whatTheyUse": {"conversionHooks": ["30‑day free premium trial for casting directors", "Referral bonuses for talent who bring new members"], "marketingAndSeo": ["Aggressive backlink campaign from film‑school blogs", "Targeted Google Ads on \\"casting calls\\" keywords", "Instagram reels featuring audition snippets"], "techAndFeatures": ["Video‑first talent portfolios", "Live chat between talent and casting directors", "Subscription tiers for premium audition access"]}, "targetContentIdea": {"title": "Regional Audition Playbook 2025: How to Land Roles in Tamil, Telugu & Marathi Cinema", "contentFormat": "Guide & Downloadable Checklist", "targetKeyword": "regional cinema auditions India"}}	1. Redesign the talent dashboard with a minimalist layout and faster navigation. 2. Add regional language filters (Tamil, Telugu, Marathi, etc.) and localized content hubs. 3. Publish a weekly “Casting Director Masterclass” webinar series and archive it for SEO.	OPEN	\N	\N	2026-11-18 08:43:30.245	2026-11-18 08:43:30.245
b8e65bcc-c095-4c05-93f0-29a4b9560e56	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	d45e962d-8341-4125-b79d-549e76ee10df	CONTENT_DEFICIT	Film‑School Partnership Outreach	StarNow India (starnow.co.in) holds high market overlap (85%). Vulnerabilities: Generic global branding dilutes local relevance; Higher pricing for premium features; Limited focus on Bollywood‑specific nuances	HIGH	0.85	0.95	NEURAL_v2.4	{}	{"gapPoints": {"vulnerabilities": ["Generic global branding dilutes local relevance", "Higher pricing for premium features", "Limited focus on Bollywood‑specific nuances"], "untappedOpportunities": ["Partnerships with Indian film schools", "Exclusive backstage access content for Indian festivals"], "missingFeaturesOrContent": ["Localized salary benchmarks for Indian talent", "Community‑driven audition feedback system"]}, "whatTheyUse": {"conversionHooks": ["Free basic profile, paid premium visibility boost", "Success‑story case studies featured on homepage"], "marketingAndSeo": ["Strong brand authority backlinks, PR releases for major casting events", "Targeted LinkedIn outreach to casting directors", "SEO clusters around \\"modeling auditions\\" and \\"film casting\\""], "techAndFeatures": ["Global talent database with advanced search filters", "Automated audition reminder system", "Integrated portfolio analytics"]}, "targetContentIdea": {"title": "Bollywood Salary Guide 2025: What Actors, Dancers & Singers Really Earn", "contentFormat": "Data‑Driven Report & Interactive Calculator", "targetKeyword": "Bollywood actor salary guide"}}	1. Launch a "Bollywood Insider" badge program offering discounted premium slots for students of top Indian film schools. 2. Publish monthly salary & compensation reports specific to Indian acting, dancing and singing markets. 3. Introduce a peer‑review feedback loop where audition participants can rate casting experiences, boosting trust.	OPEN	\N	\N	2026-11-18 08:43:30.26	2026-11-18 08:43:30.26
05ce830e-8d45-4f2a-a110-725ef9a1a905	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	3a8e9c3a-75b3-4d21-b280-5a437b44f261	CONTENT_DEFICIT	Regional Language Mobile App Launch	Casting Networks (castingnetworks.com) holds high market overlap (90%). Vulnerabilities: Limited localized Indian language support; Higher subscription fees for talent	HIGH	0.90	0.95	NEURAL_v2.4	{}	{"gapPoints": {"vulnerabilities": ["Limited localized Indian language support", "Higher subscription fees for talent"], "untappedOpportunities": ["Regional language audition listings", "Partnerships with Indian film schools"], "missingFeaturesOrContent": ["Live virtual audition rooms", "Comprehensive Bollywood-specific casting news"]}, "whatTheyUse": {"conversionHooks": ["Free talent profile signup", "Instant audition alerts via SMS", "Limited-time premium subscription discount"], "marketingAndSeo": ["Keyword-optimized blog posts on audition tips", "YouTube tutorial series", "Paid search for 'casting calls India'"], "techAndFeatures": ["Online casting call database", "Talent profile videos", "Integrated scheduling tool", "Mobile app (iOS/Android)"]}, "targetContentIdea": {"title": "The Ultimate Guide to Bollywood Auditions 2024: Platforms Compared & Insider Tips", "contentFormat": "Comparison Hub & In-Depth Guide", "targetKeyword": "Bollywood audition platforms"}}	1. Build a mobile app with regional language support and push notifications for local auditions. 2. Launch a content hub with SEO‑optimized guides on 'How to ace Bollywood auditions' targeting long‑tail Indian keywords. 3. Offer a free premium trial for the first 30 days and partner with top Indian acting institutes for exclusive audition feeds.	OPEN	\N	\N	2026-11-18 08:51:31.302	2026-11-18 08:51:31.302
11e427ba-5172-4f57-bacb-c6b52794dafa	org-growthpilot-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	e18c4b24-cda4-49bf-84aa-1c1f56d27489	CONTENT_DEFICIT	Launch a 'Financial Freedom Challenge' campaign	Mint (mint.com) holds high market overlap (88%). Vulnerabilities: Limited long‑term wealth planning tools; No comprehensive goal‑based planning module	HIGH	0.88	0.95	NEURAL_v2.4	{}	{"gapPoints": {"vulnerabilities": ["Limited long‑term wealth planning tools", "No comprehensive goal‑based planning module"], "untappedOpportunities": ["Integrating insurance and life‑goal tracking", "Advanced retirement projection"], "missingFeaturesOrContent": ["Holistic net‑worth dashboard", "AI‑driven financial forecasts"]}, "whatTheyUse": {"conversionHooks": ["Free instant account sync signup", "Gamified budgeting challenges"], "marketingAndSeo": ["High‑volume keyword targeting for budgeting and credit score", "Finance‑tips content hub", "Bank partnership integrations"], "techAndFeatures": ["Automatic transaction categorization", "Bill reminders", "Free credit score monitoring"]}, "targetContentIdea": {"title": "Mint vs MyWPlan: Which Platform Gives You True Financial Freedom?", "contentFormat": "Comparison Hub & In-Depth Guide", "targetKeyword": "mint vs mywplan"}}	1. Publish a pillar guide comparing Mint vs MyWPlan focusing on long‑term planning. 2. Implement an AI‑driven net‑worth forecasting tool. 3. Run targeted PPC ads on keywords like 'wealth planning software' and 'goal based budgeting'.	OPEN	\N	\N	2026-11-18 08:57:38.434	2026-11-18 08:57:38.434
67fdd420-8802-437f-9ff2-49b7bb380b0b	org-growthpilot-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	f5b58dd1-dbc5-4eb1-ad46-1a92ded742cc	CONTENT_DEFICIT	Launch Competitor Outranking Campaign vs Personal Capital	Personal Capital (personalcapital.com) holds high market overlap (92%). Vulnerabilities: Paid advisory services can be cost‑prohibitive; Interface can be complex for non‑investors	MEDIUM	0.92	0.95	NEURAL_v2.4	{}	{"gapPoints": {"vulnerabilities": ["Paid advisory services can be cost‑prohibitive", "Interface can be complex for non‑investors"], "untappedOpportunities": ["Simplified DIY planning for non‑investors", "Insurance and life‑goal modules"], "missingFeaturesOrContent": ["Comprehensive insurance tracking", "Holistic life‑goal planning"]}, "whatTheyUse": {"conversionHooks": ["Free dashboard after email signup", "Invitation to paid advisory services"], "marketingAndSeo": ["SEO for 'retirement calculator' and 'investment tracker'", "Thought‑leadership articles", "Webinars"], "techAndFeatures": ["Investment account aggregation", "Retirement planner", "Fee analyzer"]}, "targetContentIdea": {"title": "Top 5 Reasons to Choose MYWPLAN Over Competitors", "contentFormat": "Comparison Hub & In-Depth Review", "targetKeyword": "Personal Capital alternatives"}}	1. Publish comparison landing pages. 2. Target their branded keywords. 3. Emphasize speed and affordability.	OPEN	\N	\N	2026-11-18 08:57:38.445	2026-11-18 08:57:38.445
\.


--
-- Data for Name: content_activity_logs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.content_activity_logs (id, content_item_id, actor_id, action, details, created_at) FROM stdin;
76812d85-5cf2-4997-aa20-197ce60c8e4e	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	\N	COMMENTED	{"isReply": true, "commentId": "41114f09-0a7b-43d2-9810-6ab2b2e5e44a"}	2026-11-12 13:21:48.542
c3bc6b3a-8f66-4bec-aa29-46a61a0ecffb	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-12 13:21:48.58
992fdb8c-93a3-4fb1-8c21-64ef795e51c7	8a40d939-6b19-4f0f-b3c6-d863d3f69098	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "5c49186e-6a6a-4c5e-93cf-c3ab2a09843a", "previousStatus": "DRAFT"}	2026-11-13 05:47:59.084
5b3a046c-5391-4682-92e7-5f4eb4341927	8a40d939-6b19-4f0f-b3c6-d863d3f69098	\N	SCHEDULED	{"newDate": "2026-11-13T05:48:09.237Z", "previousDate": null}	2026-11-13 05:47:59.243
d320f270-ff85-4045-9f03-7e61b0608394	8a40d939-6b19-4f0f-b3c6-d863d3f69098	\N	SCHEDULED	{"feedback": "Approved and queued for scheduled publishing.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-13T05:48:09.237Z", "previousStatus": "IN_REVIEW"}	2026-11-13 05:47:59.253
d4fff6bb-b8f0-412a-8c5c-ccc2d7ee1f6e	8a40d939-6b19-4f0f-b3c6-d863d3f69098	\N	SCHEDULED	{"newDate": null, "previousDate": "2026-11-13T05:48:09.237Z"}	2026-11-13 05:47:59.263
bdb72464-d842-49b9-bb7f-8f82931c48f6	8a40d939-6b19-4f0f-b3c6-d863d3f69098	\N	UNASSIGNED	{"role": "SEO_REVIEWER", "unassignedUser": "Sarah Miller"}	2026-11-13 05:47:59.272
d4374cfe-5260-4cfd-92d2-dcd6491948b8	92252fa3-51d3-4e98-97f1-a3189d3221d6	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test Content Article 1794549097747"}	2026-11-13 05:51:37.773
214991a0-14e8-492e-87a4-ffed17cf0ec8	92252fa3-51d3-4e98-97f1-a3189d3221d6	\N	ASSIGNED	{"role": "SEO_REVIEWER", "assignedTo": "Sarah Miller"}	2026-11-13 05:51:37.807
c2cfdedb-5ec8-4b09-8992-ce025d763a8f	92252fa3-51d3-4e98-97f1-a3189d3221d6	\N	UPDATED	{"version": 2, "wordCount": 8, "changedFields": ["title", "changeSummary", "expectedVersion"]}	2026-11-13 05:51:37.88
70edd52a-f4ae-48e7-9ca0-9a391172c423	92252fa3-51d3-4e98-97f1-a3189d3221d6	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "ce855e07-44e7-4a36-860c-4633ed5fa191", "previousStatus": "DRAFT"}	2026-11-13 05:51:37.907
8714f842-92be-4bc1-91d4-22e1d708def2	92252fa3-51d3-4e98-97f1-a3189d3221d6	\N	SCHEDULED	{"newDate": "2026-11-13T05:51:47.992Z", "previousDate": null}	2026-11-13 05:51:38.004
acb96387-138f-465b-9568-a8f4ee1eb9c9	92252fa3-51d3-4e98-97f1-a3189d3221d6	\N	SCHEDULED	{"feedback": "Approved and queued for scheduled publishing.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-13T05:51:47.992Z", "previousStatus": "IN_REVIEW"}	2026-11-13 05:51:38.023
04ad8333-4ab7-4245-8326-9cf91370076c	92252fa3-51d3-4e98-97f1-a3189d3221d6	\N	SCHEDULED	{"newDate": null, "previousDate": "2026-11-13T05:51:47.992Z"}	2026-11-13 05:51:38.051
825b8e16-27ae-44c0-9d8d-01c350d95874	92252fa3-51d3-4e98-97f1-a3189d3221d6	\N	UNASSIGNED	{"role": "SEO_REVIEWER", "unassignedUser": "Sarah Miller"}	2026-11-13 05:51:38.071
e6d2d171-1f4c-4f0a-be95-e645782a55c1	23880121-cf79-4a3b-80ce-79b5ada8c541	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 09:23:22.028
6188e703-a7df-47c5-aa20-bb927d8c66bc	ae85b05a-473a-4dfb-b89b-d34796e01c86	\N	CREATED	{"type": "BLOG_POST", "title": "Test Item From CLI 1794549382029"}	2026-11-13 05:56:22.038
db0e7a31-c2b4-4fa3-b8b4-6c924ba048a4	30ce1206-0895-48c7-b8c8-f7f959b9ee82	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": true, "triggerType": "SYSTEM_SCHEDULED_WORKER", "publishedUrl": "https://example.com/blog/system-worker-1794550430669", "previousStatus": "APPROVED"}	2026-11-13 06:13:50.679
ebd4bc71-1e5b-47de-bd7c-274870c51624	6e4776fb-22ab-4661-8442-829e4571e497	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": true, "triggerType": "SYSTEM_SCHEDULED_WORKER", "publishedUrl": "https://example.com/blog/system-worker-1794550479485", "previousStatus": "APPROVED"}	2026-11-13 06:14:39.504
58dbb058-5375-46b7-8fd0-354fc2d1f753	e2b39cbd-8f4a-42f0-a7d1-cf8465a9b20d	\N	SCHEDULED	{"newDate": null, "previousDate": "2026-11-13T06:15:50.139Z"}	2026-11-13 06:13:50.152
814be45e-ef12-4890-9c8f-7ba70a09c7e7	7a59e924-e455-4baf-8165-5ad0797b97b6	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 06:14:01.503
a5486175-950f-489f-ba3a-563ba021ac18	87103be8-6b87-43f9-be97-189eeaf24a21	\N	ASSIGNED	{"role": "SEO_REVIEWER", "assignedTo": "Sarah Miller"}	2026-11-13 06:14:31.108
6ed52d2e-a986-4125-805b-1dd813f0ff47	477d9fc0-6ac2-40a8-af2b-d60866890648	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": true, "triggerType": "SYSTEM_SCHEDULED_WORKER", "publishedUrl": "https://example.com/blog/system-worker-1794551070562", "previousStatus": "APPROVED"}	2026-11-13 06:24:30.575
702121b1-fe50-4f13-b883-96dd6b61607e	c8ebceb2-16cd-4ba0-968a-ca3aba9e880a	61598273-2178-4b24-91e8-6a38f0da5a0a	CREATED	{"type": "SOCIAL_SNIPPET", "title": "About the mywplan"}	2026-11-13 06:34:14.037
1a689886-3bde-4d18-8607-751c82bd9a56	c8ebceb2-16cd-4ba0-968a-ca3aba9e880a	61598273-2178-4b24-91e8-6a38f0da5a0a	SUBMITTED_FOR_REVIEW	{"version": 1, "newStatus": "IN_REVIEW", "approvalId": "2163c5d4-7279-419d-9ab5-cb5c2bc414c1", "previousStatus": "DRAFT"}	2026-11-13 06:34:39.567
c6420ef3-61ac-4d3f-a3cc-2567fbff5497	c8ebceb2-16cd-4ba0-968a-ca3aba9e880a	61598273-2178-4b24-91e8-6a38f0da5a0a	APPROVED	{"feedback": "Approved for publication.", "newStatus": "APPROVED", "scheduledFor": "2026-11-13T00:54:00.000Z", "previousStatus": "IN_REVIEW"}	2026-11-13 06:34:44.473
0508463b-d469-4c6b-8fc8-370f34aac5a1	14043377-ddbf-48bf-8d4f-bfefae477d02	\N	CREATED	{"type": "BLOG_POST", "title": "OCC Concurrency Target Article"}	2026-11-13 06:24:29.39
bb2b12fd-eaa7-4b88-8cb0-48d5ef038176	14043377-ddbf-48bf-8d4f-bfefae477d02	\N	UPDATED	{"version": 2, "wordCount": 5, "changedFields": ["title", "expectedVersion"]}	2026-11-13 06:24:29.415
581b85fc-9917-4f77-82a9-8e47c6bf02a0	14043377-ddbf-48bf-8d4f-bfefae477d02	\N	UPDATED	{"version": 3, "wordCount": 3, "changedFields": ["bodyMarkdown"]}	2026-11-13 06:24:29.437
92cfe554-dc5a-46fe-8b4d-a4d5a6bd896c	0ac42cbd-140b-4666-87ed-425372d5a62d	\N	SCHEDULED	{"newDate": "2026-11-13T06:25:30.013Z", "previousDate": "2026-11-13T06:25:30.013Z"}	2026-11-13 06:24:30.024
730076b3-b24e-4bfb-b00c-3bb4023651ec	0ac42cbd-140b-4666-87ed-425372d5a62d	\N	SCHEDULED	{"newDate": "2026-11-13T06:25:30.013Z", "previousDate": "2026-11-13T06:25:30.013Z"}	2026-11-13 06:24:30.032
d8042456-3198-40a2-942b-30023c0303dd	0ac42cbd-140b-4666-87ed-425372d5a62d	\N	SCHEDULED	{"newDate": "2026-11-13T06:26:30.035Z", "previousDate": "2026-11-13T06:25:30.013Z"}	2026-11-13 06:24:30.041
6e72b5a0-1cac-4d7e-a421-1d99492ffdd5	0ac42cbd-140b-4666-87ed-425372d5a62d	\N	SCHEDULED	{"newDate": null, "previousDate": "2026-11-13T06:26:30.035Z"}	2026-11-13 06:24:30.048
868cfdf8-572d-4b38-ac1b-d00acabc09d9	9144b562-ad99-486e-8047-821f3ba15e33	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://example.com/blog/immediate-worker", "previousStatus": "APPROVED"}	2026-11-13 06:24:30.061
9c009e10-e942-4549-99bb-ae2fd26a08af	6dd256c6-6aa2-47d4-9362-1e0302902435	\N	COMMENTED	{"isReply": true, "commentId": "0c9939b7-654e-4d08-8df4-cae75bbb9288"}	2026-11-13 09:35:05.299
9d710a5c-3bf3-491b-a33f-15830b998a41	6dd256c6-6aa2-47d4-9362-1e0302902435	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 09:35:05.151
9338846b-8098-46f9-82cb-e4093556f9f4	8adcab90-96d8-4e31-a2cf-580f8cb28266	61598273-2178-4b24-91e8-6a38f0da5a0a	SUBMITTED_FOR_REVIEW	{"version": 1, "newStatus": "IN_REVIEW", "approvalId": "dc27ae40-f3b1-442e-aed8-27bf38effded", "previousStatus": "DRAFT"}	2026-11-13 07:20:18.07
9466318e-dd48-477d-97ea-43509e357856	5ad122fe-50c7-4d37-b32c-cd54c4c004f2	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 13:14:59.375
4d0c9b31-da70-454f-acca-1e54ad14c8e5	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	\N	COMMENTED	{"isReply": true, "commentId": "8a464dc4-b160-481d-aee0-d806f1c2a80e"}	2026-11-12 13:17:13.247
704e5781-653f-46fd-8d51-84f04e5bb3c4	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-12 13:17:13.286
881202ea-06b0-452b-bafd-e9b0dfcd8163	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	\N	APPROVED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "APPROVED", "previousStatus": "IN_REVIEW"}	2026-11-12 13:17:13.306
7ae448f1-d1aa-4bc8-81e0-1e203f2e27a7	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	\N	PUBLISHED	{"newStatus": "PUBLISHED", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "APPROVED"}	2026-11-12 13:17:13.313
2f04fc74-9477-44d5-982c-90156d3de595	c0addf8f-ce0a-453e-86e3-a0aae293d920	\N	COMMENTED	{"isReply": true, "commentId": "0131eaef-139a-43a8-8bd5-475c71b5c9d2"}	2026-11-12 13:17:59.145
2cf99499-b2b5-4719-9068-02265ee5f7bf	93d735c5-276b-4ac3-ba5c-0f8bca209672	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 10:08:10.629
37911aa5-64e4-4402-9ee0-746c0c531035	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	\N	COMMENTED	{"isReply": true, "commentId": "14891988-e27c-4493-a9fa-9aab774263d3"}	2026-11-13 12:05:44.923
4070d674-30ba-44e1-a153-55c98362e150	c0addf8f-ce0a-453e-86e3-a0aae293d920	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-12 13:17:59.186
8edd56fd-43bd-4521-bd95-8223cee0b6b4	c0addf8f-ce0a-453e-86e3-a0aae293d920	\N	APPROVED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "APPROVED", "previousStatus": "IN_REVIEW"}	2026-11-12 13:17:59.209
8123dd0e-a1e3-47d2-a0ca-e56a67662c14	c0addf8f-ce0a-453e-86e3-a0aae293d920	\N	PUBLISHED	{"newStatus": "PUBLISHED", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "APPROVED"}	2026-11-12 13:17:59.218
b7b44ed1-b4c0-4fa8-9f71-99dfdae43600	e34ff6aa-9502-487c-b9ea-a72acd3247c0	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 10:08:32.367
e831ab66-73af-435d-894b-2eefb4e58566	910890cf-3b8a-451b-b387-03638279b24b	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test FinOps Guide"}	2026-11-13 12:11:46.735
e991078c-288c-4151-8ea5-14ac0c6f2cd9	910890cf-3b8a-451b-b387-03638279b24b	\N	SUBMITTED_FOR_REVIEW	{"version": 1, "newStatus": "IN_REVIEW", "approvalId": "9a809a06-b2fa-4206-be48-ef3ae446e784", "previousStatus": "DRAFT"}	2026-11-13 12:11:46.747
79cc1e68-8dc0-452a-9dd9-b4e01a26bcae	cf64bf05-1a52-48eb-b62b-24cefa01bd4b	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test FinOps Guide"}	2026-11-13 13:38:25.187
aacebe8a-2fa4-41ff-8cf5-6ab84ed5bc3b	cf64bf05-1a52-48eb-b62b-24cefa01bd4b	\N	SUBMITTED_FOR_REVIEW	{"version": 1, "newStatus": "IN_REVIEW", "approvalId": "a9b8b6d2-f779-4d64-9fc2-30ef0c472f05", "previousStatus": "DRAFT"}	2026-11-13 13:38:25.216
11f15fa0-c3ed-401d-8b28-7ceaa94d8d45	6c64361c-9b01-4da3-a68c-5611424f83da	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 07:33:20.97
200ba504-06eb-442f-ae94-f8c3019c497b	badb79fd-fe30-4149-af54-c44d974d6bae	\N	COMMENTED	{"isReply": true, "commentId": "04e01789-254e-49b5-b21c-819fe24f435f"}	2026-11-13 07:33:35.122
acd4e22a-e025-449c-937f-9323532b8a42	badb79fd-fe30-4149-af54-c44d974d6bae	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 07:33:35.163
4ce836df-4797-477c-a2bd-a05a48aa89cc	badb79fd-fe30-4149-af54-c44d974d6bae	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T07:33:35.097Z", "previousStatus": "IN_REVIEW"}	2026-11-13 07:33:35.184
3bf645e3-c9f4-461b-b6a1-c3c687608b50	5b81892b-c4de-471f-8a80-cf5352973fb7	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 07:33:35.197
f6b9424a-bdc3-4e56-b87a-5cd44ee9947d	badb79fd-fe30-4149-af54-c44d974d6bae	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 07:33:35.206
de725445-a7df-4824-b4dd-381f6127a8d7	badb79fd-fe30-4149-af54-c44d974d6bae	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 07:33:34.982
548e91d5-f694-4e66-a66d-ff89d4810f82	0813fdce-de85-4405-9756-2af8c3346012	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 13:21:19.06
f2cff408-2ddd-4be1-8c36-c8256467062f	3f108b77-821e-4893-9e8c-44b9eb47bf0d	\N	COMMENTED	{"isReply": true, "commentId": "59dec7d5-e944-4bb4-871d-d1dcc4a03b38"}	2026-11-12 13:21:19.125
5037d00f-b70a-4528-a367-1de7ac029496	3f108b77-821e-4893-9e8c-44b9eb47bf0d	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-12 13:21:19.164
a6ddaac5-7434-4ec1-8c06-46f415aa9580	3f108b77-821e-4893-9e8c-44b9eb47bf0d	\N	APPROVED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "APPROVED", "previousStatus": "IN_REVIEW"}	2026-11-12 13:21:19.188
b81a051a-5660-4baf-b0ee-bd943e5f3fea	3f108b77-821e-4893-9e8c-44b9eb47bf0d	\N	PUBLISHED	{"newStatus": "PUBLISHED", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "APPROVED"}	2026-11-12 13:21:19.202
1c035412-cbbe-4cc6-b0f6-dd0a2fab02f7	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	\N	APPROVED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "APPROVED", "previousStatus": "IN_REVIEW"}	2026-11-12 13:21:48.6
f17d3afe-4823-4e7e-be13-2102468321ef	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	\N	PUBLISHED	{"newStatus": "PUBLISHED", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "APPROVED"}	2026-11-12 13:21:48.609
98ecb8ed-d981-4f4d-a6e7-f176b3211bd5	9f6318f7-9e0e-4b93-b12d-5401359f8749	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-12 13:58:37.125
8ebeaa50-2ce7-4654-a0ca-3edf6e880194	c26f1ca7-e8eb-465e-becb-813d46709601	\N	COMMENTED	{"isReply": true, "commentId": "0e3f800c-7f68-4dad-bae2-8740e2c84d9f"}	2026-11-12 14:00:02.457
d71f65f7-2e01-484e-b49c-021ff5b0c790	4322c781-3d55-4c33-ba87-f896f7989bc2	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 10:18:39.973
e51e2d3b-d141-4325-93f2-76ac035f2d8c	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test Content Article 1794574528216"}	2026-11-13 12:55:28.226
416b0ec6-a039-40c5-bb69-870826b4f79a	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	\N	ASSIGNED	{"role": "SEO_REVIEWER", "assignedTo": "Sarah Miller"}	2026-11-13 12:55:28.248
36b49e73-55e2-4bfb-a527-097c934fbd04	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	\N	UPDATED	{"version": 2, "wordCount": 8, "changedFields": ["title", "changeSummary", "expectedVersion"]}	2026-11-13 12:55:28.286
51110035-bb76-4128-a9c6-70cf73e88fca	c26f1ca7-e8eb-465e-becb-813d46709601	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-12 14:00:02.552
871a0034-e2d1-4800-a24f-aea3b162129b	c26f1ca7-e8eb-465e-becb-813d46709601	\N	APPROVED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "APPROVED", "previousStatus": "IN_REVIEW"}	2026-11-12 14:00:02.578
9fefc8b6-ccc5-4e36-8a22-51f11271579a	c26f1ca7-e8eb-465e-becb-813d46709601	\N	PUBLISHED	{"newStatus": "PUBLISHED", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "APPROVED"}	2026-11-12 14:00:02.594
0be05acd-3eaf-4a36-a224-9424b2598b48	9a8ded6f-7019-40c3-a769-d21997f8582b	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 05:10:07.577
5655a0ef-f505-4ddf-a053-4b97633c13ec	39a75d48-f31e-4675-afc7-6fe57acb2354	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test Content Article 1794548795340"}	2026-11-13 05:46:35.354
cbee406a-8039-4af4-9f2a-3dee501fa640	39a75d48-f31e-4675-afc7-6fe57acb2354	\N	ASSIGNED	{"role": "SEO_REVIEWER", "assignedTo": "Sarah Miller"}	2026-11-13 05:46:35.376
4add303c-d20b-4d8c-bcfa-63f7891e8e45	39a75d48-f31e-4675-afc7-6fe57acb2354	\N	UPDATED	{"version": 2, "wordCount": 8, "changedFields": ["title", "changeSummary", "expectedVersion"]}	2026-11-13 05:46:35.413
410eef50-bb45-45f1-8f67-264b3ee31bb9	39a75d48-f31e-4675-afc7-6fe57acb2354	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "67195d74-829d-479c-b5a5-51846311164f", "previousStatus": "DRAFT"}	2026-11-13 05:46:35.429
678603d8-9287-4955-a826-bd9fc506c9b0	39a75d48-f31e-4675-afc7-6fe57acb2354	\N	SCHEDULED	{"newDate": "2026-11-13T05:46:45.490Z", "previousDate": null}	2026-11-13 05:46:35.497
33c74786-4402-49ef-b4f5-2846cf53e0d8	39a75d48-f31e-4675-afc7-6fe57acb2354	\N	SCHEDULED	{"feedback": "Approved and queued for scheduled publishing.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-13T05:46:45.490Z", "previousStatus": "IN_REVIEW"}	2026-11-13 05:46:35.51
ee191885-f970-4134-989b-8b15acbdbcf1	677de2dd-1a35-4634-8c2a-f91761d9c92a	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test Content Article 1794548825375"}	2026-11-13 05:47:05.382
e46c54ac-214d-463b-a7d5-1ba00a076f62	677de2dd-1a35-4634-8c2a-f91761d9c92a	\N	ASSIGNED	{"role": "SEO_REVIEWER", "assignedTo": "Sarah Miller"}	2026-11-13 05:47:05.396
0636ecd8-a3bf-44de-86b8-63f700abac79	677de2dd-1a35-4634-8c2a-f91761d9c92a	\N	UPDATED	{"version": 2, "wordCount": 8, "changedFields": ["title", "changeSummary", "expectedVersion"]}	2026-11-13 05:47:05.425
9bbc08bb-f0d7-496a-8e19-5f5644284451	677de2dd-1a35-4634-8c2a-f91761d9c92a	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "6781d819-2ff7-4111-b3ec-1d10bc659f01", "previousStatus": "DRAFT"}	2026-11-13 05:47:05.437
e9441ec8-195c-4662-a5f7-904b240d8347	677de2dd-1a35-4634-8c2a-f91761d9c92a	\N	SCHEDULED	{"newDate": "2026-11-13T05:47:15.455Z", "previousDate": null}	2026-11-13 05:47:05.461
726e86d7-5d60-4610-85f3-7252f52ac60b	677de2dd-1a35-4634-8c2a-f91761d9c92a	\N	SCHEDULED	{"feedback": "Approved and queued for scheduled publishing.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-13T05:47:15.455Z", "previousStatus": "IN_REVIEW"}	2026-11-13 05:47:05.468
bc74557e-2d19-4324-bbcc-1297d00561f7	8a40d939-6b19-4f0f-b3c6-d863d3f69098	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test Content Article 1794548879013"}	2026-11-13 05:47:59.023
87dc31bc-4ef6-4404-8782-cf11c9739477	8a40d939-6b19-4f0f-b3c6-d863d3f69098	\N	ASSIGNED	{"role": "SEO_REVIEWER", "assignedTo": "Sarah Miller"}	2026-11-13 05:47:59.04
a2a1bf8c-b860-4559-b82e-74ef3d68d96c	8a40d939-6b19-4f0f-b3c6-d863d3f69098	\N	UPDATED	{"version": 2, "wordCount": 8, "changedFields": ["title", "changeSummary", "expectedVersion"]}	2026-11-13 05:47:59.074
d056b056-a965-4b7d-aa90-caecac678b6e	508b78a7-9ed5-4d5b-9289-ec19f500478b	\N	COMMENTED	{"isReply": true, "commentId": "72acbe7f-ee55-4498-b9b5-9527fcdbacce"}	2026-11-13 11:17:45.107
998ca828-f3f2-435c-9a76-8e63574a6844	508b78a7-9ed5-4d5b-9289-ec19f500478b	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 11:17:45.149
d88a5a51-1602-4c9f-8caf-ba58b0c2afae	1e746457-4e12-458a-aee7-67a67284b2ef	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 11:41:05.588
71007c16-8fd6-46fd-a113-030635109d50	3dd1a52d-4666-41dd-971a-936b0ca63287	\N	COMMENTED	{"isReply": true, "commentId": "2380200e-d4b9-42bc-893b-fc5c46a232dc"}	2026-11-13 09:26:41.246
28d1e466-b863-44cf-83e9-f90b743b0ba8	3dd1a52d-4666-41dd-971a-936b0ca63287	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 09:26:41.287
9cd94d8a-328c-4be3-afba-93a71ed334bd	3dd1a52d-4666-41dd-971a-936b0ca63287	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T09:26:41.221Z", "previousStatus": "IN_REVIEW"}	2026-11-13 09:26:41.308
89c01dc9-bfa3-460f-8a4f-255820681ce5	a9b022a8-c4de-4a12-9139-7221ac58ee02	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 09:26:41.321
3ff29980-dabc-482a-aa7f-e537d0de6c12	3dd1a52d-4666-41dd-971a-936b0ca63287	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 09:26:41.332
318e99d0-b0e3-4ab1-ba33-12f723192413	508b78a7-9ed5-4d5b-9289-ec19f500478b	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T11:17:45.082Z", "previousStatus": "IN_REVIEW"}	2026-11-13 11:17:45.17
d8ff4501-94b9-4471-bce9-6d8d700cf642	277f8704-cebd-4271-b838-9dec562a2342	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 11:17:45.182
54557047-0be4-466d-87c2-579895b00e3e	508b78a7-9ed5-4d5b-9289-ec19f500478b	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 11:17:45.19
f28bac2e-3c8d-495d-b38e-0bf1db9caed0	4aed46de-09b5-49d7-81e1-0ca542865f2f	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 12:04:43.855
5824d88d-1d46-44d3-87ce-4fcf6e5fbd1f	dd87eee2-c653-4d6c-b012-6dd1ebbfa53c	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test FinOps Guide"}	2026-11-13 12:58:34.593
7e702ee6-9b1e-40d1-8712-4ad8a9b4c5e7	dd87eee2-c653-4d6c-b012-6dd1ebbfa53c	\N	SUBMITTED_FOR_REVIEW	{"version": 1, "newStatus": "IN_REVIEW", "approvalId": "58df7afb-d2f9-4d95-b289-6e1cda8ea5be", "previousStatus": "DRAFT"}	2026-11-13 12:58:34.605
080784ab-2da4-484d-ab2a-8cce6f4fe69a	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	\N	UNASSIGNED	{"role": "SEO_REVIEWER", "unassignedUser": "Sarah Miller"}	2026-11-13 13:39:43.72
5b6aeacf-2e23-4e72-84ce-90fc9e98cbdd	fc1aedee-babb-4669-bdc8-2124e998f72f	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 05:57:31.123
7f5109fc-33cc-42d5-be54-10190a6f66dd	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	\N	COMMENTED	{"isReply": true, "commentId": "406945a4-ed37-4a33-b579-07b4c5828e64"}	2026-11-13 05:58:20.428
2472eda2-97ac-4ead-9301-f49da5f79ab0	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 05:58:20.466
7f540abf-c61e-499a-9dc2-bac7b14ade91	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T05:58:20.399Z", "previousStatus": "IN_REVIEW"}	2026-11-13 05:58:20.486
fad933ef-b169-4245-93bc-b3b83f8c7f17	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	\N	PUBLISHED	{"newStatus": "PUBLISHED", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 05:58:20.496
4b14fbee-1e95-4cfb-9d5a-e95f23ee04b3	b263235f-f423-48f5-8795-2972c012a38a	\N	COMMENTED	{"isReply": true, "commentId": "8fedc262-1c08-4e1b-b42b-b3f5505a04b7"}	2026-11-13 06:11:49.233
e2914b5b-1341-4eaa-835f-b7c18b0202de	b263235f-f423-48f5-8795-2972c012a38a	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 06:11:49.272
f7c04560-e34a-4dd5-b39a-17ca62246c0e	b263235f-f423-48f5-8795-2972c012a38a	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T06:11:49.205Z", "previousStatus": "IN_REVIEW"}	2026-11-13 06:11:49.294
d8b61244-c778-450d-89ba-692a6c60486d	9f5ebb21-aec9-4f5a-b778-73bc20ec4cb1	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 06:11:49.307
a51a907e-8fa8-4bc8-b28e-601fb3674a8d	b263235f-f423-48f5-8795-2972c012a38a	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 06:11:49.316
a368f855-438e-4b2b-ad5f-a3da1afd936f	67f7fabc-c076-499a-8d7a-6c5279116e39	\N	CREATED	{"type": "BLOG_POST", "title": "OCC Concurrency Target Article"}	2026-11-13 06:13:24.017
d6ffc292-63b3-4574-8fb1-1d46f8f042fe	67f7fabc-c076-499a-8d7a-6c5279116e39	\N	UPDATED	{"version": 2, "wordCount": 5, "changedFields": ["title", "expectedVersion"]}	2026-11-13 06:13:24.052
8538d4a7-811a-4ae5-9667-8a2cf8b1d8c3	67f7fabc-c076-499a-8d7a-6c5279116e39	\N	UPDATED	{"version": 3, "wordCount": 3, "changedFields": ["bodyMarkdown"]}	2026-11-13 06:13:24.104
c4e9c8aa-ef6e-443e-ba96-78c0750d0141	67f7fabc-c076-499a-8d7a-6c5279116e39	\N	UPDATED	{"version": 4, "wordCount": 3, "changedFields": ["title"]}	2026-11-13 06:13:24.12
9c4252b0-953d-423b-8f06-ca29ab90ccef	d8640bf5-71dd-4641-81b2-0aa8853eafff	\N	CREATED	{"type": "BLOG_POST", "title": "OCC Concurrency Target Article"}	2026-11-13 06:13:49.503
f0d78d4d-75c4-4c7c-8d80-a4a5f193e76e	d8640bf5-71dd-4641-81b2-0aa8853eafff	\N	UPDATED	{"version": 2, "wordCount": 5, "changedFields": ["title", "expectedVersion"]}	2026-11-13 06:13:49.524
0345407a-c7c0-4d7e-bc02-aa6422849a89	d8640bf5-71dd-4641-81b2-0aa8853eafff	\N	UPDATED	{"version": 3, "wordCount": 3, "changedFields": ["bodyMarkdown"]}	2026-11-13 06:13:49.543
63030836-5f35-48bc-973b-5bac31d9db0a	e2b39cbd-8f4a-42f0-a7d1-cf8465a9b20d	\N	SCHEDULED	{"newDate": "2026-11-13T06:14:50.113Z", "previousDate": "2026-11-13T06:14:50.113Z"}	2026-11-13 06:13:50.124
0a802327-47d9-49ca-b01b-82fffb8138f2	e2b39cbd-8f4a-42f0-a7d1-cf8465a9b20d	\N	SCHEDULED	{"newDate": "2026-11-13T06:14:50.113Z", "previousDate": "2026-11-13T06:14:50.113Z"}	2026-11-13 06:13:50.137
8afa709b-a165-4933-978c-ac5a4c05293d	e2b39cbd-8f4a-42f0-a7d1-cf8465a9b20d	\N	SCHEDULED	{"newDate": "2026-11-13T06:15:50.139Z", "previousDate": "2026-11-13T06:14:50.113Z"}	2026-11-13 06:13:50.145
4cc94e9f-d9f3-458b-b0c2-9d96c78a9789	6be2963a-520f-43da-90b2-dcb863cc82ee	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://example.com/blog/immediate-worker", "previousStatus": "APPROVED"}	2026-11-13 06:13:50.167
268bad8f-a8e8-4b6f-be06-6d0616ffc07c	211dc085-7c11-4835-979d-7684c5a1a9c4	\N	COMMENTED	{"isReply": true, "commentId": "deff2964-64a2-4438-a487-064b6d8f63c0"}	2026-11-13 06:14:23.708
7b7ae68a-d38a-4137-b9a4-700fb35adeed	211dc085-7c11-4835-979d-7684c5a1a9c4	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 06:14:23.745
36a25340-d786-4aa2-8e62-a2f804074346	211dc085-7c11-4835-979d-7684c5a1a9c4	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T06:14:23.682Z", "previousStatus": "IN_REVIEW"}	2026-11-13 06:14:23.765
e43f9165-f697-47ca-929f-cf24d071b1a2	e264bc1e-d542-438d-bd23-6e3355e546d1	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 06:14:23.778
70cb4600-ed00-4fc1-9ccc-6b721f5a2427	211dc085-7c11-4835-979d-7684c5a1a9c4	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 06:14:23.786
6a8c0842-a40a-4a4b-9de6-412fda517268	6e4d1009-0ba6-425d-a8ad-2511df869991	\N	SCHEDULED	{"newDate": "2026-11-13T06:15:38.913Z", "previousDate": "2026-11-13T06:15:38.913Z"}	2026-11-13 06:14:38.927
afbc2b5b-fddf-41a8-9438-a16734657f07	6e4d1009-0ba6-425d-a8ad-2511df869991	\N	SCHEDULED	{"newDate": "2026-11-13T06:15:38.913Z", "previousDate": "2026-11-13T06:15:38.913Z"}	2026-11-13 06:14:38.943
ecf0b302-aa12-49d7-b3a2-ecea153f765b	6e4d1009-0ba6-425d-a8ad-2511df869991	\N	SCHEDULED	{"newDate": "2026-11-13T06:16:38.948Z", "previousDate": "2026-11-13T06:15:38.913Z"}	2026-11-13 06:14:38.957
fc6a0470-2e60-40dc-9dc2-4207452ef1ef	6e4d1009-0ba6-425d-a8ad-2511df869991	\N	SCHEDULED	{"newDate": null, "previousDate": "2026-11-13T06:16:38.948Z"}	2026-11-13 06:14:38.971
b8ca6340-c248-41ce-9985-37fe9b3fc761	93895812-ec8d-4d3e-9972-7c3b27276e1c	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://example.com/blog/immediate-worker", "previousStatus": "APPROVED"}	2026-11-13 06:14:38.996
55295383-5092-4c63-b78d-936b1d4b98d5	dbe6553f-1974-48da-8d5e-246cd0f533c2	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 09:34:46.095
1f41925b-58e1-434a-9d52-7a2fea3c7c10	8266172b-b30a-464b-bfaf-5f1053babb1c	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test Content Article 1794568670567"}	2026-11-13 11:17:50.578
b5c28fcb-8bdd-44cc-8c12-7bc4118e67b5	8266172b-b30a-464b-bfaf-5f1053babb1c	\N	ASSIGNED	{"role": "SEO_REVIEWER", "assignedTo": "Sarah Miller"}	2026-11-13 11:17:50.595
59c2f779-7b99-4477-8028-baf141a2d0cf	8266172b-b30a-464b-bfaf-5f1053babb1c	\N	UPDATED	{"version": 2, "wordCount": 8, "changedFields": ["title", "changeSummary", "expectedVersion"]}	2026-11-13 11:17:50.63
71b4edca-eb27-4dfc-b59a-6080000526b4	8266172b-b30a-464b-bfaf-5f1053babb1c	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "94bd47bb-e218-42ec-9486-293f03084b6e", "previousStatus": "DRAFT"}	2026-11-13 11:17:50.641
02ffb8df-0047-46d9-977f-ad02c9eeee53	8266172b-b30a-464b-bfaf-5f1053babb1c	\N	SCHEDULED	{"newDate": "2026-11-13T11:18:00.662Z", "previousDate": null}	2026-11-13 11:17:50.668
d58317d3-1333-4f70-a63b-0a456b567d84	8266172b-b30a-464b-bfaf-5f1053babb1c	\N	SCHEDULED	{"feedback": "Approved and queued for scheduled publishing.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-13T11:18:00.662Z", "previousStatus": "IN_REVIEW"}	2026-11-13 11:17:50.677
b124a945-76c7-42e0-9376-d0b9d5e5ae9d	8266172b-b30a-464b-bfaf-5f1053babb1c	\N	SCHEDULED	{"newDate": null, "previousDate": "2026-11-13T11:18:00.662Z"}	2026-11-13 11:17:50.688
d0b325d0-17db-4348-a0c6-f3f63cc80fd4	8266172b-b30a-464b-bfaf-5f1053babb1c	\N	UNASSIGNED	{"role": "SEO_REVIEWER", "unassignedUser": "Sarah Miller"}	2026-11-13 11:17:54.942
a4e9e4dc-6208-45bb-9150-993d7d777d3f	87103be8-6b87-43f9-be97-189eeaf24a21	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test Content Article 1794550471064"}	2026-11-13 06:14:31.079
7792557a-5f8c-4e1a-b51c-523502d23b1c	87103be8-6b87-43f9-be97-189eeaf24a21	\N	UPDATED	{"version": 2, "wordCount": 8, "changedFields": ["title", "changeSummary", "expectedVersion"]}	2026-11-13 06:14:31.167
780f017b-ed11-48f6-a6c9-16c50269fcb6	87103be8-6b87-43f9-be97-189eeaf24a21	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "d33b1958-d8cd-44dc-b311-273efa327b8f", "previousStatus": "DRAFT"}	2026-11-13 06:14:31.189
ff6eec30-a7c2-4c29-a3c9-d12154fff37d	87103be8-6b87-43f9-be97-189eeaf24a21	\N	SCHEDULED	{"newDate": "2026-11-13T06:14:41.223Z", "previousDate": null}	2026-11-13 06:14:31.231
a56cf8f4-5308-4fe2-8908-200854d08562	87103be8-6b87-43f9-be97-189eeaf24a21	\N	SCHEDULED	{"feedback": "Approved and queued for scheduled publishing.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-13T06:14:41.223Z", "previousStatus": "IN_REVIEW"}	2026-11-13 06:14:31.245
822a5579-8718-43d8-807e-83025c79d9f8	87103be8-6b87-43f9-be97-189eeaf24a21	\N	SCHEDULED	{"newDate": null, "previousDate": "2026-11-13T06:14:41.223Z"}	2026-11-13 06:14:31.258
b6b18c2f-d7f1-4ed7-addb-a411e6e3913a	87103be8-6b87-43f9-be97-189eeaf24a21	\N	UNASSIGNED	{"role": "SEO_REVIEWER", "unassignedUser": "Sarah Miller"}	2026-11-13 06:14:31.271
c27829ea-e9e1-49f1-864c-a5bbd381435e	b01f0059-0496-49e3-ae66-d0c3ed69069d	\N	CREATED	{"type": "BLOG_POST", "title": "OCC Concurrency Target Article"}	2026-11-13 06:14:37.677
18ff1d71-9d15-42f5-8bbc-9627ca357b0f	b01f0059-0496-49e3-ae66-d0c3ed69069d	\N	UPDATED	{"version": 2, "wordCount": 5, "changedFields": ["title", "expectedVersion"]}	2026-11-13 06:14:37.73
fd30c8d0-745f-45ce-8d0d-e212468e5b05	b01f0059-0496-49e3-ae66-d0c3ed69069d	\N	UPDATED	{"version": 3, "wordCount": 3, "changedFields": ["bodyMarkdown"]}	2026-11-13 06:14:37.771
d857168f-cda8-4f48-8fc2-77053139a71c	15ea476a-aa51-4e90-8d31-9f6aa2a6856a	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 06:23:54.586
161574a7-c472-4c79-9c78-6a43e8813aa2	556a5e3f-698d-41b2-8343-7751d70e696b	\N	COMMENTED	{"isReply": true, "commentId": "ddd81908-2426-4cb7-ae8c-1afd2a167b12"}	2026-11-13 06:24:18.527
78ef5fc5-b5b2-4027-9d86-cc978f662f5d	556a5e3f-698d-41b2-8343-7751d70e696b	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 06:24:18.567
1ca241c1-6caf-457c-8b60-e3449f846be3	556a5e3f-698d-41b2-8343-7751d70e696b	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T06:24:18.497Z", "previousStatus": "IN_REVIEW"}	2026-11-13 06:24:18.591
11defaf5-8d17-4dc4-ae8d-7e4ee98b3975	e74aeda1-0d5d-422c-95d0-dcb36624ebba	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 06:24:18.609
b64969dd-42c0-4510-9c23-43217aec0ffb	556a5e3f-698d-41b2-8343-7751d70e696b	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 06:24:18.62
8e139ba4-3c0e-4a87-bddf-6320109563ca	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test Content Article 1794551063820"}	2026-11-13 06:24:23.831
6cd83e56-765e-4579-990c-d10fcf685e29	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	\N	ASSIGNED	{"role": "SEO_REVIEWER", "assignedTo": "Sarah Miller"}	2026-11-13 06:24:23.848
5f0427c6-907f-41ab-970b-7e28933862c5	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	\N	UPDATED	{"version": 2, "wordCount": 8, "changedFields": ["title", "changeSummary", "expectedVersion"]}	2026-11-13 06:24:23.88
07c64903-109c-4a07-8ffa-4cad64d52a2e	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "50e4cd7f-69e6-4329-95f0-60965344d058", "previousStatus": "DRAFT"}	2026-11-13 06:24:23.89
1f115ff5-65d8-4d34-8279-851cd53881b6	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	\N	SCHEDULED	{"newDate": "2026-11-13T06:24:33.911Z", "previousDate": null}	2026-11-13 06:24:23.917
2204e2b2-d690-4c8f-adda-5ae36c3913cd	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	\N	SCHEDULED	{"feedback": "Approved and queued for scheduled publishing.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-13T06:24:33.911Z", "previousStatus": "IN_REVIEW"}	2026-11-13 06:24:23.926
5e85a085-88a5-4343-a20e-266f1e18946f	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	\N	SCHEDULED	{"newDate": null, "previousDate": "2026-11-13T06:24:33.911Z"}	2026-11-13 06:24:23.935
10bdb972-df8b-4e6e-ad46-20d4899ca046	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	\N	UNASSIGNED	{"role": "SEO_REVIEWER", "unassignedUser": "Sarah Miller"}	2026-11-13 06:24:23.943
c5e201ff-bef1-4bfd-abb0-0268e23e2676	6dd256c6-6aa2-47d4-9362-1e0302902435	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 09:35:05.346
2da3766e-34fb-4e26-ab8a-931bdc5b5174	6dd256c6-6aa2-47d4-9362-1e0302902435	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T09:35:05.266Z", "previousStatus": "IN_REVIEW"}	2026-11-13 09:35:05.367
54e2840f-22b8-4764-8a10-33b3419771cf	aad86bf5-6a4f-4743-bcdd-ef11ad0e8f57	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 09:35:05.381
5ef084e1-4982-4ad1-bfd3-7f432c53c5ee	6dd256c6-6aa2-47d4-9362-1e0302902435	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 09:35:05.392
d89af23e-4aaf-4a75-bc5d-ff4f34b1558b	400a5d90-6f37-489a-9a44-4373c92822ef	\N	COMMENTED	{"isReply": true, "commentId": "540c7b4e-ebd1-440b-a865-05e217a88b7a"}	2026-11-13 07:09:36.43
8f9cccb6-8535-42b6-b940-7bac00c6dc93	400a5d90-6f37-489a-9a44-4373c92822ef	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 07:09:36.477
a97ed232-6967-431d-a12d-3adfa341daea	400a5d90-6f37-489a-9a44-4373c92822ef	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T07:09:36.399Z", "previousStatus": "IN_REVIEW"}	2026-11-13 07:09:36.5
ecb4e593-4f2b-4d49-b60b-5cbe4a6d4715	17ef62b1-06b2-4d42-8813-2294d40dd3f2	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 07:09:36.515
44ecea82-a351-4bdc-92bc-2fedab26a81d	400a5d90-6f37-489a-9a44-4373c92822ef	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 07:09:36.526
c1dd8f13-63f0-422e-ad3b-bcfd6a45c035	8adcab90-96d8-4e31-a2cf-580f8cb28266	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 07:09:44.349
9155ee5c-b5f7-404a-84db-ee207d9c1947	5f291774-b5ae-4104-9af8-9d4b0849a3a4	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 07:27:39.776
58bc50f6-6166-4992-94be-999f7fd1712a	caaeec7d-40f3-4a0f-9b19-ca5980f91982	\N	COMMENTED	{"isReply": true, "commentId": "8b2ce653-15f6-4a86-9c15-8dc6947ae0d1"}	2026-11-13 07:27:54.791
9212d028-53fe-460d-a182-7fc01f8b1cea	caaeec7d-40f3-4a0f-9b19-ca5980f91982	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 07:27:54.831
de2d37f6-79d3-4476-af3a-f563fd875c9a	caaeec7d-40f3-4a0f-9b19-ca5980f91982	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T07:27:54.765Z", "previousStatus": "IN_REVIEW"}	2026-11-13 07:27:54.854
404f2bd9-ea7e-4297-812d-d4fbb55e0d3b	b990fcaf-d42c-4b23-bd5a-06ed880ead0e	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 07:27:54.869
28f1029d-a9ce-4465-8245-8eb5d79e8cf8	caaeec7d-40f3-4a0f-9b19-ca5980f91982	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 07:27:54.877
e98f7428-93d8-4f7b-b2e1-25dd547c1a3a	93d735c5-276b-4ac3-ba5c-0f8bca209672	\N	COMMENTED	{"isReply": true, "commentId": "0c04599d-afac-4739-bba1-aba67b1d14a2"}	2026-11-13 10:08:10.586
33eff95c-1a0d-4d85-9fa3-646b9217e640	93d735c5-276b-4ac3-ba5c-0f8bca209672	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T10:08:10.558Z", "previousStatus": "IN_REVIEW"}	2026-11-13 10:08:10.651
2cf0896c-6dee-4b0a-a88c-0fdacd969955	a5144ced-dc03-4b01-8211-7b114ca31e87	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 10:08:10.666
e65256f0-2c61-4a84-84bc-535bb5c44230	93d735c5-276b-4ac3-ba5c-0f8bca209672	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 10:08:10.676
0e4a8d1e-6944-4f73-8613-91674a3ce846	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 12:05:44.974
938930bb-03a1-425a-9bcd-bf61a7ea2a37	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-12 13:21:48.418
e22156da-b2c1-4d24-9f9c-73fb417ef2e3	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T12:05:44.889Z", "previousStatus": "IN_REVIEW"}	2026-11-13 12:05:45.006
313feeed-3210-46af-929d-6ffa5b978913	acee0459-4277-4e99-861d-8c49bbbcb591	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 12:05:45.021
d8231f48-78ed-4db3-8c59-f37c6c5ef7aa	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 12:05:45.033
35789abe-b96a-489f-97f5-4847d75a99b0	924e7225-f507-4fa6-ac20-321e5d0fd429	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test Content Article 1794575394146"}	2026-11-13 13:09:54.156
c7b045c9-8394-4b35-bbca-86ed076446b8	924e7225-f507-4fa6-ac20-321e5d0fd429	\N	ASSIGNED	{"role": "SEO_REVIEWER", "assignedTo": "Sarah Miller"}	2026-11-13 13:09:54.177
3ffa226c-0db0-4245-9c98-f3c43e47cf17	924e7225-f507-4fa6-ac20-321e5d0fd429	\N	UPDATED	{"version": 2, "wordCount": 8, "changedFields": ["title", "changeSummary", "expectedVersion"]}	2026-11-13 13:09:54.213
2ebdf3a2-3138-4405-8c8c-c5e66b01f50f	924e7225-f507-4fa6-ac20-321e5d0fd429	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "99516990-6a83-4036-af04-4ad957dc1f6f", "previousStatus": "DRAFT"}	2026-11-13 13:09:54.225
da6318f8-f100-4839-ad4f-18962c1d6d87	924e7225-f507-4fa6-ac20-321e5d0fd429	\N	SCHEDULED	{"newDate": "2026-11-13T13:10:04.256Z", "previousDate": null}	2026-11-13 13:09:54.263
a3729bf3-7eee-42b9-a929-b61341b1a3f3	924e7225-f507-4fa6-ac20-321e5d0fd429	\N	SCHEDULED	{"feedback": "Approved and queued for scheduled publishing.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-13T13:10:04.256Z", "previousStatus": "IN_REVIEW"}	2026-11-13 13:09:54.274
4c527453-9c77-4908-b00f-9061d118d401	924e7225-f507-4fa6-ac20-321e5d0fd429	\N	SCHEDULED	{"newDate": null, "previousDate": "2026-11-13T13:10:04.256Z"}	2026-11-13 13:09:54.285
45bb3a17-389f-45f5-be85-84e3e9dc2db1	924e7225-f507-4fa6-ac20-321e5d0fd429	\N	UNASSIGNED	{"role": "SEO_REVIEWER", "unassignedUser": "Sarah Miller"}	2026-11-13 13:09:58.701
5ac4dd16-0f03-4d86-8c7d-7ac3d0a0ed2c	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "38537298-1862-42b9-ac1a-4b5390d81199", "previousStatus": "DRAFT"}	2026-11-13 12:55:28.299
4338b932-b7af-40ff-8c0b-5159cf75fc15	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	\N	SCHEDULED	{"newDate": "2026-11-13T12:55:38.354Z", "previousDate": null}	2026-11-13 12:55:28.36
36d720c5-d98e-4107-8d51-9f4ab826211e	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	\N	SCHEDULED	{"feedback": "Approved and queued for scheduled publishing.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-13T12:55:38.354Z", "previousStatus": "IN_REVIEW"}	2026-11-13 12:55:28.369
6fb6188e-c18a-4f70-96b7-99b8741db356	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	\N	SCHEDULED	{"newDate": null, "previousDate": "2026-11-13T12:55:38.354Z"}	2026-11-13 12:55:28.38
35ff48b2-b6f7-4072-a1f4-55810eae0247	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	\N	UNASSIGNED	{"role": "SEO_REVIEWER", "unassignedUser": "Sarah Miller"}	2026-11-13 12:55:33.12
67f78bb8-d9d8-442c-867e-561046736147	a769a4f5-6df5-4424-91a1-286b66ada36a	\N	COMMENTED	{"isReply": true, "commentId": "7721095d-6b6c-4dc0-802e-7fa5d86a7ab0"}	2026-11-13 13:39:11.514
9683eecc-42aa-4150-8083-3682fa6f405d	a769a4f5-6df5-4424-91a1-286b66ada36a	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 13:39:11.56
c1ef2b46-a3f3-4e70-bae5-7fc0baaae8f5	a769a4f5-6df5-4424-91a1-286b66ada36a	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T13:39:11.482Z", "previousStatus": "IN_REVIEW"}	2026-11-13 13:39:11.584
f181cca8-2c12-4060-9469-5936dd24ce1a	b3a21968-10dc-4dd1-966e-e0791d287350	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 13:39:11.599
0c1f4b2a-df1d-42c9-9c06-136f34903573	a769a4f5-6df5-4424-91a1-286b66ada36a	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 13:39:11.609
c0bc6212-ed68-42fe-bc00-7df374793686	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	\N	COMMENTED	{"isReply": true, "commentId": "9ce3ee31-20fd-4851-9e7d-4b3b9ab90cdd"}	2026-11-13 10:19:00.436
6a5503eb-88f0-45ad-bc27-dc820c584f65	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 10:19:00.478
4566d505-70d7-4770-91b9-f1ee11c72a7e	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T10:19:00.406Z", "previousStatus": "IN_REVIEW"}	2026-11-13 10:19:00.501
f26740d1-b7bf-4141-aa21-bc046386ed4f	a683c05e-0a91-48f5-9f60-96668a375750	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 10:19:00.516
0520b453-d3aa-45f5-b199-9a4157d9868b	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 10:19:00.526
ada829e9-88a3-4265-94de-51e90b83a288	41584960-6825-4486-8ac9-5c183a29cb93	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 11:31:16.755
616223f0-169c-4d56-a6ae-66f99f280873	2d0d1a8a-9098-4a45-b576-5e961427bccc	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 12:56:09.202
2de30849-90a6-407d-bed5-de8efdf52e8e	73c1fcdc-eeaa-426a-8ea4-91e3f0993dea	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 13:39:27.152
85467ef0-54cd-4dc0-8f1f-ba656e08b9f8	7cec6fd8-0278-4a27-aa54-a4b5becc429f	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 11:17:15.67
915ea5c5-81e7-4b8c-9112-035dc9d79603	ed0183f5-22e6-4df3-911f-eb306908d8d3	\N	CREATED	{"type": "BLOG_POST", "title": "PostgreSQL Architecture Deep Dive 2026"}	2026-11-13 11:38:31.718
7efcdb8a-1fd3-4781-893b-fcb86fbba1d2	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	\N	COMMENTED	{"isReply": true, "commentId": "3b89fb87-c9df-484a-b6aa-b99ed5c3eee3"}	2026-11-13 07:55:07.125
faa7db59-6877-4172-80fd-c854554499f5	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 07:55:07.161
4b303b8f-7e0f-4656-a173-c5eaf6b53de4	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-12 13:21:48.45
b59a89d4-d97f-493d-ba28-0e396fd47c08	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T07:55:07.101Z", "previousStatus": "IN_REVIEW"}	2026-11-13 07:55:07.179
775ed669-a166-4cc8-9640-c442734020ce	d3e28286-97d9-42d3-b01b-7f50eb40b9bb	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 07:55:07.191
2713c9f1-a341-4ffb-ace9-f3f1f54dc339	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 07:55:07.2
412a6b7b-d35c-4e8d-8d36-c9d116ce30d2	33d51453-1725-43db-8628-dc0741dfcff3	\N	COMMENTED	{"isReply": true, "commentId": "601c7df5-5edd-40c3-a5b0-23507baf8416"}	2026-11-13 12:57:01.837
a821afb6-21bb-4b1c-a6f1-784cc617a190	33d51453-1725-43db-8628-dc0741dfcff3	\N	CHANGES_REQUESTED	{"feedback": "Please refine the introduction and clarify H2 hierarchy.", "newStatus": "CHANGES_REQUESTED", "previousStatus": "IN_REVIEW"}	2026-11-13 12:57:01.881
e0120abe-2fa1-4ef9-b6d0-ff0851ea33de	33d51453-1725-43db-8628-dc0741dfcff3	\N	SCHEDULED	{"feedback": "High-quality editorial structure. Approved for publication.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-27T12:57:01.810Z", "previousStatus": "IN_REVIEW"}	2026-11-13 12:57:01.903
6449d8e0-7ed2-42fb-aab7-c0ad0b86de36	94a5dce2-7225-4247-a5e2-63431f8a48f9	\N	APPROVED	{"feedback": "Approved for immediate publication.", "newStatus": "APPROVED", "scheduledFor": null, "previousStatus": "IN_REVIEW"}	2026-11-13 12:57:01.921
037f5985-4926-40fe-bad0-83a9e0f1b133	33d51453-1725-43db-8628-dc0741dfcff3	\N	PUBLISHED	{"newStatus": "PUBLISHED", "isAutomated": false, "triggerType": "USER", "publishedUrl": "https://acmecloud.io/blog/b2b-saas-growth-marketing-2026", "previousStatus": "SCHEDULED"}	2026-11-13 12:57:01.934
61616331-8680-47d7-af61-c76c5f0a3409	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	\N	CREATED	{"type": "BLOG_POST", "title": "E2E Test Content Article 1794577177449"}	2026-11-13 13:39:37.467
fc74b43f-7eef-4c50-9563-e956e6bd35f9	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	\N	ASSIGNED	{"role": "SEO_REVIEWER", "assignedTo": "Sarah Miller"}	2026-11-13 13:39:37.503
49e80c87-a5c6-4a11-8ae3-63ea72cd904d	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	\N	UPDATED	{"version": 2, "wordCount": 8, "changedFields": ["title", "changeSummary", "expectedVersion"]}	2026-11-13 13:39:37.572
3356f432-5845-4e83-b648-42265017d696	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "2e77a070-39c2-4da4-a48b-b38aca1ba9a9", "previousStatus": "DRAFT"}	2026-11-13 13:39:37.603
714946f5-aa1e-464a-8b7c-4cfc0753c259	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	\N	SCHEDULED	{"newDate": "2026-11-13T13:39:47.648Z", "previousDate": null}	2026-11-13 13:39:37.657
ca2dd265-a1f1-4bf9-8f2a-5e7ac81a97f3	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	\N	SCHEDULED	{"feedback": "Approved and queued for scheduled publishing.", "newStatus": "SCHEDULED", "scheduledFor": "2026-11-13T13:39:47.648Z", "previousStatus": "IN_REVIEW"}	2026-11-13 13:39:37.675
1c96a984-c83d-496e-aeae-b709c059af31	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	\N	SCHEDULED	{"newDate": null, "previousDate": "2026-11-13T13:39:47.648Z"}	2026-11-13 13:39:37.697
5fd71453-62c8-4a43-abcd-5ed025176811	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-12 13:17:13.123
19418d54-a9aa-4e00-b659-84375da6c01b	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-12 13:17:13.153
8b4650d6-7d1e-4600-8891-06d919fdcae5	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	\N	SCHEDULED	{"newDate": "2026-11-26T13:17:13.222Z", "previousDate": "2026-11-19T13:17:13.112Z"}	2026-11-12 13:17:13.229
035dbf0d-f2b4-413d-b66d-42c1da56b3d0	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	\N	COMMENTED	{"isReply": false, "commentId": "07b82f65-ba1b-4f80-90fe-d7df3e772ec4"}	2026-11-12 13:17:13.239
350edb13-b900-4d72-9c74-1b1e415e08d1	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "afeb54e9-935b-4e88-bcb3-9d877f48a57a", "previousStatus": "DRAFT"}	2026-11-12 13:17:13.27
262fbb35-d32e-48f9-874d-4c0010ba0783	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "e1ac7136-9c7e-473c-8eff-c59f2557997a", "previousStatus": "CHANGES_REQUESTED"}	2026-11-12 13:17:13.295
9738f242-e2d6-4bb9-86c2-eb232d1054d0	c0addf8f-ce0a-453e-86e3-a0aae293d920	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-12 13:17:59.025
18436372-b4fe-4a77-a27c-d97c0cf0427a	c0addf8f-ce0a-453e-86e3-a0aae293d920	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-12 13:17:59.054
4db65e8e-8c81-4688-8a2c-d42db4c4a217	c0addf8f-ce0a-453e-86e3-a0aae293d920	\N	SCHEDULED	{"newDate": "2026-11-26T13:17:59.121Z", "previousDate": "2026-11-19T13:17:59.014Z"}	2026-11-12 13:17:59.127
7d6c03e0-c8ad-4deb-a7aa-df788d794135	c0addf8f-ce0a-453e-86e3-a0aae293d920	\N	COMMENTED	{"isReply": false, "commentId": "83fb18ae-d76d-4632-9532-58638b7f619d"}	2026-11-12 13:17:59.137
aa35b3b8-e7ca-4fb6-ab0c-dcdf21d5ede4	c0addf8f-ce0a-453e-86e3-a0aae293d920	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "cdfa4100-c4f9-4e82-8f06-d61998221999", "previousStatus": "DRAFT"}	2026-11-12 13:17:59.168
ebdbc5ed-5fb4-472a-8e53-b33262f77a2f	c0addf8f-ce0a-453e-86e3-a0aae293d920	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "a2d22072-30c7-457e-94f5-ebe65fec6f7b", "previousStatus": "CHANGES_REQUESTED"}	2026-11-12 13:17:59.196
01891759-923e-4536-93b3-dbe91cf855f9	3f108b77-821e-4893-9e8c-44b9eb47bf0d	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-12 13:21:18.98
59a53ed0-7996-4e6f-b4d2-6332bc4b1fc0	3f108b77-821e-4893-9e8c-44b9eb47bf0d	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-12 13:21:19.011
bedaf508-8e42-43ad-9eaf-fae6d01c0df3	3f108b77-821e-4893-9e8c-44b9eb47bf0d	\N	SCHEDULED	{"newDate": "2026-11-26T13:21:19.099Z", "previousDate": "2026-11-19T13:21:18.968Z"}	2026-11-12 13:21:19.106
56c3c1b8-38ca-4d72-ba8e-368933698d3e	3f108b77-821e-4893-9e8c-44b9eb47bf0d	\N	COMMENTED	{"isReply": false, "commentId": "34619bf5-5db1-4350-9a4d-07e78a2ec16d"}	2026-11-12 13:21:19.116
80b19c26-25db-4421-b33c-00139272acd1	3f108b77-821e-4893-9e8c-44b9eb47bf0d	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "630e3991-75f9-479e-89fa-9ee865d444ec", "previousStatus": "DRAFT"}	2026-11-12 13:21:19.148
cf698a04-b279-4bbb-ad8c-ffa3b3e0f659	3f108b77-821e-4893-9e8c-44b9eb47bf0d	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "ac819ae6-c3b3-408c-b1b2-3505aefc4ee8", "previousStatus": "CHANGES_REQUESTED"}	2026-11-12 13:21:19.174
a4717159-deb9-40f2-830b-d200875b577a	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	\N	SCHEDULED	{"newDate": "2026-11-26T13:21:48.519Z", "previousDate": "2026-11-19T13:21:48.406Z"}	2026-11-12 13:21:48.525
5e8ef415-ab1f-4f60-8782-2fc9caa2aa04	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	\N	COMMENTED	{"isReply": false, "commentId": "3d747bf2-fe44-4e7b-b51f-f38526e087a3"}	2026-11-12 13:21:48.534
cc09b947-b822-4c1b-b83c-22826656a1b9	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "14fb5670-ea4f-4a54-abd5-05098fd0864e", "previousStatus": "DRAFT"}	2026-11-12 13:21:48.564
0a490ac0-8256-4c2e-a32c-f9d5fbffe0f6	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "1ccd9196-6660-4f0c-bd66-637c9182e2d3", "previousStatus": "CHANGES_REQUESTED"}	2026-11-12 13:21:48.588
51630564-2d0f-497c-9d07-70f53fd02414	c26f1ca7-e8eb-465e-becb-813d46709601	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-12 14:00:02.185
e665ac8b-fcab-47ae-887f-8694d7675f1d	c26f1ca7-e8eb-465e-becb-813d46709601	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-12 14:00:02.251
0bfb4c91-02aa-4bcd-8bc0-a2052a0f3db9	c26f1ca7-e8eb-465e-becb-813d46709601	\N	SCHEDULED	{"newDate": "2026-11-26T14:00:02.382Z", "previousDate": "2026-11-19T14:00:02.161Z"}	2026-11-12 14:00:02.391
1e6dd285-c962-441f-903f-fd5bf156de41	c26f1ca7-e8eb-465e-becb-813d46709601	\N	COMMENTED	{"isReply": false, "commentId": "b2bf3f2b-e061-40ac-a6d9-78e8eef26861"}	2026-11-12 14:00:02.41
1df47a24-f21c-448b-a767-2af133d48f5e	c26f1ca7-e8eb-465e-becb-813d46709601	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "e0e05329-b21b-4bcb-9a30-701534fc0608", "previousStatus": "DRAFT"}	2026-11-12 14:00:02.514
a0b47875-bf25-46b9-a679-3f2f4717a42f	c26f1ca7-e8eb-465e-becb-813d46709601	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "1c55ead6-7081-4a93-8fff-d648c30a0a59", "previousStatus": "CHANGES_REQUESTED"}	2026-11-12 14:00:02.562
5c7239c5-0a69-4737-ba74-205346d87aa3	39a75d48-f31e-4675-afc7-6fe57acb2354	\N	COMMENTED	{"isReply": false, "commentId": "eb1c4fc0-d21e-4e8c-bb07-202a662a1578"}	2026-11-13 05:46:35.478
45782c2b-fd11-433f-a1cf-354ab3adac59	677de2dd-1a35-4634-8c2a-f91761d9c92a	\N	COMMENTED	{"isReply": false, "commentId": "c1693065-ff90-48a7-bfe5-074c67bce20b"}	2026-11-13 05:47:05.446
f067a69b-b9ec-4cc8-a3c4-3dfda14570b4	8a40d939-6b19-4f0f-b3c6-d863d3f69098	\N	COMMENTED	{"isReply": false, "commentId": "bc303c8c-9484-40e7-94d9-949089aa4473"}	2026-11-13 05:47:59.229
601647eb-6e36-45d4-936b-f975c0604c37	92252fa3-51d3-4e98-97f1-a3189d3221d6	\N	COMMENTED	{"isReply": false, "commentId": "41644937-99a6-4640-97fc-bc796675e7b4"}	2026-11-13 05:51:37.971
bf25fdc9-1844-462a-bed2-43276f008958	508b78a7-9ed5-4d5b-9289-ec19f500478b	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 11:17:44.978
8f1b3076-66db-4781-8110-fe5352170235	508b78a7-9ed5-4d5b-9289-ec19f500478b	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 11:17:45.015
9048c7a1-5044-489c-8a99-118750bb7b8a	508b78a7-9ed5-4d5b-9289-ec19f500478b	\N	SCHEDULED	{"newDate": "2026-11-27T11:17:45.082Z", "previousDate": "2026-11-20T11:17:44.964Z"}	2026-11-13 11:17:45.089
aa5d0e45-c71f-420c-9419-d131b751fc8c	508b78a7-9ed5-4d5b-9289-ec19f500478b	\N	COMMENTED	{"isReply": false, "commentId": "5ef90aee-e3e0-4374-8790-2e1f59464a68"}	2026-11-13 11:17:45.1
64ca5c4f-a723-4906-af4f-bdb8137d2726	508b78a7-9ed5-4d5b-9289-ec19f500478b	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "3eadc2d2-4719-456c-929f-270a9ae2c1bb", "previousStatus": "DRAFT"}	2026-11-13 11:17:45.13
129fe1f9-bb65-469f-96ba-386097f5c7aa	508b78a7-9ed5-4d5b-9289-ec19f500478b	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "dea1ebd1-51ad-409f-b193-d666fb169093", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 11:17:45.157
97555415-f79e-448c-b4a5-fe823f846f3b	3dd1a52d-4666-41dd-971a-936b0ca63287	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 09:26:41.14
1912e616-931c-4d6d-af3e-d182e72425a9	3dd1a52d-4666-41dd-971a-936b0ca63287	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 09:26:41.179
00cbcc47-1760-4792-b794-0efd035bc549	3dd1a52d-4666-41dd-971a-936b0ca63287	\N	SCHEDULED	{"newDate": "2026-11-27T09:26:41.221Z", "previousDate": "2026-11-20T09:26:41.128Z"}	2026-11-13 09:26:41.227
51a37c08-0679-4eed-b3c3-eb5630bf43dc	3dd1a52d-4666-41dd-971a-936b0ca63287	\N	COMMENTED	{"isReply": false, "commentId": "6a047766-ab96-4ace-86eb-b8a7f0cc7168"}	2026-11-13 09:26:41.237
c5a68a1f-f858-40b1-93ce-1bb37e995cf4	3dd1a52d-4666-41dd-971a-936b0ca63287	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "895d2572-8d89-4fbd-b410-eda88adda113", "previousStatus": "DRAFT"}	2026-11-13 09:26:41.269
55beee11-a48b-4513-994d-0d4f521dcc1b	3dd1a52d-4666-41dd-971a-936b0ca63287	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "4d2dee30-ffc6-42f4-8925-2f6721a627c1", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 09:26:41.295
973c6e2e-9684-40ce-9673-41205dbee4dd	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 05:58:20.301
b77b2961-400b-428e-8972-9d18eba8cad8	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 05:58:20.333
3b5348cf-e49d-4370-a286-cea0cc165035	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	\N	SCHEDULED	{"newDate": "2026-11-27T05:58:20.399Z", "previousDate": "2026-11-20T05:58:20.287Z"}	2026-11-13 05:58:20.406
ff64563d-b135-4b87-83c9-b3d4336da748	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	\N	COMMENTED	{"isReply": false, "commentId": "62c8a320-ed99-4648-9b7b-0fc12b5cd296"}	2026-11-13 05:58:20.417
01d00703-bbe9-4f7d-9378-7e69b1a21907	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "04f8e50f-a87e-4b58-b520-e300b0726212", "previousStatus": "DRAFT"}	2026-11-13 05:58:20.448
eb9c280f-8e59-4ed4-b7ef-eca87234ad64	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "4297bfa1-fff0-4c3d-8075-f94c687e9478", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 05:58:20.474
0019e1a1-90ad-45c0-9d7f-f17136544961	b263235f-f423-48f5-8795-2972c012a38a	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 06:11:49.095
2039e7f7-7a0d-4639-ba97-5b8919db3094	b263235f-f423-48f5-8795-2972c012a38a	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 06:11:49.128
e1a46535-e7c6-4c4b-a936-d0f80d6178f7	b263235f-f423-48f5-8795-2972c012a38a	\N	SCHEDULED	{"newDate": "2026-11-27T06:11:49.205Z", "previousDate": "2026-11-20T06:11:49.082Z"}	2026-11-13 06:11:49.213
35352e34-c81a-4a2a-b856-70b13040b0f6	b263235f-f423-48f5-8795-2972c012a38a	\N	COMMENTED	{"isReply": false, "commentId": "8c0e54f9-ec57-424a-98f7-66f9d517ee19"}	2026-11-13 06:11:49.224
532cef4e-7b11-40ad-9b75-097030fdcd2f	b263235f-f423-48f5-8795-2972c012a38a	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "db78f8f8-4ebf-40cc-a0a1-a53a46292194", "previousStatus": "DRAFT"}	2026-11-13 06:11:49.253
6607ae74-d4d3-4334-9207-b6c4dfb5bb5e	b263235f-f423-48f5-8795-2972c012a38a	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "5ae2f078-ae90-4afd-a521-075048631e77", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 06:11:49.281
28fd2d60-24f8-42fd-b97d-de2b4d33d913	211dc085-7c11-4835-979d-7684c5a1a9c4	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 06:14:23.578
3aefcbad-cfcc-4e25-a009-890a3d25b766	211dc085-7c11-4835-979d-7684c5a1a9c4	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 06:14:23.612
c0fb7d5c-f53c-4a29-b0f6-368e8ef2cc20	211dc085-7c11-4835-979d-7684c5a1a9c4	\N	SCHEDULED	{"newDate": "2026-11-27T06:14:23.682Z", "previousDate": "2026-11-20T06:14:23.563Z"}	2026-11-13 06:14:23.69
03aed4a9-7cac-4201-8085-785b5cd30c52	211dc085-7c11-4835-979d-7684c5a1a9c4	\N	COMMENTED	{"isReply": false, "commentId": "ca697a8c-d8bc-42fa-a847-153012993945"}	2026-11-13 06:14:23.701
ac45651d-aa44-44a6-87c8-ba0ed78d5c14	211dc085-7c11-4835-979d-7684c5a1a9c4	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "d3c3a80c-6313-4f57-aade-28daf6a60819", "previousStatus": "DRAFT"}	2026-11-13 06:14:23.728
9a65c9ce-4d42-4647-baf2-8bb9df3ea2e9	211dc085-7c11-4835-979d-7684c5a1a9c4	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "aedc5c72-1a8d-4fef-8fd4-82d5c7252ef1", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 06:14:23.752
85118f83-aba6-49b7-8422-983134593e4c	8266172b-b30a-464b-bfaf-5f1053babb1c	\N	COMMENTED	{"isReply": false, "commentId": "90895879-62d5-455f-b886-2ecfea83b926"}	2026-11-13 11:17:50.652
e77c9c63-01c7-4308-9f88-daef12c3bd14	87103be8-6b87-43f9-be97-189eeaf24a21	\N	COMMENTED	{"isReply": false, "commentId": "f2d9dafd-dcd6-4d41-ad8b-824a5f8d2079"}	2026-11-13 06:14:31.209
e3a02bef-9be1-47b9-843a-0027b3079c3f	556a5e3f-698d-41b2-8343-7751d70e696b	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 06:24:18.394
26599e93-0b0e-491e-96c4-9f4edb0104dc	556a5e3f-698d-41b2-8343-7751d70e696b	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 06:24:18.429
bfbb0e10-78d3-4d71-9f86-b937acfb0a2e	556a5e3f-698d-41b2-8343-7751d70e696b	\N	SCHEDULED	{"newDate": "2026-11-27T06:24:18.497Z", "previousDate": "2026-11-20T06:24:18.381Z"}	2026-11-13 06:24:18.503
a16e4ee4-ba2e-4b0a-a025-b08350e8c328	556a5e3f-698d-41b2-8343-7751d70e696b	\N	COMMENTED	{"isReply": false, "commentId": "66ff0e17-b11e-443a-a1f9-919169a63b05"}	2026-11-13 06:24:18.515
daf5c7dc-3b8f-4381-82c7-7f7a3985594c	556a5e3f-698d-41b2-8343-7751d70e696b	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "7cc8eeea-85c0-4bee-a0ed-53ef9936cdaa", "previousStatus": "DRAFT"}	2026-11-13 06:24:18.547
040ebde1-492e-4606-a9cb-87b4a8dc2318	556a5e3f-698d-41b2-8343-7751d70e696b	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "b40b47ba-5511-4787-879d-825b68e43ce4", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 06:24:18.574
dacafffa-09b4-4551-b0d4-af998c3b4c6f	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	\N	COMMENTED	{"isReply": false, "commentId": "3e1dd3fb-47ec-4270-8eb4-cc8107248399"}	2026-11-13 06:24:23.901
e64c4f33-09e1-4e9d-8125-08e64942db3f	6dd256c6-6aa2-47d4-9362-1e0302902435	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 09:35:05.189
05318669-7fa7-4008-9aec-80f70626938c	6dd256c6-6aa2-47d4-9362-1e0302902435	\N	SCHEDULED	{"newDate": "2026-11-27T09:35:05.266Z", "previousDate": "2026-11-20T09:35:05.138Z"}	2026-11-13 09:35:05.275
f7770db7-d9b5-4491-b423-1eb2be221784	6dd256c6-6aa2-47d4-9362-1e0302902435	\N	COMMENTED	{"isReply": false, "commentId": "2399978a-0157-47be-ae68-67a42c7cb925"}	2026-11-13 09:35:05.29
7559367e-9e08-4f7b-83aa-28a8f58cbba3	6dd256c6-6aa2-47d4-9362-1e0302902435	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "d59825c1-c941-432c-a86c-9fa93d553143", "previousStatus": "DRAFT"}	2026-11-13 09:35:05.322
8c2f0dc9-6de4-4058-a933-7d81c632af0c	6dd256c6-6aa2-47d4-9362-1e0302902435	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "68db31c4-2971-4fa2-86c0-7e5b6592e4e5", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 09:35:05.354
8ba6ff6c-495e-4a6c-b298-25fd019b4e0d	93d735c5-276b-4ac3-ba5c-0f8bca209672	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 10:08:10.479
ae2b6a24-9d08-4826-882c-c66bf990eeb3	93d735c5-276b-4ac3-ba5c-0f8bca209672	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 10:08:10.518
6c5c77b3-4350-4aad-bb3b-be06d023acb9	400a5d90-6f37-489a-9a44-4373c92822ef	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 07:09:36.171
e445193d-67a4-4326-9899-d2b77ccc51fe	400a5d90-6f37-489a-9a44-4373c92822ef	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 07:09:36.21
b6784852-2afc-408c-b09e-2d236268ca15	400a5d90-6f37-489a-9a44-4373c92822ef	\N	SCHEDULED	{"newDate": "2026-11-27T07:09:36.399Z", "previousDate": "2026-11-20T07:09:36.158Z"}	2026-11-13 07:09:36.406
e2af7905-9931-4628-b372-9c9b847fdd49	400a5d90-6f37-489a-9a44-4373c92822ef	\N	COMMENTED	{"isReply": false, "commentId": "2bb67544-45e7-4e6e-a98a-b245e3bf0f48"}	2026-11-13 07:09:36.417
9e52c187-521b-4ed3-80b4-257b718b85a0	400a5d90-6f37-489a-9a44-4373c92822ef	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "4526a23e-c564-4064-b72c-a39b139a5181", "previousStatus": "DRAFT"}	2026-11-13 07:09:36.456
400a912c-ba69-4419-bc76-5007191904eb	400a5d90-6f37-489a-9a44-4373c92822ef	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "a779bdf0-e62c-49ed-a588-d0c20cdaebe6", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 07:09:36.485
dabf50fd-793b-4bf4-9e5e-b14d24377422	caaeec7d-40f3-4a0f-9b19-ca5980f91982	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 07:27:54.652
e242d5e4-ba17-405d-a3d4-8e246aeb5d21	caaeec7d-40f3-4a0f-9b19-ca5980f91982	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 07:27:54.686
a49a1287-68ab-44dd-833a-33cae3afc49a	caaeec7d-40f3-4a0f-9b19-ca5980f91982	\N	SCHEDULED	{"newDate": "2026-11-27T07:27:54.765Z", "previousDate": "2026-11-20T07:27:54.640Z"}	2026-11-13 07:27:54.771
53d49337-b659-42fa-b2d0-aae3b945ec19	caaeec7d-40f3-4a0f-9b19-ca5980f91982	\N	COMMENTED	{"isReply": false, "commentId": "d533596e-1ecc-4bdc-8fa5-b51185624901"}	2026-11-13 07:27:54.783
de137484-f1dc-4f8e-8e08-ed370af09f61	caaeec7d-40f3-4a0f-9b19-ca5980f91982	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "4b87507d-b1e4-4a19-a4a4-6b3e74a8b3b1", "previousStatus": "DRAFT"}	2026-11-13 07:27:54.812
4766ff98-b3a4-4012-9cfe-14822d085b3f	caaeec7d-40f3-4a0f-9b19-ca5980f91982	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "9cf73981-c25b-441b-9065-90f0f20035ef", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 07:27:54.839
9cc22717-8a26-4dec-a582-d4d608a9ac69	93d735c5-276b-4ac3-ba5c-0f8bca209672	\N	SCHEDULED	{"newDate": "2026-11-27T10:08:10.558Z", "previousDate": "2026-11-20T10:08:10.462Z"}	2026-11-13 10:08:10.566
c51d546c-2a1e-4438-ace7-e3235779fc91	93d735c5-276b-4ac3-ba5c-0f8bca209672	\N	COMMENTED	{"isReply": false, "commentId": "20475a66-5e4f-4b39-829a-cf6ecafac116"}	2026-11-13 10:08:10.577
6d2f724c-fd8c-4228-8df9-7828a43d089c	93d735c5-276b-4ac3-ba5c-0f8bca209672	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "4d0a66e9-7dbb-49e4-8a51-8b3c700a1c03", "previousStatus": "DRAFT"}	2026-11-13 10:08:10.611
45dd6acc-6337-4977-b4da-b84658d35280	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 12:05:44.655
66b28169-34f9-40ba-bb03-30c9bd5fb2f8	93d735c5-276b-4ac3-ba5c-0f8bca209672	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "17492d5c-7ffa-4a38-aa21-839e5f75a51b", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 10:08:10.638
6fff1b79-2ea1-4d94-a938-9f964949ee5f	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 12:05:44.697
0dc4b3f9-2708-4349-9e2d-028ed03ff3a1	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	\N	SCHEDULED	{"newDate": "2026-11-27T12:05:44.889Z", "previousDate": "2026-11-20T12:05:44.642Z"}	2026-11-13 12:05:44.896
b9993945-76a5-4c37-9f0d-e3f14ca28768	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	\N	COMMENTED	{"isReply": false, "commentId": "9ff95084-548e-454b-8055-9b87b3d79a3c"}	2026-11-13 12:05:44.914
06cd7613-4f1f-4a97-bf8b-337338f038a8	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "96da074c-8237-411a-94ef-51117454948d", "previousStatus": "DRAFT"}	2026-11-13 12:05:44.952
e5960de9-c6d9-4af6-8a6e-eed27e381d8e	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "59866fe1-e40f-47d3-b002-f3a7f842ebf8", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 12:05:44.984
0084c53d-fcba-4e81-a7dc-8bc13a350470	924e7225-f507-4fa6-ac20-321e5d0fd429	\N	COMMENTED	{"isReply": false, "commentId": "91e22e19-e475-467d-8528-3765b652ff0a"}	2026-11-13 13:09:54.241
5d352436-0f4c-4caf-a451-a7b2c9d73e69	badb79fd-fe30-4149-af54-c44d974d6bae	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 07:33:35.02
b30378e5-3ec4-4245-be8c-4f79ad437eb3	badb79fd-fe30-4149-af54-c44d974d6bae	\N	SCHEDULED	{"newDate": "2026-11-27T07:33:35.097Z", "previousDate": "2026-11-20T07:33:34.969Z"}	2026-11-13 07:33:35.103
d9416467-b432-4f26-9cbf-d3fee3331204	badb79fd-fe30-4149-af54-c44d974d6bae	\N	COMMENTED	{"isReply": false, "commentId": "a4296917-e176-476f-9a15-e93c94f2ee5f"}	2026-11-13 07:33:35.115
004bc1eb-bb3b-4107-8e69-52c23832c15a	badb79fd-fe30-4149-af54-c44d974d6bae	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "e95b8a69-ac98-4936-b682-fc390caaf6e1", "previousStatus": "DRAFT"}	2026-11-13 07:33:35.144
ccac5076-7106-4553-98a4-c9ff853258c4	badb79fd-fe30-4149-af54-c44d974d6bae	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "b7e4085b-2884-4083-a68a-2475c4f9ae7d", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 07:33:35.171
673de6fd-6a45-4723-b7ac-dc97044e2739	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	\N	COMMENTED	{"isReply": false, "commentId": "64ae3e35-c475-4d83-9f7f-b00510b20b5b"}	2026-11-13 12:55:28.342
8a2ffb06-edbc-4ca3-98e0-4ecc3f3add17	a769a4f5-6df5-4424-91a1-286b66ada36a	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 13:39:11.356
0771214a-3734-4509-bbbf-8590273f9556	a769a4f5-6df5-4424-91a1-286b66ada36a	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 13:39:11.402
234ec222-cbc3-499f-aef8-484b0c9d6530	a769a4f5-6df5-4424-91a1-286b66ada36a	\N	SCHEDULED	{"newDate": "2026-11-27T13:39:11.482Z", "previousDate": "2026-11-20T13:39:11.341Z"}	2026-11-13 13:39:11.488
5c6659ce-893d-437a-ab51-828b1db81f20	a769a4f5-6df5-4424-91a1-286b66ada36a	\N	COMMENTED	{"isReply": false, "commentId": "c9d42b33-1804-47d0-b267-28547b42397f"}	2026-11-13 13:39:11.505
cce9c9b7-e956-4b86-8249-8811ef750d93	a769a4f5-6df5-4424-91a1-286b66ada36a	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "69d67d2e-c735-47b7-b74a-81264ed92f6e", "previousStatus": "DRAFT"}	2026-11-13 13:39:11.538
e529467f-b770-4b28-8a01-b124c3690aa1	a769a4f5-6df5-4424-91a1-286b66ada36a	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "019c78a7-c6f8-42c5-9680-ebe80159d099", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 13:39:11.57
7ab845c2-6ae5-4563-ae45-bcab1e33b924	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 10:19:00.187
c40715fe-5f46-4357-9a8b-88e6db49922c	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 10:19:00.226
cbcab78e-c850-4056-9960-f2ae14c23100	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	\N	SCHEDULED	{"newDate": "2026-11-27T10:19:00.406Z", "previousDate": "2026-11-20T10:19:00.173Z"}	2026-11-13 10:19:00.414
60f4a4bd-d3b1-41f6-91b8-e535db629019	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	\N	COMMENTED	{"isReply": false, "commentId": "60da1526-6857-4824-99bb-23235402c4e0"}	2026-11-13 10:19:00.427
70f81c57-78bd-4e4e-a5ae-011846ddd96c	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "55f67fb9-d1bd-4899-8536-60a91cb9afc7", "previousStatus": "DRAFT"}	2026-11-13 10:19:00.458
e17d8620-8008-464d-9a50-fed0d62f4ce2	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "0dacf2e2-80ce-47b1-bfa3-90e824848d3c", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 10:19:00.487
83f9ed95-fd91-4a84-aff2-5a9c8d04f9c7	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 07:55:06.889
0d8aec5c-d2cd-4570-9c8d-7607a818f084	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 07:55:06.921
41859ee6-14ae-499c-a14b-cfb0950c3e05	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	\N	SCHEDULED	{"newDate": "2026-11-27T07:55:07.101Z", "previousDate": "2026-11-20T07:55:06.878Z"}	2026-11-13 07:55:07.108
be1edac7-296a-4e7b-9257-73bfb6bb61e7	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	\N	COMMENTED	{"isReply": false, "commentId": "807c49e4-12e4-4bff-ab6e-52d4f9158011"}	2026-11-13 07:55:07.118
f9908d8f-a47a-4a47-8807-fd90f4036120	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "49236da0-f9a3-4976-9461-04c394268950", "previousStatus": "DRAFT"}	2026-11-13 07:55:07.144
8825f53e-9613-4f31-9f83-ad24801e5165	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "3dfe9f0f-4776-4b2c-8fcf-eb0bdf1aa48b", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 07:55:07.168
ead156e9-ca00-4746-a09d-068e2d61edd4	33d51453-1725-43db-8628-dc0741dfcff3	\N	CREATED	{"type": "BLOG_POST", "title": "Complete Guide to B2B SaaS Growth Marketing 2026"}	2026-11-13 12:57:01.7
6064333e-e96a-4e74-a700-af1a42b08aaf	33d51453-1725-43db-8628-dc0741dfcff3	\N	UPDATED	{"version": 2, "wordCount": 16, "changedFields": ["bodyMarkdown", "changeSummary"]}	2026-11-13 12:57:01.736
19f88d05-928c-4e67-8ecc-60ae0d0aa9e1	33d51453-1725-43db-8628-dc0741dfcff3	\N	SCHEDULED	{"newDate": "2026-11-27T12:57:01.810Z", "previousDate": "2026-11-20T12:57:01.686Z"}	2026-11-13 12:57:01.817
f4062aef-a409-480a-b651-1e3aacd85967	33d51453-1725-43db-8628-dc0741dfcff3	\N	COMMENTED	{"isReply": false, "commentId": "eaea0a67-203e-4ad2-af9c-294f3e537052"}	2026-11-13 12:57:01.829
c74b7cca-6ccc-488e-bba6-6755c5df6020	33d51453-1725-43db-8628-dc0741dfcff3	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "b6250300-dc3a-4220-b3c4-d52f22e46e48", "previousStatus": "DRAFT"}	2026-11-13 12:57:01.859
6430659b-033a-4685-b33b-81c5a99b4435	33d51453-1725-43db-8628-dc0741dfcff3	\N	SUBMITTED_FOR_REVIEW	{"version": 2, "newStatus": "IN_REVIEW", "approvalId": "6091e4d6-2c2a-4dca-b78c-0279943c4a07", "previousStatus": "CHANGES_REQUESTED"}	2026-11-13 12:57:01.889
2c2787f0-1e64-4067-aba5-4d696aae4600	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	\N	COMMENTED	{"isReply": false, "commentId": "17c328e5-2ed4-455a-a3f5-7feef425bf05"}	2026-11-13 13:39:37.63
\.


--
-- Data for Name: content_approvals; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.content_approvals (id, content_item_id, reviewer_id, requested_by_id, status, decision, feedback, version, decision_at, created_at) FROM stdin;
2163c5d4-7279-419d-9ab5-cb5c2bc414c1	c8ebceb2-16cd-4ba0-968a-ca3aba9e880a	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	APPROVED	APPROVED	Approved for publication.	1	2026-11-13 06:34:44.469	2026-11-13 06:34:39.564
dc27ae40-f3b1-442e-aed8-27bf38effded	8adcab90-96d8-4e31-a2cf-580f8cb28266	\N	61598273-2178-4b24-91e8-6a38f0da5a0a	PENDING	\N	\N	1	\N	2026-11-13 07:20:18.068
863cd71e-263d-404b-b6ea-7f17ca9537c5	b990fcaf-d42c-4b23-bd5a-06ed880ead0e	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 07:27:54.867	2026-11-13 07:27:54.867
0677173e-59eb-4ef7-a5ca-8ebd5c45742e	9f5ebb21-aec9-4f5a-b778-73bc20ec4cb1	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 06:11:49.304	2026-11-13 06:11:49.306
368c1d9e-b9bc-46b0-8782-a9f3025ae1bc	e264bc1e-d542-438d-bd23-6e3355e546d1	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 06:14:23.776	2026-11-13 06:14:23.777
bdf701c2-bdeb-4bc1-bf3a-609bf75b7210	e74aeda1-0d5d-422c-95d0-dcb36624ebba	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 06:24:18.606	2026-11-13 06:24:18.607
a0e9aa61-e9b6-4fd6-be3b-2d3e5aa5b9eb	17ef62b1-06b2-4d42-8813-2294d40dd3f2	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 07:09:36.514	2026-11-13 07:09:36.514
e369d0ed-9e40-4812-a1b5-d77ce4bf5ff9	5b81892b-c4de-471f-8a80-cf5352973fb7	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 07:33:35.195	2026-11-13 07:33:35.196
b032901b-993d-4ff2-ad38-393a10bf50cc	d3e28286-97d9-42d3-b01b-7f50eb40b9bb	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 07:55:07.189	2026-11-13 07:55:07.19
c47207bb-bf3b-46eb-be40-f0a2700d5ed3	a9b022a8-c4de-4a12-9139-7221ac58ee02	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 09:26:41.32	2026-11-13 09:26:41.321
23b08edc-08c0-4846-9ee9-92f8334f1b0c	aad86bf5-6a4f-4743-bcdd-ef11ad0e8f57	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 09:35:05.379	2026-11-13 09:35:05.38
47763ad3-7139-425e-8e20-2b002b823b2f	a5144ced-dc03-4b01-8211-7b114ca31e87	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 10:08:10.664	2026-11-13 10:08:10.665
39a0429a-19e3-4a44-83fe-25f8140e8993	a683c05e-0a91-48f5-9f60-96668a375750	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 10:19:00.514	2026-11-13 10:19:00.515
925b9edc-20de-4c2b-929c-9e519f516311	277f8704-cebd-4271-b838-9dec562a2342	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 11:17:45.179	2026-11-13 11:17:45.181
d196a2a6-323d-44a2-b1a9-93d1516bb066	acee0459-4277-4e99-861d-8c49bbbcb591	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 12:05:45.019	2026-11-13 12:05:45.02
58ca2383-7396-4f95-8026-0e818df58ded	94a5dce2-7225-4247-a5e2-63431f8a48f9	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 12:57:01.918	2026-11-13 12:57:01.92
8a3b6025-f51e-4d26-8b2c-d29df8df8fde	b3a21968-10dc-4dd1-966e-e0791d287350	\N	\N	APPROVED	APPROVED	Approved for immediate publication.	1	2026-11-13 13:39:11.597	2026-11-13 13:39:11.598
9a809a06-b2fa-4206-be48-ef3ae446e784	910890cf-3b8a-451b-b387-03638279b24b	\N	\N	PENDING	\N	\N	1	\N	2026-11-13 12:11:46.745
58df7afb-d2f9-4d95-b289-6e1cda8ea5be	dd87eee2-c653-4d6c-b012-6dd1ebbfa53c	\N	\N	PENDING	\N	\N	1	\N	2026-11-13 12:58:34.603
a9b8b6d2-f779-4d64-9fc2-30ef0c472f05	cf64bf05-1a52-48eb-b62b-24cefa01bd4b	\N	\N	PENDING	\N	\N	1	\N	2026-11-13 13:38:25.213
67195d74-829d-479c-b5a5-51846311164f	39a75d48-f31e-4675-afc7-6fe57acb2354	\N	\N	APPROVED	APPROVED	Approved and queued for scheduled publishing.	2	2026-11-13 05:46:35.507	2026-11-13 05:46:35.427
6781d819-2ff7-4111-b3ec-1d10bc659f01	677de2dd-1a35-4634-8c2a-f91761d9c92a	\N	\N	APPROVED	APPROVED	Approved and queued for scheduled publishing.	2	2026-11-13 05:47:05.466	2026-11-13 05:47:05.436
5c49186e-6a6a-4c5e-93cf-c3ab2a09843a	8a40d939-6b19-4f0f-b3c6-d863d3f69098	\N	\N	APPROVED	APPROVED	Approved and queued for scheduled publishing.	2	2026-11-13 05:47:59.25	2026-11-13 05:47:59.083
ce855e07-44e7-4a36-860c-4633ed5fa191	92252fa3-51d3-4e98-97f1-a3189d3221d6	\N	\N	APPROVED	APPROVED	Approved and queued for scheduled publishing.	2	2026-11-13 05:51:38.019	2026-11-13 05:51:37.903
d33b1958-d8cd-44dc-b311-273efa327b8f	87103be8-6b87-43f9-be97-189eeaf24a21	\N	\N	APPROVED	APPROVED	Approved and queued for scheduled publishing.	2	2026-11-13 06:14:31.242	2026-11-13 06:14:31.187
50e4cd7f-69e6-4329-95f0-60965344d058	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	\N	\N	APPROVED	APPROVED	Approved and queued for scheduled publishing.	2	2026-11-13 06:24:23.924	2026-11-13 06:24:23.889
94bd47bb-e218-42ec-9486-293f03084b6e	8266172b-b30a-464b-bfaf-5f1053babb1c	\N	\N	APPROVED	APPROVED	Approved and queued for scheduled publishing.	2	2026-11-13 11:17:50.676	2026-11-13 11:17:50.64
38537298-1862-42b9-ac1a-4b5390d81199	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	\N	\N	APPROVED	APPROVED	Approved and queued for scheduled publishing.	2	2026-11-13 12:55:28.368	2026-11-13 12:55:28.297
99516990-6a83-4036-af04-4ad957dc1f6f	924e7225-f507-4fa6-ac20-321e5d0fd429	\N	\N	APPROVED	APPROVED	Approved and queued for scheduled publishing.	2	2026-11-13 13:09:54.272	2026-11-13 13:09:54.224
2e77a070-39c2-4da4-a48b-b38aca1ba9a9	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	\N	\N	APPROVED	APPROVED	Approved and queued for scheduled publishing.	2	2026-11-13 13:39:37.671	2026-11-13 13:39:37.6
afeb54e9-935b-4e88-bcb3-9d877f48a57a	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-12 13:17:13.283	2026-11-12 13:17:13.269
e1ac7136-9c7e-473c-8eff-c59f2557997a	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-12 13:17:13.304	2026-11-12 13:17:13.294
cdfa4100-c4f9-4e82-8f06-d61998221999	c0addf8f-ce0a-453e-86e3-a0aae293d920	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-12 13:17:59.182	2026-11-12 13:17:59.167
a2d22072-30c7-457e-94f5-ebe65fec6f7b	c0addf8f-ce0a-453e-86e3-a0aae293d920	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-12 13:17:59.207	2026-11-12 13:17:59.195
630e3991-75f9-479e-89fa-9ee865d444ec	3f108b77-821e-4893-9e8c-44b9eb47bf0d	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-12 13:21:19.162	2026-11-12 13:21:19.147
ac819ae6-c3b3-408c-b1b2-3505aefc4ee8	3f108b77-821e-4893-9e8c-44b9eb47bf0d	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-12 13:21:19.186	2026-11-12 13:21:19.173
14fb5670-ea4f-4a54-abd5-05098fd0864e	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-12 13:21:48.577	2026-11-12 13:21:48.563
1ccd9196-6660-4f0c-bd66-637c9182e2d3	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-12 13:21:48.598	2026-11-12 13:21:48.588
e0e05329-b21b-4bcb-9a30-701534fc0608	c26f1ca7-e8eb-465e-becb-813d46709601	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-12 14:00:02.546	2026-11-12 14:00:02.511
1c55ead6-7081-4a93-8fff-d648c30a0a59	c26f1ca7-e8eb-465e-becb-813d46709601	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-12 14:00:02.576	2026-11-12 14:00:02.561
04f8e50f-a87e-4b58-b520-e300b0726212	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 05:58:20.461	2026-11-13 05:58:20.447
4297bfa1-fff0-4c3d-8075-f94c687e9478	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 05:58:20.484	2026-11-13 05:58:20.473
db78f8f8-4ebf-40cc-a0a1-a53a46292194	b263235f-f423-48f5-8795-2972c012a38a	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 06:11:49.268	2026-11-13 06:11:49.252
5ae2f078-ae90-4afd-a521-075048631e77	b263235f-f423-48f5-8795-2972c012a38a	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 06:11:49.291	2026-11-13 06:11:49.28
d3c3a80c-6313-4f57-aade-28daf6a60819	211dc085-7c11-4835-979d-7684c5a1a9c4	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 06:14:23.742	2026-11-13 06:14:23.727
aedc5c72-1a8d-4fef-8fd4-82d5c7252ef1	211dc085-7c11-4835-979d-7684c5a1a9c4	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 06:14:23.763	2026-11-13 06:14:23.752
7cc8eeea-85c0-4bee-a0ed-53ef9936cdaa	556a5e3f-698d-41b2-8343-7751d70e696b	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 06:24:18.563	2026-11-13 06:24:18.545
b40b47ba-5511-4787-879d-825b68e43ce4	556a5e3f-698d-41b2-8343-7751d70e696b	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 06:24:18.588	2026-11-13 06:24:18.574
4526a23e-c564-4064-b72c-a39b139a5181	400a5d90-6f37-489a-9a44-4373c92822ef	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 07:09:36.474	2026-11-13 07:09:36.455
a779bdf0-e62c-49ed-a588-d0c20cdaebe6	400a5d90-6f37-489a-9a44-4373c92822ef	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 07:09:36.499	2026-11-13 07:09:36.484
4b87507d-b1e4-4a19-a4a4-6b3e74a8b3b1	caaeec7d-40f3-4a0f-9b19-ca5980f91982	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 07:27:54.828	2026-11-13 07:27:54.81
9cf73981-c25b-441b-9065-90f0f20035ef	caaeec7d-40f3-4a0f-9b19-ca5980f91982	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 07:27:54.852	2026-11-13 07:27:54.838
e95b8a69-ac98-4936-b682-fc390caaf6e1	badb79fd-fe30-4149-af54-c44d974d6bae	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 07:33:35.159	2026-11-13 07:33:35.142
b7e4085b-2884-4083-a68a-2475c4f9ae7d	badb79fd-fe30-4149-af54-c44d974d6bae	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 07:33:35.183	2026-11-13 07:33:35.169
019c78a7-c6f8-42c5-9680-ebe80159d099	a769a4f5-6df5-4424-91a1-286b66ada36a	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 13:39:11.583	2026-11-13 13:39:11.569
49236da0-f9a3-4976-9461-04c394268950	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 07:55:07.158	2026-11-13 07:55:07.143
3dfe9f0f-4776-4b2c-8fcf-eb0bdf1aa48b	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 07:55:07.177	2026-11-13 07:55:07.167
895d2572-8d89-4fbd-b410-eda88adda113	3dd1a52d-4666-41dd-971a-936b0ca63287	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 09:26:41.284	2026-11-13 09:26:41.268
4d2dee30-ffc6-42f4-8925-2f6721a627c1	3dd1a52d-4666-41dd-971a-936b0ca63287	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 09:26:41.306	2026-11-13 09:26:41.294
d59825c1-c941-432c-a86c-9fa93d553143	6dd256c6-6aa2-47d4-9362-1e0302902435	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 09:35:05.342	2026-11-13 09:35:05.321
68db31c4-2971-4fa2-86c0-7e5b6592e4e5	6dd256c6-6aa2-47d4-9362-1e0302902435	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 09:35:05.365	2026-11-13 09:35:05.353
4d0a66e9-7dbb-49e4-8a51-8b3c700a1c03	93d735c5-276b-4ac3-ba5c-0f8bca209672	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 10:08:10.626	2026-11-13 10:08:10.61
17492d5c-7ffa-4a38-aa21-839e5f75a51b	93d735c5-276b-4ac3-ba5c-0f8bca209672	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 10:08:10.649	2026-11-13 10:08:10.637
55f67fb9-d1bd-4899-8536-60a91cb9afc7	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 10:19:00.475	2026-11-13 10:19:00.457
0dacf2e2-80ce-47b1-bfa3-90e824848d3c	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 10:19:00.499	2026-11-13 10:19:00.486
3eadc2d2-4719-456c-929f-270a9ae2c1bb	508b78a7-9ed5-4d5b-9289-ec19f500478b	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 11:17:45.145	2026-11-13 11:17:45.129
dea1ebd1-51ad-409f-b193-d666fb169093	508b78a7-9ed5-4d5b-9289-ec19f500478b	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 11:17:45.168	2026-11-13 11:17:45.156
96da074c-8237-411a-94ef-51117454948d	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 12:05:44.971	2026-11-13 12:05:44.95
59866fe1-e40f-47d3-b002-f3a7f842ebf8	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 12:05:45	2026-11-13 12:05:44.983
b6250300-dc3a-4220-b3c4-d52f22e46e48	33d51453-1725-43db-8628-dc0741dfcff3	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 12:57:01.877	2026-11-13 12:57:01.857
6091e4d6-2c2a-4dca-b78c-0279943c4a07	33d51453-1725-43db-8628-dc0741dfcff3	\N	\N	APPROVED	APPROVED	High-quality editorial structure. Approved for publication.	2	2026-11-13 12:57:01.901	2026-11-13 12:57:01.888
69d67d2e-c735-47b7-b74a-81264ed92f6e	a769a4f5-6df5-4424-91a1-286b66ada36a	\N	\N	CHANGES_REQUESTED	CHANGES_REQUESTED	Please refine the introduction and clarify H2 hierarchy.	2	2026-11-13 13:39:11.558	2026-11-13 13:39:11.537
\.


--
-- Data for Name: content_assignments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.content_assignments (id, content_item_id, user_id, assigned_by_id, role, due_date, status, created_at) FROM stdin;
\.


--
-- Data for Name: content_comments; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.content_comments (id, content_item_id, author_id, parent_id, content, revision_number, is_resolved, resolved_by_id, resolved_at, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: content_items; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.content_items (id, organization_id, website_id, campaign_id, type, title, brief, body_markdown, status, owner_id, version, scheduled_for, published_at, published_url, created_at, updated_at, brand_id, featured_image_url, meta_description, read_time_minutes, secondary_keywords, seo_title, slug, target_keyword, word_count) FROM stdin;
30ce1206-0895-48c7-b8c8-f7f959b9ee82	org-growthpilot-demo-01	\N	\N	BLOG_POST	Automated System Worker Execution Item	{}	Published by system worker daemon.	PUBLISHED	\N	1	2026-11-13 06:13:50.669	2026-11-13 06:13:50.677	https://example.com/blog/system-worker-1794550430669	2026-11-13 06:13:50.671	2026-11-13 06:13:50.677	\N	\N	\N	0	{}	\N	system-worker-1794550430669	\N	0
e2b39cbd-8f4a-42f0-a7d1-cf8465a9b20d	org-growthpilot-demo-01	\N	\N	BLOG_POST	BullMQ Scheduled Publishing Live Target	{}	Content scheduled for automated worker publication.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	https://example.com/blog/bullmq-target	2026-11-13 06:13:50.116	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	scheduled-live-1794550430113	\N	0
7cec6fd8-0278-4a27-aa54-a4b5becc429f	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 11:17:15.663	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
6be2963a-520f-43da-90b2-dcb863cc82ee	org-growthpilot-demo-01	\N	\N	BLOG_POST	Immediate Worker Execution Item	{}	Ready to be picked up by BullMQ worker immediately.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	2026-11-13 06:13:49.153	2026-11-13 06:13:50.166	https://example.com/blog/immediate-worker	2026-11-13 06:13:50.155	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	immediate-worker-1794550430153	\N	0
6e4776fb-22ab-4661-8442-829e4571e497	org-growthpilot-demo-01	\N	\N	BLOG_POST	Automated System Worker Execution Item	{}	Published by system worker daemon.	PUBLISHED	\N	1	2026-11-13 06:14:39.485	2026-11-13 06:14:39.501	https://example.com/blog/system-worker-1794550479485	2026-11-13 06:14:39.486	2026-11-13 06:14:39.502	\N	\N	\N	0	{}	\N	system-worker-1794550479485	\N	0
6e4d1009-0ba6-425d-a8ad-2511df869991	org-growthpilot-demo-01	\N	\N	BLOG_POST	BullMQ Scheduled Publishing Live Target	{}	Content scheduled for automated worker publication.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	https://example.com/blog/bullmq-target	2026-11-13 06:14:38.915	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	scheduled-live-1794550478913	\N	0
477d9fc0-6ac2-40a8-af2b-d60866890648	org-growthpilot-demo-01	\N	\N	BLOG_POST	Automated System Worker Execution Item	{}	Published by system worker daemon.	PUBLISHED	\N	1	2026-11-13 06:24:30.562	2026-11-13 06:24:30.573	https://example.com/blog/system-worker-1794551070562	2026-11-13 06:24:30.563	2026-11-13 06:24:30.574	\N	\N	\N	0	{}	\N	system-worker-1794551070562	\N	0
c8ebceb2-16cd-4ba0-968a-ca3aba9e880a	org-growthpilot-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	\N	SOCIAL_SNIPPET	About the mywplan	{}	# About the mywplan\n\nEnter article content here...	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	2026-11-13 00:54:00	\N	\N	2026-11-13 06:34:14.025	2026-11-13 06:34:44.465	\N	\N	\N	1	{}	About the mywplan	about-the-mywplan	Manage your savings income expense and make your goal achive	8
2628e628-f1cc-4bda-afc9-361ba19a60b9	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 09:54:09.735	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	\N	\N	0
6a582607-2eb7-4ae7-8914-703c8842f5af	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 10:16:51.896	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	\N	\N	0
e75a5441-d64d-407b-80a5-46f968cb1c67	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 10:31:29.044	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	\N	\N	0
277f8704-cebd-4271-b838-9dec562a2342	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 11:17:45.176	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794568665174	\N	0
acee0459-4277-4e99-861d-8c49bbbcb591	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 12:05:45.014	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794571545014	\N	0
8266172b-b30a-464b-bfaf-5f1053babb1c	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test Content Article 1794568670567 - Version 2	{}	# Enterprise SEO\n\nScale your content pipeline securely.	SCHEDULED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	\N	\N	\N	2026-11-13 11:17:50.572	2026-11-18 09:07:33.087	\N	\N	A complete guide to scaling enterprise SEO with automated pipelines.	1	{b2b,"growth marketing"}	Enterprise SEO SaaS Masterclass	e2e-test-content-1794568670567	enterprise seo saas	8
41584960-6825-4486-8ac9-5c183a29cb93	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 11:31:16.748	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
174b4960-5cba-4f9a-abad-7cd1afa69471	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 10:32:10.141	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	\N	\N	0
00809460-8c8a-4bf1-b3c8-679303c1ed1b	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 10:32:48.915	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	\N	\N	0
b8b8b085-8fdf-4f78-92fa-c9cb22a2b0d4	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 11:09:53.108	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	\N	\N	0
4aed46de-09b5-49d7-81e1-0ca542865f2f	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 12:04:43.849	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
a683c05e-0a91-48f5-9f60-96668a375750	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 10:19:00.507	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794565140506	\N	0
6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 10:19:00.406	2026-11-13 10:19:00.524	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 10:19:00.182	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
910890cf-3b8a-451b-b387-03638279b24b	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test FinOps Guide	{"topic": "Testing Ingress"}		IN_REVIEW	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 12:11:46.73	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	E2E Test FinOps Guide	e2e-test-finops-guide	\N	0
2d0d1a8a-9098-4a45-b576-5e961427bccc	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 12:56:09.196	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
043ff8a1-3c29-4609-b33c-a89b15dab036	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 11:34:38.665	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	\N	\N	0
90ae26b1-9f20-4197-9185-9cff0ce81311	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 12:51:58.5	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	\N	\N	0
23cbde66-efa0-4727-b787-3cd346149a59	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 12:52:47.08	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	\N	\N	0
59291dcf-103d-4570-85f6-0f6bdbfb7bf3	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 12:53:23.827	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	\N	\N	0
5ad122fe-50c7-4d37-b32c-cd54c4c004f2	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 13:14:59.37	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
67f7fabc-c076-499a-8d7a-6c5279116e39	org-growthpilot-demo-01	\N	\N	BLOG_POST	Hacked Title	{}	Body edit 1	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	4	\N	\N	\N	2026-11-13 06:13:24.011	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	OCC Concurrency Target Article	occ-target-1794550404004	\N	3
7a59e924-e455-4baf-8165-5ad0797b97b6	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 06:14:01.498	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-26 13:17:13.222	2026-11-12 13:17:13.31	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-12 13:17:13.118	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
d8640bf5-71dd-4641-81b2-0aa8853eafff	org-growthpilot-demo-01	\N	\N	BLOG_POST	Title updated by Client A	{}	Body edit 1	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	3	\N	\N	\N	2026-11-13 06:13:49.5	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	OCC Concurrency Target Article	occ-target-1794550429496	\N	3
6c64361c-9b01-4da3-a68c-5611424f83da	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 07:33:20.966	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
c0addf8f-ce0a-453e-86e3-a0aae293d920	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-26 13:17:59.121	2026-11-12 13:17:59.215	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-12 13:17:59.021	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
0813fdce-de85-4405-9756-2af8c3346012	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 13:21:19.054	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
3f108b77-821e-4893-9e8c-44b9eb47bf0d	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-26 13:21:19.099	2026-11-12 13:21:19.198	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-12 13:21:18.975	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
c7a058f9-63dd-4882-b5df-4d8cbd03dee2	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-26 13:21:48.519	2026-11-12 13:21:48.607	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-12 13:21:48.413	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
9f6318f7-9e0e-4b93-b12d-5401359f8749	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-12 13:58:37.114	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
c26f1ca7-e8eb-465e-becb-813d46709601	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-26 14:00:02.382	2026-11-12 14:00:02.59	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-12 14:00:02.175	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
9a8ded6f-7019-40c3-a769-d21997f8582b	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 05:10:07.571	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
39a75d48-f31e-4675-afc7-6fe57acb2354	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test Content Article 1794548795340 - Version 2	{}	# Enterprise SEO\n\nScale your content pipeline securely.	SCHEDULED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-13 05:46:45.49	\N	\N	2026-11-13 05:46:35.345	2026-11-18 09:07:33.087	\N	\N	A complete guide to scaling enterprise SEO with automated pipelines.	1	{b2b,"growth marketing"}	Enterprise SEO SaaS Masterclass	e2e-test-content-1794548795340	enterprise seo saas	8
8a40d939-6b19-4f0f-b3c6-d863d3f69098	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test Content Article 1794548879013 - Version 2	{}	# Enterprise SEO\n\nScale your content pipeline securely.	SCHEDULED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	\N	\N	\N	2026-11-13 05:47:59.018	2026-11-18 09:07:33.087	\N	\N	A complete guide to scaling enterprise SEO with automated pipelines.	1	{b2b,"growth marketing"}	Enterprise SEO SaaS Masterclass	e2e-test-content-1794548879013	enterprise seo saas	8
677de2dd-1a35-4634-8c2a-f91761d9c92a	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test Content Article 1794548825375 - Version 2	{}	# Enterprise SEO\n\nScale your content pipeline securely.	SCHEDULED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-13 05:47:15.455	\N	\N	2026-11-13 05:47:05.379	2026-11-18 09:07:33.087	\N	\N	A complete guide to scaling enterprise SEO with automated pipelines.	1	{b2b,"growth marketing"}	Enterprise SEO SaaS Masterclass	e2e-test-content-1794548825375	enterprise seo saas	8
92252fa3-51d3-4e98-97f1-a3189d3221d6	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test Content Article 1794549097747 - Version 2	{}	# Enterprise SEO\n\nScale your content pipeline securely.	SCHEDULED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	\N	\N	\N	2026-11-13 05:51:37.759	2026-11-18 09:07:33.087	\N	\N	A complete guide to scaling enterprise SEO with automated pipelines.	1	{b2b,"growth marketing"}	Enterprise SEO SaaS Masterclass	e2e-test-content-1794549097747	enterprise seo saas	8
ae85b05a-473a-4dfb-b89b-d34796e01c86	org-growthpilot-demo-01	\N	\N	BLOG_POST	Test Item From CLI 1794549382029	{}		DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 05:56:22.034	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	Test Item From CLI 1794549382029	test-item-from-cli-1794549382029	\N	0
fc1aedee-babb-4669-bdc8-2124e998f72f	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 05:57:31.118	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
29b66dbf-bec4-4717-b11f-abcdbd0e76a5	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 05:58:20.399	2026-11-13 05:58:20.493	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 05:58:20.295	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
9f5ebb21-aec9-4f5a-b778-73bc20ec4cb1	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 06:11:49.3	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794550309298	\N	0
b263235f-f423-48f5-8795-2972c012a38a	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 06:11:49.205	2026-11-13 06:11:49.314	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 06:11:49.09	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
87103be8-6b87-43f9-be97-189eeaf24a21	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test Content Article 1794550471064 - Version 2	{}	# Enterprise SEO\n\nScale your content pipeline securely.	SCHEDULED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	\N	\N	\N	2026-11-13 06:14:31.07	2026-11-18 09:07:33.087	\N	\N	A complete guide to scaling enterprise SEO with automated pipelines.	1	{b2b,"growth marketing"}	Enterprise SEO SaaS Masterclass	e2e-test-content-1794550471064	enterprise seo saas	8
ed0183f5-22e6-4df3-911f-eb306908d8d3	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 11:38:31.714	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
e264bc1e-d542-438d-bd23-6e3355e546d1	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 06:14:23.772	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794550463771	\N	0
211dc085-7c11-4835-979d-7684c5a1a9c4	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 06:14:23.682	2026-11-13 06:14:23.784	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 06:14:23.571	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
5b81892b-c4de-471f-8a80-cf5352973fb7	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 07:33:35.19	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794555215189	\N	0
badb79fd-fe30-4149-af54-c44d974d6bae	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 07:33:35.097	2026-11-13 07:33:35.204	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 07:33:34.975	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
b01f0059-0496-49e3-ae66-d0c3ed69069d	org-growthpilot-demo-01	\N	\N	BLOG_POST	Title updated by Client A	{}	Body edit 2	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	3	\N	\N	\N	2026-11-13 06:14:37.668	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	OCC Concurrency Target Article	occ-target-1794550477662	\N	3
d3e28286-97d9-42d3-b01b-7f50eb40b9bb	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 07:55:07.185	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794556507184	\N	0
f58413c4-0b7c-40e9-9f00-0a1ad9832dba	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 07:55:07.101	2026-11-13 07:55:07.197	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 07:55:06.884	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
23880121-cf79-4a3b-80ce-79b5ada8c541	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 09:23:22.023	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
a9b022a8-c4de-4a12-9139-7221ac58ee02	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 09:26:41.315	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794562001314	\N	0
3dd1a52d-4666-41dd-971a-936b0ca63287	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 09:26:41.221	2026-11-13 09:26:41.33	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 09:26:41.135	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
dbe6553f-1974-48da-8d5e-246cd0f533c2	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 09:34:46.089	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
aad86bf5-6a4f-4743-bcdd-ef11ad0e8f57	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 09:35:05.374	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794562505373	\N	0
6dd256c6-6aa2-47d4-9362-1e0302902435	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 09:35:05.266	2026-11-13 09:35:05.389	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 09:35:05.145	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
a5144ced-dc03-4b01-8211-7b114ca31e87	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 10:08:10.658	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794564490657	\N	0
e34ff6aa-9502-487c-b9ea-a72acd3247c0	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 10:08:32.363	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
4322c781-3d55-4c33-ba87-f896f7989bc2	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 10:18:39.968	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
556a5e3f-698d-41b2-8343-7751d70e696b	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 06:24:18.497	2026-11-13 06:24:18.617	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 06:24:18.388	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
93895812-ec8d-4d3e-9972-7c3b27276e1c	org-growthpilot-demo-01	\N	\N	BLOG_POST	Immediate Worker Execution Item	{}	Ready to be picked up by BullMQ worker immediately.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	2026-11-13 06:14:37.974	2026-11-13 06:14:38.991	https://example.com/blog/immediate-worker	2026-11-13 06:14:38.975	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	immediate-worker-1794550478974	\N	0
15ea476a-aa51-4e90-8d31-9f6aa2a6856a	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 06:23:54.581	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
e74aeda1-0d5d-422c-95d0-dcb36624ebba	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 06:24:18.6	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794551058599	\N	0
26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test Content Article 1794551063820 - Version 2	{}	# Enterprise SEO\n\nScale your content pipeline securely.	SCHEDULED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	\N	\N	\N	2026-11-13 06:24:23.824	2026-11-18 09:07:33.087	\N	\N	A complete guide to scaling enterprise SEO with automated pipelines.	1	{b2b,"growth marketing"}	Enterprise SEO SaaS Masterclass	e2e-test-content-1794551063820	enterprise seo saas	8
14043377-ddbf-48bf-8d4f-bfefae477d02	org-growthpilot-demo-01	\N	\N	BLOG_POST	Title updated by Client A	{}	Body edit 1	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	3	\N	\N	\N	2026-11-13 06:24:29.387	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	OCC Concurrency Target Article	occ-target-1794551069383	\N	3
0ac42cbd-140b-4666-87ed-425372d5a62d	org-growthpilot-demo-01	\N	\N	BLOG_POST	BullMQ Scheduled Publishing Live Target	{}	Content scheduled for automated worker publication.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	https://example.com/blog/bullmq-target	2026-11-13 06:24:30.016	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	scheduled-live-1794551070013	\N	0
9144b562-ad99-486e-8047-821f3ba15e33	org-growthpilot-demo-01	\N	\N	BLOG_POST	Immediate Worker Execution Item	{}	Ready to be picked up by BullMQ worker immediately.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	2026-11-13 06:24:29.048	2026-11-13 06:24:30.059	https://example.com/blog/immediate-worker	2026-11-13 06:24:30.05	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	immediate-worker-1794551070048	\N	0
17ef62b1-06b2-4d42-8813-2294d40dd3f2	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 07:09:36.508	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794553776507	\N	0
400a5d90-6f37-489a-9a44-4373c92822ef	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 07:09:36.399	2026-11-13 07:09:36.524	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 07:09:36.164	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
8adcab90-96d8-4e31-a2cf-580f8cb28266	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	IN_REVIEW	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 07:09:44.344	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
5f291774-b5ae-4104-9af8-9d4b0849a3a4	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 07:27:39.772	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
b990fcaf-d42c-4b23-bd5a-06ed880ead0e	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 07:27:54.861	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794554874860	\N	0
caaeec7d-40f3-4a0f-9b19-ca5980f91982	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 07:27:54.765	2026-11-13 07:27:54.875	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 07:27:54.647	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
93d735c5-276b-4ac3-ba5c-0f8bca209672	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 10:08:10.558	2026-11-13 10:08:10.673	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 10:08:10.473	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
508b78a7-9ed5-4d5b-9289-ec19f500478b	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 11:17:45.082	2026-11-13 11:17:45.188	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 11:17:44.971	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
1e746457-4e12-458a-aee7-67a67284b2ef	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 11:41:05.582	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 12:05:44.889	2026-11-13 12:05:45.031	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 12:05:44.65	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
f9a7832a-ba45-4af9-9544-20a1ba65c0d8	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test Content Article 1794574528216 - Version 2	{}	# Enterprise SEO\n\nScale your content pipeline securely.	SCHEDULED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	\N	\N	\N	2026-11-13 12:55:28.221	2026-11-18 09:07:33.087	\N	\N	A complete guide to scaling enterprise SEO with automated pipelines.	1	{b2b,"growth marketing"}	Enterprise SEO SaaS Masterclass	e2e-test-content-1794574528216	enterprise seo saas	8
94a5dce2-7225-4247-a5e2-63431f8a48f9	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 12:57:01.912	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794574621911	\N	0
33d51453-1725-43db-8628-dc0741dfcff3	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 12:57:01.81	2026-11-13 12:57:01.932	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 12:57:01.695	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
924e7225-f507-4fa6-ac20-321e5d0fd429	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test Content Article 1794575394146 - Version 2	{}	# Enterprise SEO\n\nScale your content pipeline securely.	SCHEDULED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	\N	\N	\N	2026-11-13 13:09:54.15	2026-11-18 09:07:33.087	\N	\N	A complete guide to scaling enterprise SEO with automated pipelines.	1	{b2b,"growth marketing"}	Enterprise SEO SaaS Masterclass	e2e-test-content-1794575394146	enterprise seo saas	8
b3a21968-10dc-4dd1-966e-e0791d287350	org-growthpilot-demo-01	\N	\N	BLOG_POST	Unscheduled Content Approval Test	{}	Content without scheduling.	APPROVED	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 13:39:11.591	2026-11-18 09:07:33.087	\N	\N	\N	0	{}	\N	unscheduled-1794577151590	\N	0
a769a4f5-6df5-4424-91a1-286b66ada36a	org-growthpilot-demo-01	\N	\N	BLOG_POST	Complete Guide to B2B SaaS Growth Marketing 2026	{}	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	PUBLISHED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	2026-11-27 13:39:11.482	2026-11-13 13:39:11.607	https://acmecloud.io/blog/b2b-saas-growth-marketing-2026	2026-11-13 13:39:11.351	2026-11-18 09:07:33.087	\N	\N	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	1	{"demand gen","inbound marketing","funnel optimization"}	B2B SaaS Growth Marketing in 2026: The Definitive Guide	guide-b2b-saas-growth-marketing-2026	b2b saas growth marketing	16
2f4c3eb4-f9cd-4766-98df-1e577807c6b5	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test Content Article 1794577177449 - Version 2	{}	# Enterprise SEO\n\nScale your content pipeline securely.	SCHEDULED	61598273-2178-4b24-91e8-6a38f0da5a0a	2	\N	\N	\N	2026-11-13 13:39:37.455	2026-11-18 09:07:33.087	\N	\N	A complete guide to scaling enterprise SEO with automated pipelines.	1	{b2b,"growth marketing"}	Enterprise SEO SaaS Masterclass	e2e-test-content-1794577177449	enterprise seo saas	8
dd87eee2-c653-4d6c-b012-6dd1ebbfa53c	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test FinOps Guide	{"topic": "Testing Ingress"}		IN_REVIEW	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 12:58:34.588	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	E2E Test FinOps Guide	e2e-test-finops-guide	\N	0
cf64bf05-1a52-48eb-b62b-24cefa01bd4b	org-growthpilot-demo-01	\N	\N	BLOG_POST	E2E Test FinOps Guide	{"topic": "Testing Ingress"}		IN_REVIEW	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 13:38:25.165	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	E2E Test FinOps Guide	e2e-test-finops-guide	\N	0
73c1fcdc-eeaa-426a-8ea4-91e3f0993dea	org-growthpilot-demo-01	\N	\N	BLOG_POST	PostgreSQL Architecture Deep Dive 2026	{}	Exploring relational integrity and indexing in high-scale marketing platforms.	DRAFT	61598273-2178-4b24-91e8-6a38f0da5a0a	1	\N	\N	\N	2026-11-13 13:39:27.146	2026-11-18 09:07:33.087	\N	\N	\N	1	{}	PostgreSQL Architecture Deep Dive 2026	postgresql-architecture-deep-dive-2026	\N	9
\.


--
-- Data for Name: content_revisions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.content_revisions (id, content_item_id, version, title_snapshot, body_snapshot, seo_title_snapshot, meta_desc_snapshot, target_keyword_snapshot, change_summary, word_count, editor_id, created_at, secondary_keywords_snapshot, slug_snapshot, featured_image_snapshot, website_id_snapshot, brand_id_snapshot, scheduled_for_snapshot) FROM stdin;
22579b1c-2729-4956-8fe7-857400faf493	67f7fabc-c076-499a-8d7a-6c5279116e39	1	OCC Concurrency Target Article	Initial content for OCC test.	OCC Concurrency Target Article	\N	\N	Initial draft created	5	\N	2026-11-13 06:13:24.013	{}	occ-target-1794550404004	\N	\N	\N	\N
d9f15004-1e46-4011-b865-3aa8e3bdab18	67f7fabc-c076-499a-8d7a-6c5279116e39	2	Title updated by Client A	Initial content for OCC test.	OCC Concurrency Target Article	\N	\N	Content updated	5	\N	2026-11-13 06:13:24.048	{}	occ-target-1794550404004	\N	\N	\N	\N
9eea0f04-7c8c-4c51-9fce-0e24d388e6b1	67f7fabc-c076-499a-8d7a-6c5279116e39	3	Title updated by Client A	Body edit 1	OCC Concurrency Target Article	\N	\N	Content updated	3	\N	2026-11-13 06:13:24.101	{}	occ-target-1794550404004	\N	\N	\N	\N
4bef5248-9854-453b-aa61-c23e05fc272e	67f7fabc-c076-499a-8d7a-6c5279116e39	4	Hacked Title	Body edit 1	OCC Concurrency Target Article	\N	\N	Content updated	3	\N	2026-11-13 06:13:24.119	{}	occ-target-1794550404004	\N	\N	\N	\N
81d13639-b083-4f8b-95ab-8bb6e8102659	d8640bf5-71dd-4641-81b2-0aa8853eafff	1	OCC Concurrency Target Article	Initial content for OCC test.	OCC Concurrency Target Article	\N	\N	Initial draft created	5	\N	2026-11-13 06:13:49.501	{}	occ-target-1794550429496	\N	\N	\N	\N
305115bd-0d07-4e5f-9721-9806bd5aeced	d8640bf5-71dd-4641-81b2-0aa8853eafff	2	Title updated by Client A	Initial content for OCC test.	OCC Concurrency Target Article	\N	\N	Content updated	5	\N	2026-11-13 06:13:49.523	{}	occ-target-1794550429496	\N	\N	\N	\N
c95bbbd8-150b-4876-ad91-446963c36859	d8640bf5-71dd-4641-81b2-0aa8853eafff	3	Title updated by Client A	Body edit 1	OCC Concurrency Target Article	\N	\N	Content updated	3	\N	2026-11-13 06:13:49.541	{}	occ-target-1794550429496	\N	\N	\N	\N
88f18507-ad20-405e-81b1-880d9b73db91	14043377-ddbf-48bf-8d4f-bfefae477d02	1	OCC Concurrency Target Article	Initial content for OCC test.	OCC Concurrency Target Article	\N	\N	Initial draft created	5	\N	2026-11-13 06:24:29.388	{}	occ-target-1794551069383	\N	\N	\N	\N
8f501c7f-cb82-40b4-882b-63101677b7da	c8ebceb2-16cd-4ba0-968a-ca3aba9e880a	1	About the mywplan	# About the mywplan\n\nEnter article content here...	About the mywplan	\N	Manage your savings income expense and make your goal achive	Initial draft created	8	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-13 06:34:14.031	{}	about-the-mywplan	\N	0849b9db-d0a3-48c9-8ff2-f6c98523981e	\N	2026-11-13 00:54:00
b12ee46e-ccbf-4d2d-b1e1-0a594c226c60	7a59e924-e455-4baf-8165-5ad0797b97b6	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 06:14:01.5	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
0a764f88-072d-4b7e-a0c0-90130faadd49	ed0183f5-22e6-4df3-911f-eb306908d8d3	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 11:38:31.716	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
7ea35f36-af40-4926-a9bb-4aded023aeae	2d0d1a8a-9098-4a45-b576-5e961427bccc	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 12:56:09.199	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
dc273885-7515-41ba-b55e-fc8f0dd32fa2	87103be8-6b87-43f9-be97-189eeaf24a21	1	E2E Test Content Article 1794550471064	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Initial draft created	8	\N	2026-11-13 06:14:31.073	{b2b,"growth marketing"}	e2e-test-content-1794550471064	\N	\N	\N	\N
480f8a68-ef0c-4896-9d10-f8d447b54f78	87103be8-6b87-43f9-be97-189eeaf24a21	2	E2E Test Content Article 1794550471064 - Version 2	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Updated title to verify version bump and snapshot	8	\N	2026-11-13 06:14:31.162	{b2b,"growth marketing"}	e2e-test-content-1794550471064	\N	\N	\N	\N
c42ff522-0f6a-4e54-b38b-534141f6cde9	b01f0059-0496-49e3-ae66-d0c3ed69069d	1	OCC Concurrency Target Article	Initial content for OCC test.	OCC Concurrency Target Article	\N	\N	Initial draft created	5	\N	2026-11-13 06:14:37.672	{}	occ-target-1794550477662	\N	\N	\N	\N
a41576f7-d249-4210-844d-b2bff965f624	b01f0059-0496-49e3-ae66-d0c3ed69069d	2	Title updated by Client A	Initial content for OCC test.	OCC Concurrency Target Article	\N	\N	Content updated	5	\N	2026-11-13 06:14:37.726	{}	occ-target-1794550477662	\N	\N	\N	\N
9957e47d-3a38-4881-ae93-13c90fbe0523	b01f0059-0496-49e3-ae66-d0c3ed69069d	3	Title updated by Client A	Body edit 2	OCC Concurrency Target Article	\N	\N	Content updated	3	\N	2026-11-13 06:14:37.768	{}	occ-target-1794550477662	\N	\N	\N	\N
af4baed6-1bd4-478e-92aa-6ee7d4eb6907	15ea476a-aa51-4e90-8d31-9f6aa2a6856a	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 06:23:54.584	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
2a11591a-ea1b-45ee-aeae-ffb196c06cee	14043377-ddbf-48bf-8d4f-bfefae477d02	2	Title updated by Client A	Initial content for OCC test.	OCC Concurrency Target Article	\N	\N	Content updated	5	\N	2026-11-13 06:24:29.412	{}	occ-target-1794551069383	\N	\N	\N	\N
060c34f7-71f4-4d0b-a3ea-38e7672cafa9	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	1	E2E Test Content Article 1794551063820	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Initial draft created	8	\N	2026-11-13 06:24:23.827	{b2b,"growth marketing"}	e2e-test-content-1794551063820	\N	\N	\N	\N
e1b22b47-8b11-4ac1-b212-d03f6804830c	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	2	E2E Test Content Article 1794551063820 - Version 2	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Updated title to verify version bump and snapshot	8	\N	2026-11-13 06:24:23.878	{b2b,"growth marketing"}	e2e-test-content-1794551063820	\N	\N	\N	\N
051e0ad0-003a-4ddb-9717-af2213ed21df	5ad122fe-50c7-4d37-b32c-cd54c4c004f2	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	\N	\N	Initial draft created	9	\N	2026-11-12 13:14:59.372	{}	\N	\N	\N	\N	\N
1469748f-df21-4879-81c7-fc826c90d964	0813fdce-de85-4405-9756-2af8c3346012	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	\N	\N	Initial draft created	9	\N	2026-11-12 13:21:19.057	{}	\N	\N	\N	\N	\N
dbcbe188-a315-4521-b5dc-4f7ea5872962	9f6318f7-9e0e-4b93-b12d-5401359f8749	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	\N	\N	Initial draft created	9	\N	2026-11-12 13:58:37.119	{}	\N	\N	\N	\N	\N
d2a5b0ff-b717-4656-9a77-ac73a210e480	9a8ded6f-7019-40c3-a769-d21997f8582b	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	\N	\N	Initial draft created	9	\N	2026-11-13 05:10:07.574	{}	\N	\N	\N	\N	\N
915bfae6-f2b1-494f-bc2a-3297e8983d08	e34ff6aa-9502-487c-b9ea-a72acd3247c0	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 10:08:32.364	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
6995590a-d560-498e-8585-f65b43bbfbe5	6c64361c-9b01-4da3-a68c-5611424f83da	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 07:33:20.968	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
5ac1459a-9420-401c-b2ca-a478eb9237bf	910890cf-3b8a-451b-b387-03638279b24b	1	E2E Test FinOps Guide		E2E Test FinOps Guide	\N	\N	Initial draft created	0	\N	2026-11-13 12:11:46.733	{}	e2e-test-finops-guide	\N	\N	\N	\N
7646ee9e-e4d8-4aa6-9703-abfccfaa9892	924e7225-f507-4fa6-ac20-321e5d0fd429	1	E2E Test Content Article 1794575394146	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Initial draft created	8	\N	2026-11-13 13:09:54.151	{b2b,"growth marketing"}	e2e-test-content-1794575394146	\N	\N	\N	\N
98950a7a-e427-4225-83f7-6a7248006985	924e7225-f507-4fa6-ac20-321e5d0fd429	2	E2E Test Content Article 1794575394146 - Version 2	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Updated title to verify version bump and snapshot	8	\N	2026-11-13 13:09:54.211	{b2b,"growth marketing"}	e2e-test-content-1794575394146	\N	\N	\N	\N
bd17afc4-cd58-45fe-b63b-f3096de2e8b2	badb79fd-fe30-4149-af54-c44d974d6bae	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 07:33:34.979	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 07:33:34.969
2714e627-d443-4d5b-803b-1459308dfb8d	badb79fd-fe30-4149-af54-c44d974d6bae	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 07:33:35.019	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 07:33:34.969
83a5dafe-e178-4618-9185-5946d1d66ecf	39a75d48-f31e-4675-afc7-6fe57acb2354	1	E2E Test Content Article 1794548795340	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Initial draft created	8	\N	2026-11-13 05:46:35.348	{b2b,"growth marketing"}	e2e-test-content-1794548795340	\N	\N	\N	\N
c486e8c5-6ed8-48b0-b30e-c8197fbc43d4	39a75d48-f31e-4675-afc7-6fe57acb2354	2	E2E Test Content Article 1794548795340 - Version 2	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Updated title to verify version bump and snapshot	8	\N	2026-11-13 05:46:35.409	{b2b,"growth marketing"}	e2e-test-content-1794548795340	\N	\N	\N	\N
6dc45c8b-b6c8-47d0-823c-907a0cfc7313	677de2dd-1a35-4634-8c2a-f91761d9c92a	1	E2E Test Content Article 1794548825375	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Initial draft created	8	\N	2026-11-13 05:47:05.38	{b2b,"growth marketing"}	e2e-test-content-1794548825375	\N	\N	\N	\N
70c9e70a-5a0b-46ec-88e4-fde6b2a2a81b	23880121-cf79-4a3b-80ce-79b5ada8c541	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 09:23:22.026	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
a275bbe6-b1e0-4bca-a6af-1a875e3e6eff	677de2dd-1a35-4634-8c2a-f91761d9c92a	2	E2E Test Content Article 1794548825375 - Version 2	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Updated title to verify version bump and snapshot	8	\N	2026-11-13 05:47:05.423	{b2b,"growth marketing"}	e2e-test-content-1794548825375	\N	\N	\N	\N
ca38a272-48a7-4250-acab-9aafa18171cb	8a40d939-6b19-4f0f-b3c6-d863d3f69098	1	E2E Test Content Article 1794548879013	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Initial draft created	8	\N	2026-11-13 05:47:59.02	{b2b,"growth marketing"}	e2e-test-content-1794548879013	\N	\N	\N	\N
2f165534-ff0b-46ce-9a55-92629c4d2d85	8a40d939-6b19-4f0f-b3c6-d863d3f69098	2	E2E Test Content Article 1794548879013 - Version 2	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Updated title to verify version bump and snapshot	8	\N	2026-11-13 05:47:59.072	{b2b,"growth marketing"}	e2e-test-content-1794548879013	\N	\N	\N	\N
b7938f82-e477-4660-9c86-3979b61aa654	92252fa3-51d3-4e98-97f1-a3189d3221d6	1	E2E Test Content Article 1794549097747	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Initial draft created	8	\N	2026-11-13 05:51:37.764	{b2b,"growth marketing"}	e2e-test-content-1794549097747	\N	\N	\N	\N
cc4920b8-baec-4f8e-8ec5-75d1314a3c4e	92252fa3-51d3-4e98-97f1-a3189d3221d6	2	E2E Test Content Article 1794549097747 - Version 2	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Updated title to verify version bump and snapshot	8	\N	2026-11-13 05:51:37.876	{b2b,"growth marketing"}	e2e-test-content-1794549097747	\N	\N	\N	\N
98afa3fb-d882-4cf8-a473-bff4997152db	ae85b05a-473a-4dfb-b89b-d34796e01c86	1	Test Item From CLI 1794549382029		Test Item From CLI 1794549382029	\N	\N	Initial draft created	0	\N	2026-11-13 05:56:22.036	{}	test-item-from-cli-1794549382029	\N	\N	\N	\N
282f8526-8dfe-48b3-8db4-78d664dceca0	fc1aedee-babb-4669-bdc8-2124e998f72f	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 05:57:31.12	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
0165f7a1-9d38-472e-8409-c3a1fad24382	14043377-ddbf-48bf-8d4f-bfefae477d02	3	Title updated by Client A	Body edit 1	OCC Concurrency Target Article	\N	\N	Content updated	3	\N	2026-11-13 06:24:29.435	{}	occ-target-1794551069383	\N	\N	\N	\N
1ae6017d-7dbe-4895-964f-21ce8c791bf8	dbe6553f-1974-48da-8d5e-246cd0f533c2	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 09:34:46.091	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
89febcbd-6884-4818-8bd7-4379b59dd420	7cec6fd8-0278-4a27-aa54-a4b5becc429f	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 11:17:15.666	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
080c99b7-5e88-4647-a47e-34c1b54a1976	1e746457-4e12-458a-aee7-67a67284b2ef	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 11:41:05.584	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
5e11340e-deef-46da-94cd-ec2677774fd9	73c1fcdc-eeaa-426a-8ea4-91e3f0993dea	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 13:39:27.149	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
2ae2a5be-b44d-4100-8500-d6cb3283a5eb	4aed46de-09b5-49d7-81e1-0ca542865f2f	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 12:04:43.852	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
52a1ea8e-171a-4f74-a887-0d81c0dc3212	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	1	E2E Test Content Article 1794577177449	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Initial draft created	8	\N	2026-11-13 13:39:37.46	{b2b,"growth marketing"}	e2e-test-content-1794577177449	\N	\N	\N	\N
ee27c8b3-061c-4f11-99b4-f9d21b683b0b	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	2	E2E Test Content Article 1794577177449 - Version 2	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Updated title to verify version bump and snapshot	8	\N	2026-11-13 13:39:37.568	{b2b,"growth marketing"}	e2e-test-content-1794577177449	\N	\N	\N	\N
74f16fa6-4c71-48fa-96ce-acd386cc315c	8adcab90-96d8-4e31-a2cf-580f8cb28266	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 07:09:44.346	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
444bd257-a8a0-43ab-8f6d-58b2fe09bd07	5f291774-b5ae-4104-9af8-9d4b0849a3a4	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 07:27:39.774	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
2c38ca5b-4999-400f-a4e5-c62763ef2a88	8266172b-b30a-464b-bfaf-5f1053babb1c	1	E2E Test Content Article 1794568670567	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Initial draft created	8	\N	2026-11-13 11:17:50.574	{b2b,"growth marketing"}	e2e-test-content-1794568670567	\N	\N	\N	\N
895e2db0-995d-49d9-8f26-f3c8ddb9e385	8266172b-b30a-464b-bfaf-5f1053babb1c	2	E2E Test Content Article 1794568670567 - Version 2	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Updated title to verify version bump and snapshot	8	\N	2026-11-13 11:17:50.628	{b2b,"growth marketing"}	e2e-test-content-1794568670567	\N	\N	\N	\N
74b944a2-512d-4fde-a1bd-1aaa7d4068ad	dd87eee2-c653-4d6c-b012-6dd1ebbfa53c	1	E2E Test FinOps Guide		E2E Test FinOps Guide	\N	\N	Initial draft created	0	\N	2026-11-13 12:58:34.59	{}	e2e-test-finops-guide	\N	\N	\N	\N
4353b193-c677-45dd-9ddb-10c65855bb87	4322c781-3d55-4c33-ba87-f896f7989bc2	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 10:18:39.97	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
9f451765-5ea9-40ff-aafd-0f5b7d9e0522	41584960-6825-4486-8ac9-5c183a29cb93	1	PostgreSQL Architecture Deep Dive 2026	Exploring relational integrity and indexing in high-scale marketing platforms.	PostgreSQL Architecture Deep Dive 2026	\N	\N	Initial draft created	9	\N	2026-11-13 11:31:16.751	{}	postgresql-architecture-deep-dive-2026	\N	\N	\N	\N
65095c9a-c784-4f69-b748-95e5a0d010aa	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	1	E2E Test Content Article 1794574528216	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Initial draft created	8	\N	2026-11-13 12:55:28.222	{b2b,"growth marketing"}	e2e-test-content-1794574528216	\N	\N	\N	\N
3ab506d0-caaa-446b-b694-bb9704406e5e	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	2	E2E Test Content Article 1794574528216 - Version 2	# Enterprise SEO\n\nScale your content pipeline securely.	Enterprise SEO SaaS Masterclass	A complete guide to scaling enterprise SEO with automated pipelines.	enterprise seo saas	Updated title to verify version bump and snapshot	8	\N	2026-11-13 12:55:28.284	{b2b,"growth marketing"}	e2e-test-content-1794574528216	\N	\N	\N	\N
a7374e8b-0dba-4190-a6e0-4f0818f70c20	cf64bf05-1a52-48eb-b62b-24cefa01bd4b	1	E2E Test FinOps Guide		E2E Test FinOps Guide	\N	\N	Initial draft created	0	\N	2026-11-13 13:38:25.177	{}	e2e-test-finops-guide	\N	\N	\N	\N
1410cd6d-c00a-4126-bd46-128f58df4d72	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-12 13:17:13.12	{}	\N	\N	\N	\N	\N
c20d6f4e-373f-4d30-9f0e-7458e7c11163	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-12 13:17:13.151	{}	\N	\N	\N	\N	\N
2fdb1059-8794-4802-8861-c9f376a1effc	c0addf8f-ce0a-453e-86e3-a0aae293d920	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-12 13:17:59.023	{}	\N	\N	\N	\N	\N
03c5dddb-2e54-46bc-afc9-78f247316625	c0addf8f-ce0a-453e-86e3-a0aae293d920	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-12 13:17:59.053	{}	\N	\N	\N	\N	\N
5419ce7b-e946-4cd3-aa75-6df1a7dc7c5c	3f108b77-821e-4893-9e8c-44b9eb47bf0d	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-12 13:21:18.978	{}	\N	\N	\N	\N	\N
830151a0-c26e-4241-a5a1-5216455e8f0b	3f108b77-821e-4893-9e8c-44b9eb47bf0d	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-12 13:21:19.01	{}	\N	\N	\N	\N	\N
cade62c9-b1dc-4165-9f52-e043e81da88c	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-12 13:21:48.415	{}	\N	\N	\N	\N	\N
d79d67f9-7072-49e3-a612-5e7dd1ae6e56	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-12 13:21:48.448	{}	\N	\N	\N	\N	\N
c6b86031-abcd-416a-af9f-3f77a375aa5d	c26f1ca7-e8eb-465e-becb-813d46709601	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-12 14:00:02.179	{}	\N	\N	\N	\N	\N
798e35f2-54b5-40cb-aa35-d9e887f56765	c26f1ca7-e8eb-465e-becb-813d46709601	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-12 14:00:02.245	{}	\N	\N	\N	\N	\N
596d91c8-0f14-4b8a-b21c-39a90e8b5ba2	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 05:58:20.298	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 05:58:20.287
ac0b85ff-16f6-4a48-adf3-21cd5444b409	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 05:58:20.331	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 05:58:20.287
469e6a1c-7f98-49b6-97c7-a292eac6f443	b263235f-f423-48f5-8795-2972c012a38a	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 06:11:49.092	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 06:11:49.082
9bfe56a8-d2f3-478e-bbc8-743ab24a0c26	b263235f-f423-48f5-8795-2972c012a38a	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 06:11:49.126	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 06:11:49.082
d1505532-0020-4871-89ca-b65b52b28516	211dc085-7c11-4835-979d-7684c5a1a9c4	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 06:14:23.574	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 06:14:23.563
b7540a9f-1a9e-43b1-81e4-b4c17e6da256	211dc085-7c11-4835-979d-7684c5a1a9c4	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 06:14:23.61	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 06:14:23.563
bcc6e099-6fef-41b3-9cb5-0135d05a57aa	3dd1a52d-4666-41dd-971a-936b0ca63287	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 09:26:41.137	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 09:26:41.128
dbae2dfc-43fe-4366-8703-cf99c6102124	3dd1a52d-4666-41dd-971a-936b0ca63287	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 09:26:41.176	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 09:26:41.128
30bb0092-0c5f-4c84-b001-437239153c7e	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 10:19:00.185	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 10:19:00.173
3939c78b-ae64-48c7-95ea-714f39d84dae	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 10:19:00.224	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 10:19:00.173
23a1a1c8-4ade-4532-ad54-53adb6a04e51	a769a4f5-6df5-4424-91a1-286b66ada36a	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 13:39:11.353	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 13:39:11.341
2528639b-28ff-4788-8490-35c6fc3d4f9e	a769a4f5-6df5-4424-91a1-286b66ada36a	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 13:39:11.4	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 13:39:11.341
d600dab9-dcb5-4234-92db-d48684154895	556a5e3f-698d-41b2-8343-7751d70e696b	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 06:24:18.391	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 06:24:18.381
18477bfb-122a-4354-8b83-bac322f53241	556a5e3f-698d-41b2-8343-7751d70e696b	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 06:24:18.426	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 06:24:18.381
e6ceb48b-41ca-4533-958a-e95a59d01ce5	33d51453-1725-43db-8628-dc0741dfcff3	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 12:57:01.697	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 12:57:01.686
511a6f7c-a108-430f-8eb1-939070e24054	6dd256c6-6aa2-47d4-9362-1e0302902435	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 09:35:05.148	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 09:35:05.138
4f675889-3221-4f8b-9ec4-5a1680dd0b9a	6dd256c6-6aa2-47d4-9362-1e0302902435	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 09:35:05.187	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 09:35:05.138
ccc70c19-5760-4e47-bd6b-e272ad19c225	508b78a7-9ed5-4d5b-9289-ec19f500478b	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 11:17:44.975	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 11:17:44.964
c86e550d-99b1-4bf8-99ae-967dcb7de8dd	508b78a7-9ed5-4d5b-9289-ec19f500478b	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 11:17:45.012	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 11:17:44.964
16d21d8d-5c15-4a30-ac2c-1d7842697727	33d51453-1725-43db-8628-dc0741dfcff3	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 12:57:01.734	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 12:57:01.686
17b1011d-8b5d-4959-b8ba-32b7b855356e	93d735c5-276b-4ac3-ba5c-0f8bca209672	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 10:08:10.476	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 10:08:10.462
4a872e79-ebbe-4ed5-b68e-2a14477d750a	400a5d90-6f37-489a-9a44-4373c92822ef	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 07:09:36.167	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 07:09:36.158
d0205c44-eefb-4f8c-937b-c7434b854a87	400a5d90-6f37-489a-9a44-4373c92822ef	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 07:09:36.208	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 07:09:36.158
251c7de8-78d4-467a-814b-e9f2ce9e7471	caaeec7d-40f3-4a0f-9b19-ca5980f91982	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 07:27:54.649	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 07:27:54.64
72825932-743a-493b-8187-efd12d6178e2	caaeec7d-40f3-4a0f-9b19-ca5980f91982	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 07:27:54.684	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 07:27:54.64
10d00ffc-2b16-4d62-a234-5b06267c7814	93d735c5-276b-4ac3-ba5c-0f8bca209672	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 10:08:10.516	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 10:08:10.462
399f67ba-3ebd-4de7-a858-9f2fe717b417	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 12:05:44.652	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 12:05:44.642
c8478fa6-5bcf-46ae-9eec-e9254190352d	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 12:05:44.694	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 12:05:44.642
5bb70495-c79c-4f15-b412-dca33d680fce	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	1	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Initial draft created	15	\N	2026-11-13 07:55:06.886	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 07:55:06.878
462ce4d2-5edf-4f33-a3bf-2c758249ae94	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	2	Complete Guide to B2B SaaS Growth Marketing 2026	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	B2B SaaS Growth Marketing in 2026: The Definitive Guide	Discover actionable strategies to scale your B2B SaaS pipeline in 2026 with content and automation.	b2b saas growth marketing	Added PLG retention breakdown	16	\N	2026-11-13 07:55:06.92	{"demand gen","inbound marketing","funnel optimization"}	guide-b2b-saas-growth-marketing-2026	\N	\N	\N	2026-11-20 07:55:06.878
\.


--
-- Data for Name: content_tag_relations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.content_tag_relations (content_item_id, tag_id) FROM stdin;
39a75d48-f31e-4675-afc7-6fe57acb2354	218478b4-dcd5-48fb-a73a-406b0a879064
677de2dd-1a35-4634-8c2a-f91761d9c92a	c761b11e-cab6-4865-9ad9-071878c8603b
\.


--
-- Data for Name: content_tags; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.content_tags (id, organization_id, name, color_hex, created_at) FROM stdin;
218478b4-dcd5-48fb-a73a-406b0a879064	org-growthpilot-demo-01	Phase41Tag-1794548795321-updated	#3B82F6	2026-11-13 05:46:35.325
c761b11e-cab6-4865-9ad9-071878c8603b	org-growthpilot-demo-01	Phase41Tag-1794548825366-updated	#3B82F6	2026-11-13 05:47:05.368
\.


--
-- Data for Name: content_versions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.content_versions (id, content_item_id, version, content_snapshot, editor_id, created_at) FROM stdin;
675cdafb-83ae-4b4f-982c-bdec13f4610b	ed0183f5-22e6-4df3-911f-eb306908d8d3	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 11:38:31.717
7ba5a32d-6b88-497e-bafb-4c3088732c05	2d0d1a8a-9098-4a45-b576-5e961427bccc	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 12:56:09.2
7e5f9f52-1cd6-474b-83cb-7fe328cbb927	3dd1a52d-4666-41dd-971a-936b0ca63287	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 09:26:41.139
e1e908d4-3a32-4d8f-abcb-204b32507437	3dd1a52d-4666-41dd-971a-936b0ca63287	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 09:26:41.178
301cde08-1b48-4046-a59b-5b752143a33c	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 10:19:00.186
8109892a-d02a-4f8b-bac1-a22b84dd8350	6fc5c3eb-e95a-45a1-86ee-4ef6f61e2e21	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 10:19:00.225
fbe3c6ac-176d-4b34-99e4-073472534df7	a769a4f5-6df5-4424-91a1-286b66ada36a	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 13:39:11.355
8a497a0b-0861-4f34-85a5-022414a21ac2	a769a4f5-6df5-4424-91a1-286b66ada36a	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 13:39:11.401
5b90612f-3695-4495-970f-03563186d251	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 05:58:20.332
a67a3fde-e2de-4edf-8f98-73c32b525b43	b263235f-f423-48f5-8795-2972c012a38a	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 06:11:49.094
8c5a692b-e4bf-4354-8f8c-734bee757c51	b263235f-f423-48f5-8795-2972c012a38a	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 06:11:49.128
f136582b-f8ca-41b0-93de-8b3d6821b91f	211dc085-7c11-4835-979d-7684c5a1a9c4	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 06:14:23.577
fe095537-d70d-4380-bc6b-e674544c2a8c	211dc085-7c11-4835-979d-7684c5a1a9c4	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 06:14:23.612
31265292-c58c-4f2b-9d61-e74c56cc0d08	556a5e3f-698d-41b2-8343-7751d70e696b	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 06:24:18.393
c81150a1-a54b-4154-b681-76b9a50e73ae	556a5e3f-698d-41b2-8343-7751d70e696b	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 06:24:18.428
fd45d3f3-d913-487d-8d64-58a09302df55	33d51453-1725-43db-8628-dc0741dfcff3	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 12:57:01.699
087f9141-9db1-4493-81de-da34cee813cc	33d51453-1725-43db-8628-dc0741dfcff3	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 12:57:01.736
a49e8348-610e-42f7-a66d-553a20f740df	400a5d90-6f37-489a-9a44-4373c92822ef	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 07:09:36.169
1a834959-c878-4e1f-9746-df26ba963449	93d735c5-276b-4ac3-ba5c-0f8bca209672	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 10:08:10.478
e225859a-3601-40b5-8eab-158e514fd65a	93d735c5-276b-4ac3-ba5c-0f8bca209672	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 10:08:10.517
24f118e2-3ff2-46d2-bf7a-5e7286fc4365	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 12:05:44.654
946a1b3d-3dda-4e79-bce0-d1fa2374b978	2e58d116-87ee-4fe1-a6d9-f01a1e85d6ff	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 12:05:44.696
3556e4f0-2b3f-48ed-bbbb-4bda5cca751d	c8ebceb2-16cd-4ba0-968a-ca3aba9e880a	1	# About the mywplan\n\nEnter article content here...	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-13 06:34:14.035
c77cdb36-4715-4646-9a6c-08a3139879b4	dbe6553f-1974-48da-8d5e-246cd0f533c2	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 09:34:46.093
94795487-b225-405f-bbb8-e31db774650f	fc1aedee-babb-4669-bdc8-2124e998f72f	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 05:57:31.122
ab164249-9146-460e-8acc-d67c067b0c87	67f7fabc-c076-499a-8d7a-6c5279116e39	1	Initial content for OCC test.	\N	2026-11-13 06:13:24.015
2fa4b523-5180-4dc2-b873-880119e9fee8	67f7fabc-c076-499a-8d7a-6c5279116e39	2	Initial content for OCC test.	\N	2026-11-13 06:13:24.051
54b0469c-bfcc-4750-9906-9e1342fedcf3	67f7fabc-c076-499a-8d7a-6c5279116e39	3	Body edit 1	\N	2026-11-13 06:13:24.102
d4f65600-20d4-4f17-826f-566660f9f174	67f7fabc-c076-499a-8d7a-6c5279116e39	4	Body edit 1	\N	2026-11-13 06:13:24.12
8e2d4d4f-802d-45fc-b4da-cb8e765d24ef	8adcab90-96d8-4e31-a2cf-580f8cb28266	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 07:09:44.348
8d5ab8f4-22e4-446d-b9b0-3fdc9151882c	5f291774-b5ae-4104-9af8-9d4b0849a3a4	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 07:27:39.775
e15e1172-643b-4a39-8d4a-3bc6c8f9e0e6	4aed46de-09b5-49d7-81e1-0ca542865f2f	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 12:04:43.854
7f46b175-a952-4274-a2b5-5ec819f7c67c	dd87eee2-c653-4d6c-b012-6dd1ebbfa53c	1		\N	2026-11-13 12:58:34.592
4bcdc05f-cad3-419d-9675-2443f52d46f1	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	1	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 13:39:37.463
6662742d-9139-4eb1-aa19-0bd1618d4fe5	2f4c3eb4-f9cd-4766-98df-1e577807c6b5	2	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 13:39:37.571
8ae51e6f-38e7-4fa3-8aea-cb55b632e744	6c64361c-9b01-4da3-a68c-5611424f83da	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 07:33:20.969
496e20a3-2e8e-437b-a059-8af5032569a4	400a5d90-6f37-489a-9a44-4373c92822ef	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 07:09:36.209
0c07ea50-32fd-47ee-8a1c-8f58014f8606	caaeec7d-40f3-4a0f-9b19-ca5980f91982	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 07:27:54.651
4e050aad-9ecf-449d-b80b-c0e25fcd0d78	caaeec7d-40f3-4a0f-9b19-ca5980f91982	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 07:27:54.685
640342b3-a8c4-4c0b-b6bc-278736dc2c4d	6dd256c6-6aa2-47d4-9362-1e0302902435	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 09:35:05.15
798edec1-0d09-4659-950d-c5d42c803d68	6dd256c6-6aa2-47d4-9362-1e0302902435	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 09:35:05.188
32e67fa8-19e6-4f89-8ec3-774a3765cde9	508b78a7-9ed5-4d5b-9289-ec19f500478b	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 11:17:44.977
95a1433d-59eb-44ab-9bb6-5eea192aefc0	508b78a7-9ed5-4d5b-9289-ec19f500478b	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 11:17:45.014
9856aec1-eb7d-4b4d-9807-06573aae3f1a	badb79fd-fe30-4149-af54-c44d974d6bae	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 07:33:34.98
11957209-1e21-4183-ad8f-32f59105c267	badb79fd-fe30-4149-af54-c44d974d6bae	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 07:33:35.02
a90e2ca3-054a-48ce-b79e-bbbee1fb596b	2628e628-f1cc-4bda-afc9-361ba19a60b9	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 09:54:09.736
7cc9e874-599a-48eb-97d6-e2b9ba72a953	6a582607-2eb7-4ae7-8914-703c8842f5af	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 10:16:51.898
ba924f23-5816-4901-a3fc-55110ad13431	e75a5441-d64d-407b-80a5-46f968cb1c67	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 10:31:29.046
3157670f-2aa4-4596-b05d-59bf15baeec6	174b4960-5cba-4f9a-abad-7cd1afa69471	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 10:32:10.142
233591ff-d11d-4657-9b89-c5c888bd683f	00809460-8c8a-4bf1-b3c8-679303c1ed1b	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 10:32:48.917
061d3b1c-4cd8-4f82-8ac6-981799966a0e	b8b8b085-8fdf-4f78-92fa-c9cb22a2b0d4	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 11:09:53.109
aede7da3-c362-41b0-b870-8a166cab75ef	043ff8a1-3c29-4609-b33c-a89b15dab036	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 11:34:38.667
147660d6-ea3d-41f3-999c-5f825fd2704e	90ae26b1-9f20-4197-9185-9cff0ce81311	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 12:51:58.501
fd82ec45-72c7-4876-afae-806b4113aa47	23cbde66-efa0-4727-b787-3cd346149a59	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 12:52:47.081
0f17b248-3b6a-4b7f-8df9-a22598cf0834	59291dcf-103d-4570-85f6-0f6bdbfb7bf3	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 12:53:23.829
6dbc4b66-d391-4a53-a4ec-f3b5bd23688d	5ad122fe-50c7-4d37-b32c-cd54c4c004f2	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 13:14:59.374
b26ad704-f209-428d-9891-f4ed72293d4d	0813fdce-de85-4405-9756-2af8c3346012	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 13:21:19.058
146e6946-acb7-44f7-948a-acff99aacd4c	9f6318f7-9e0e-4b93-b12d-5401359f8749	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-12 13:58:37.121
2816b6c7-44e7-4c24-936f-dc0fa3107edf	9a8ded6f-7019-40c3-a769-d21997f8582b	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 05:10:07.576
44bc2776-39bf-4a3a-8fe4-35e3c951b32d	39a75d48-f31e-4675-afc7-6fe57acb2354	1	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 05:46:35.35
47ec6c2d-bdf0-4950-a21b-4096ee06d20b	39a75d48-f31e-4675-afc7-6fe57acb2354	2	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 05:46:35.411
5f88f1cb-94c8-49e9-aa56-2205bad44869	677de2dd-1a35-4634-8c2a-f91761d9c92a	1	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 05:47:05.381
4857c398-b5c5-4c53-9975-27d0fe6c59d8	677de2dd-1a35-4634-8c2a-f91761d9c92a	2	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 05:47:05.425
8928b94c-1458-4246-a166-9c0121317b75	8a40d939-6b19-4f0f-b3c6-d863d3f69098	1	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 05:47:59.021
f1f89119-1495-4f7c-82fd-d78563767a74	8a40d939-6b19-4f0f-b3c6-d863d3f69098	2	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 05:47:59.073
828fec32-ad7a-4745-aab8-1291a2f60844	92252fa3-51d3-4e98-97f1-a3189d3221d6	1	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 05:51:37.768
c77d0a03-e17f-4ab9-a96a-12960da396a5	92252fa3-51d3-4e98-97f1-a3189d3221d6	2	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 05:51:37.879
92837bde-021f-4a05-a9f1-467ee89df758	23880121-cf79-4a3b-80ce-79b5ada8c541	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 09:23:22.027
2810036c-b6cf-4e3d-8913-9941be749882	ae85b05a-473a-4dfb-b89b-d34796e01c86	1		\N	2026-11-13 05:56:22.037
5101ec70-c1d3-4014-9153-7dd7928f0cf5	4322c781-3d55-4c33-ba87-f896f7989bc2	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 10:18:39.972
aac76e40-5b96-4739-914a-10bba9ebdd14	41584960-6825-4486-8ac9-5c183a29cb93	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 11:31:16.753
804ff98f-2641-4881-8d1b-acef01179e5b	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	1	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 12:55:28.224
fcd0977c-c7d1-46a5-bbc1-950ee807ccab	f9a7832a-ba45-4af9-9544-20a1ba65c0d8	2	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 12:55:28.285
de81ad39-5413-4cac-bb6a-133af310c5a5	d8640bf5-71dd-4641-81b2-0aa8853eafff	1	Initial content for OCC test.	\N	2026-11-13 06:13:49.502
4ff03354-f5c9-4680-8798-7cdf872b3016	d8640bf5-71dd-4641-81b2-0aa8853eafff	2	Initial content for OCC test.	\N	2026-11-13 06:13:49.524
cc2c8cc7-1bab-4443-8bab-8a83c74ce101	d8640bf5-71dd-4641-81b2-0aa8853eafff	3	Body edit 1	\N	2026-11-13 06:13:49.542
b240504f-6b55-4f22-a945-b9dc401d8158	8266172b-b30a-464b-bfaf-5f1053babb1c	1	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 11:17:50.576
eb7e408c-6401-44d8-a1b2-9996df392ed2	8266172b-b30a-464b-bfaf-5f1053babb1c	2	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 11:17:50.629
b11495a4-cead-4f5e-98c9-75f6078aa2fb	924e7225-f507-4fa6-ac20-321e5d0fd429	1	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 13:09:54.153
3def574f-3fb1-420c-a0ca-6a179c260b68	924e7225-f507-4fa6-ac20-321e5d0fd429	2	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 13:09:54.212
bc4501ed-4bd4-45ec-b020-85687371f42d	7a59e924-e455-4baf-8165-5ad0797b97b6	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 06:14:01.501
738d1f9c-e4ae-4ec3-bee4-5234aa42bb6a	87103be8-6b87-43f9-be97-189eeaf24a21	1	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 06:14:31.075
dcb818e9-8c87-494f-8951-e4c169b99553	87103be8-6b87-43f9-be97-189eeaf24a21	2	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 06:14:31.165
bf8733b9-ad3b-4978-b352-b7cc997f1f96	b01f0059-0496-49e3-ae66-d0c3ed69069d	1	Initial content for OCC test.	\N	2026-11-13 06:14:37.675
15d4bb8f-369e-48e5-9884-ac08a0866505	b01f0059-0496-49e3-ae66-d0c3ed69069d	2	Initial content for OCC test.	\N	2026-11-13 06:14:37.728
d659903c-d512-4a98-9840-3ac40b970b38	b01f0059-0496-49e3-ae66-d0c3ed69069d	3	Body edit 2	\N	2026-11-13 06:14:37.77
e8eb90e2-d0d3-4c20-811a-fca5e12722f7	15ea476a-aa51-4e90-8d31-9f6aa2a6856a	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 06:23:54.585
c983b006-2eb4-4f1a-8a93-23c410dc5abe	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	1	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 06:24:23.829
5606a10c-63ef-4e33-84e9-cf84e7dfd59e	26f5e49e-f7dd-4099-a7e1-a5b2e1b84544	2	# Enterprise SEO\n\nScale your content pipeline securely.	\N	2026-11-13 06:24:23.879
3eaf7b73-1349-4066-8aa8-e102145350b4	14043377-ddbf-48bf-8d4f-bfefae477d02	1	Initial content for OCC test.	\N	2026-11-13 06:24:29.389
a989fcb3-4e24-4fad-a624-6c04103a198d	14043377-ddbf-48bf-8d4f-bfefae477d02	2	Initial content for OCC test.	\N	2026-11-13 06:24:29.414
8b74d8fa-4a44-41e1-9f09-ecf2b6b3f932	14043377-ddbf-48bf-8d4f-bfefae477d02	3	Body edit 1	\N	2026-11-13 06:24:29.436
e0092e9d-5a91-432d-8538-16c54dc858ea	7cec6fd8-0278-4a27-aa54-a4b5becc429f	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 11:17:15.668
a630b48e-a1dc-428b-a989-0fa2fbbe1c0b	1e746457-4e12-458a-aee7-67a67284b2ef	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 11:41:05.586
bd57e9a5-512e-4cdf-98c6-8dd53f7876a1	73c1fcdc-eeaa-426a-8ea4-91e3f0993dea	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 13:39:27.15
f8367fe3-f66a-4033-bc0d-002fa2a3ec8f	e34ff6aa-9502-487c-b9ea-a72acd3247c0	1	Exploring relational integrity and indexing in high-scale marketing platforms.	\N	2026-11-13 10:08:32.366
b9bac8e3-febf-463d-b449-dfa19656f37e	910890cf-3b8a-451b-b387-03638279b24b	1		\N	2026-11-13 12:11:46.734
f5eb85f8-b714-437a-b574-afd547545f74	cf64bf05-1a52-48eb-b62b-24cefa01bd4b	1		\N	2026-11-13 13:38:25.182
e4d15cfd-672e-44e8-8dad-7e77a7dfba8e	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-12 13:17:13.121
c410445f-f2be-44a2-922b-292eb6268047	f36e554c-74b4-40cc-9582-1d0d3cc2f6ed	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-12 13:17:13.152
44d797a5-3ff4-41fd-ac75-e9bb6c428f4a	c0addf8f-ce0a-453e-86e3-a0aae293d920	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-12 13:17:59.024
b6f7d53d-5ae9-4359-a313-2397747a1e2c	c0addf8f-ce0a-453e-86e3-a0aae293d920	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-12 13:17:59.054
903bd943-5681-40e3-838d-8c1add888600	3f108b77-821e-4893-9e8c-44b9eb47bf0d	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-12 13:21:18.979
e1bf0baf-4f13-49b8-a91d-14d7488479fb	3f108b77-821e-4893-9e8c-44b9eb47bf0d	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-12 13:21:19.011
b3e84492-f670-493f-80ee-b66c0b636b28	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-12 13:21:48.417
69603a5c-81fa-4982-8172-223d5c08c2d7	c7a058f9-63dd-4882-b5df-4d8cbd03dee2	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-12 13:21:48.449
440dc007-13b2-44fa-9368-78159c6f4391	c26f1ca7-e8eb-465e-becb-813d46709601	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-12 14:00:02.182
dff3b0f7-196a-40d1-961f-da9d837561ee	c26f1ca7-e8eb-465e-becb-813d46709601	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-12 14:00:02.248
1a067449-98d5-4aeb-9666-830a6636395e	29b66dbf-bec4-4717-b11f-abcdbd0e76a5	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 05:58:20.299
61893341-4033-45a9-913f-427012fead59	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	1	# Complete Guide to B2B SaaS Growth\n\nScale requires predictable acquisition channels and disciplined attribution.	\N	2026-11-13 07:55:06.888
1ead4195-4ebc-44bc-9e6c-3c9b17d2741e	f58413c4-0b7c-40e9-9f00-0a1ad9832dba	2	# Complete Guide to B2B SaaS Growth\n\nExpanded section on product-led growth and enterprise retention metrics.	\N	2026-11-13 07:55:06.921
\.


--
-- Data for Name: crawl_pages; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.crawl_pages (id, crawl_run_id, url, status_code, load_time_ms, title, meta_description, canonical_url, h1_headings, meta_robots, inlinks_count, outlinks_count, created_at) FROM stdin;
3a2964bb-8706-4585-ad72-cc2ffe3c86cc	adfdd669-4c54-44d4-a374-a3a60733f88f	https://www.mywplan.com/	200	184	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-14 07:18:35.777
6a27138a-eb3a-42c4-ac25-08daa0a39204	8d70f5df-96b7-48d9-ac76-f4e3a4698194	https://www.mywplan.com/	200	164	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-14 09:59:50.503
4fb4e70a-40d0-479a-989a-492543c26b4e	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/trust-safety	200	170	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.855
a22462a2-ec88-44ad-95ae-079a0f358695	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/no-scam	200	146	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.858
b1161d7f-bbfc-4b1b-bc26-f3ca08b3f426	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/terms	200	157	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.86
76db585e-629a-490d-97b8-e51bc4fa2d2f	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/privacy-policy	200	141	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.862
eb99571c-25a3-4c34-8e7b-dc07e831f2e7	1b23e4a2-07d6-4641-82ca-bdad0bc63199	https://www.mywplan.com/	200	207	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-14 07:35:00.902
0b3406ed-8240-4440-9a2b-e2eb718317ef	049ad501-5efd-48c7-b358-99120f791336	https://www.mywplan.com/	200	151	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-14 10:47:26.095
10a98a0a-2c71-4270-8e5d-c473c0acf0fc	fb24d0b4-957f-4930-b3de-ae6705d8ffe0	https://www.mywplan.com/	200	162	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-14 07:38:56.735
2c49d9cc-9e2e-4b8b-ac0e-da9e1d20bf6e	2a361ff0-ede4-4b7c-90fa-c5f2e496e0e5	https://www.mywplan.com/	200	151	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-12 11:40:47.435
060e0254-dcc7-4829-8e14-ec50ee694f8f	26f0b3c2-e633-4283-bd38-3a2ad5f4d881	https://www.mywplan.com/	200	100	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-12 11:58:32.426
0518bab1-9450-4fd6-a355-6c7a18ea53b2	65a3f0a6-4032-4849-ab3c-f76614a53239	https://www.mywplan.com/	200	361	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-12 12:55:24.38
f15c5630-1d2b-4b39-bb95-81ade26c27de	e7e21efa-6606-4f00-bf2c-ac1a7f84fa40	https://www.mywplan.com/	200	99	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-12 13:50:10.588
7c0b8104-ccf3-4815-a3f4-7e81c85dbacb	714cc48d-0b06-403c-a5a5-6332cc12b279	https://www.mywplan.com/	200	176	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-14 08:48:06.813
6b2d756b-63a7-4ca4-aed7-3f59491acad3	74eb97b2-3708-499e-b6a1-11b93be2cfe3	https://www.mywplan.com/	200	194	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-14 09:15:38.702
3a4266a7-b3fb-4cee-ac2c-c1657791cf58	466a20c8-40cd-43f3-a3b9-684963c8f9ef	https://www.mywplan.com/	200	136	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-16 12:43:32.417
a5ae6f7e-0535-4a16-88a0-2b67289c4420	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/	200	145	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.933
4f314709-96bb-4eef-8a26-14ace1478cc1	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/roles	200	140	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.938
13bbd7d6-07df-41b9-8791-fdb6e9aaed24	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/castings	200	132	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.94
a7596f0f-54b7-4478-ba04-c7328f9564e1	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/about	200	171	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.941
41ddedda-6373-4f72-b803-11401dc81c84	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/faq	200	138	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.944
30c8bc5a-99e7-4541-b483-0a189af87aca	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/contact	200	194	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.945
5f3ef961-6a02-4544-8639-29fada0ecfc3	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/how-it-works	200	92	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.947
bbb34214-ca89-4d20-b0d7-19c001e5a790	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/pricing	200	158	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.948
79992d17-ec98-446b-95bf-5e4c998f0ee6	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/workshops	200	153	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.95
0b92e785-7f1c-4ed5-98f7-19a7ec052084	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/ai-studio	200	153	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.951
f369173b-5467-4aec-9121-81eda26a2c07	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/blog	200	142	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.954
3b65d560-8256-4db6-80cc-6a17af96c969	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/trust-safety	200	189	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.955
42db933a-3a98-4779-b474-8a8ec48857d6	516f69e6-890d-461d-8779-6207014d02b7	https://www.mywplan.com/	200	139	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-13 08:49:45.011
0eed56a0-2dc5-4a05-b54d-6188893d7da6	4de45f30-87b5-41ad-a01d-f29fe444d9f9	https://www.mywplan.com/	200	132	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-13 09:29:34.778
1713db8f-32b2-4771-b596-a66218bdf229	c468669f-165e-46ff-b426-e91f03e96ce5	https://www.mywplan.com/	200	179	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-14 09:20:00.175
1fe242ff-1d02-490c-bb8f-ba755e740b5c	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/no-scam	200	117	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.957
e9c61d57-8a9d-46af-80f3-7542f4fe6c54	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/terms	200	169	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.959
6ade5a93-9bb9-41eb-bee6-f950fe8b9f40	e55340eb-6db5-4055-a8ef-6a0fd9336f09	https://web.bookmyaudition.com/privacy-policy	200	162	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 07:18:09.959
538f2eb8-9afc-406c-9053-894ded6bd0d1	b7466bca-3cae-46c3-9ebe-94845aa446e5	https://www.mywplan.com/	200	143	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-13 10:28:39.836
6e8e772d-85f3-40a4-a48c-6ec62df210d5	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/	200	62	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.821
a77ce8dd-0eb2-4396-b606-49f36a0e27b4	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/roles	200	373	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.831
1109a74c-fa4b-4824-894f-ea31a23cc987	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/castings	200	38	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.834
0a2bf90c-d5bc-45c4-8dc9-cf429d938bf0	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/about	200	1169	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.836
b0eb5c83-1d69-4ba9-99b2-9506e14ae484	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/faq	200	46	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.839
8ae421d3-d60e-4388-8064-3916d8e57bc7	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/contact	200	147	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.841
383bb38e-b8c4-4901-8b2e-75b15d5e8c01	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/how-it-works	200	389	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.844
41557c9e-5dad-4a32-b7a5-535e21a74290	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/pricing	200	30	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.846
39da6e21-a3af-426d-945e-26290f217ff6	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/workshops	200	160	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.848
92748d72-4150-430f-b581-0b219e7c6402	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/ai-studio	200	376	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.85
ae63449b-509e-4bc4-8f57-54e4b874a162	a6c7ea86-54be-4e7c-ab6d-632465e53073	https://web.bookmyaudition.com/blog	200	39	Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION	Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.	\N	{BookMyAudition}	index, follow	0	0	2026-11-18 09:01:08.852
d90607d1-3e04-45fc-8dc0-0c216c897dcd	9310a3e5-c330-40b8-a0ce-b37496811bb9	https://www.mywplan.com/	200	167	MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform	MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.	\N	{}	\N	0	0	2026-11-13 14:08:58.986
\.


--
-- Data for Name: crawl_runs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.crawl_runs (id, website_id, config, status, pages_crawled, pages_with_issues, health_score, started_at, completed_at, error_message, created_at) FROM stdin;
adfdd669-4c54-44d4-a374-a3a60733f88f	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-14 07:18:35.029	2026-11-14 07:18:35.801	\N	2026-11-14 07:18:35.013
c468669f-165e-46ff-b426-e91f03e96ce5	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 50, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-14 09:19:59.588	2026-11-14 09:20:00.205	\N	2026-11-14 09:19:59.578
eb6fd5c2-fd26-42cf-b0eb-3e0b0bbcd566	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 50, "maxDepth": 2}	COMPLETED	24	3	92	2026-11-12 11:40:44.022	2026-11-12 11:40:44.022	\N	2026-11-12 11:40:44.023
2a361ff0-ede4-4b7c-90fa-c5f2e496e0e5	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-12 11:40:46.865	2026-11-12 11:40:47.455	\N	2026-11-12 11:40:46.853
26f0b3c2-e633-4283-bd38-3a2ad5f4d881	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 3, "maxDepth": 1, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-12 11:58:31.657	2026-11-12 11:58:32.455	\N	2026-11-12 11:58:31.64
1b23e4a2-07d6-4641-82ca-bdad0bc63199	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-14 07:35:00.269	2026-11-14 07:35:00.93	\N	2026-11-14 07:35:00.256
fb24d0b4-957f-4930-b3de-ae6705d8ffe0	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-14 07:38:56.268	2026-11-14 07:38:56.764	\N	2026-11-14 07:38:56.263
4dfae91f-cb30-4bb4-99ca-5737bcd160e3	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 50, "maxDepth": 3}	COMPLETED	24	0	95	2026-11-16 05:32:00.799	2026-11-16 05:32:03.799	\N	2026-11-16 05:32:03.801
5b8e1704-d5c7-4126-bad3-7b74d5d05e3c	b0a77ccf-bd3b-4138-b450-f979eb836e04	{"pageCap": 50, "maxDepth": 2}	COMPLETED	24	3	92	2026-11-18 07:18:04.564	2026-11-18 07:18:04.564	\N	2026-11-18 07:18:04.565
e55340eb-6db5-4055-a8ef-6a0fd9336f09	b0a77ccf-bd3b-4138-b450-f979eb836e04	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	15	15	40	2026-11-18 07:18:07.364	2026-11-18 07:18:10.077	\N	2026-11-18 07:18:07.352
65a3f0a6-4032-4849-ab3c-f76614a53239	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 3, "maxDepth": 1, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-12 12:55:23.702	2026-11-12 12:55:24.392	\N	2026-11-12 12:55:23.691
e7e21efa-6606-4f00-bf2c-ac1a7f84fa40	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-12 13:50:08.176	2026-11-12 13:50:10.597	\N	2026-11-12 13:50:08.169
516f69e6-890d-461d-8779-6207014d02b7	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-13 08:49:44.52	2026-11-13 08:49:45.04	\N	2026-11-13 08:49:44.509
714cc48d-0b06-403c-a5a5-6332cc12b279	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-14 08:48:06.069	2026-11-14 08:48:06.843	\N	2026-11-14 08:48:06.056
8d70f5df-96b7-48d9-ac76-f4e3a4698194	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-14 09:59:50.011	2026-11-14 09:59:50.528	\N	2026-11-14 09:59:50.001
466a20c8-40cd-43f3-a3b9-684963c8f9ef	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 50, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-16 12:43:31.733	2026-11-16 12:43:32.442	\N	2026-11-16 12:43:31.713
a6c7ea86-54be-4e7c-ab6d-632465e53073	b0a77ccf-bd3b-4138-b450-f979eb836e04	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	15	15	40	2026-11-18 09:01:04.969	2026-11-18 09:01:09.194	\N	2026-11-18 09:01:04.943
4de45f30-87b5-41ad-a01d-f29fe444d9f9	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-13 09:29:34.196	2026-11-13 09:29:34.802	\N	2026-11-13 09:29:34.182
b7466bca-3cae-46c3-9ebe-94845aa446e5	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-13 10:28:39.053	2026-11-13 10:28:39.856	\N	2026-11-13 10:28:39.037
9310a3e5-c330-40b8-a0ce-b37496811bb9	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 50, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-13 14:08:58.355	2026-11-13 14:08:59.006	\N	2026-11-13 14:08:58.342
74eb97b2-3708-499e-b6a1-11b93be2cfe3	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 100, "maxDepth": 3, "allowedPaths": []}	COMPLETED	1	1	95	2026-11-14 09:15:38.045	2026-11-14 09:15:38.722	\N	2026-11-14 09:15:38.038
049ad501-5efd-48c7-b358-99120f791336	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 20, "maxDepth": 2}	COMPLETED	1	1	95	2026-11-14 10:47:25.615	2026-11-14 10:47:26.101	\N	2026-11-14 10:47:25.618
da221dbe-b79a-460a-8151-f2c326cd40bb	0849b9db-d0a3-48c9-8ff2-f6c98523981e	{"pageCap": 50, "maxDepth": 3}	COMPLETED	24	0	95	2026-11-18 10:22:05.088	2026-11-18 10:22:08.088	\N	2026-11-18 10:22:08.089
\.


--
-- Data for Name: integrations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.integrations (id, organization_id, provider, external_account_id, display_name, scopes, encrypted_credentials, status, last_synced_at, created_at, updated_at) FROM stdin;
49da156a-05af-42e9-8edf-3d2741be794b	org-growthpilot-demo-01	GOOGLE_ADS	g-ads-mywplan-582	Google Ads (MyWPlan Growth)	{}	enc_token_placeholder	CONNECTED	2026-11-14 11:58:45.597	2026-11-14 11:58:45.599	2026-11-14 11:58:45.599
95c2d0f3-e001-4a44-b5b6-ef6209dccc2f	org-growthpilot-demo-01	GSC	g-gsc-mwg2477e	Google GSC	{https://www.googleapis.com/auth/webmasters.readonly}	594459701456bd5d0844c80e:2d476f6ac7d51051090b93edac0a29b4:632527178b3fb950e67b71f640f35d659d446bedb4bb423eabfff95a898a189cecbcc4a01c1132de870217831e751de277fcdc7b6ef780ad046eeddc8ee0a2addd91931c0153da0cf26b78405d1ee8d6f21df7142dd485eb70cd2035c7808256f02551b73a8a270d5d92a593e04dcda5fcb425d74a1ad58792bdfbf2ec1c8f8a61a8997dadde85263ee3ad1c629854d5a4b4baf7ae1497807ec392bd1a4f78dd4e544ae1d1252d2cfa76bf6591320adea74e0c2b476fbe50f0076a0e0a946bb33de39d61f8abfa6f5cc93ce522cca7a8311d83e13a6aa652f126b2e2c3856137567737ca4343e9e9522bbc51d7eb4d1e2352dffe1008f956ae4bd5821c2df11f666be49eb7e895e9ae3e40bcf9414e5ceb2857a8e514dacd96bcfbdbc8cc17fb1cf5d9fc9c1e19fa6eff1d4cea1b6910fe34a55906ab5133c93614ecfba137eb7db4db5a5e5eaf94c59308af5744087aa0087cead4eddb6779e503176b034aa6153e9087da7817a58d92e2ae71da942068edf8195a3adc5e02dd8e0cdb5d7f00a569ed47e0b2556c3841996e9c4744a0987385b914415f58cf17a8afd0585c45a070ff7842552d32455711474e343f95f053473979f8f8c6ebc0204c585690621ed5a01a82026f5ca40f52db66cbfc4f589a646aac81f48323ede60baccf22e72d88836895607cbd4503921e384218095400ff5d66f4e03dfeeb12e09cbb3800dd5f76d2c0b1abc6fcaf06f11f0d194329569ad1c48a28b2633330940a4c923be2d52c40a60a	CONNECTED	2026-11-14 11:52:32.691	2026-11-14 07:00:58.881	2026-11-14 11:52:32.693
bdbca804-ca33-4051-87d5-6b59f10ee3e7	org-growthpilot-demo-01	GA4	g-ga4-mwg2rl3j	Google GA4	{https://www.googleapis.com/auth/analytics.readonly}	c6c4b5e0d4814776ebe84f50:4e0242444b86e3852afa5c520f3304fc:9ef6217fcbf3d93c20928e7fbbca3996ecd45a556cca65c273d755b0cf30cebe7a8765950b0178dc8fc280297bc11f3802eae611cb902c2b7b350de6e97116aa49627d42a5095e4e55b561a8b5324fa8f169e330e4c2ad568e7622549a78c032d88115f12bf24bc2766681558532bc63dd3a293e382e2583fc938518a3190bd24c076da9728bbd3413a95f96e9ed69c0d0e364937e66bd8ef184c4c7aa31899ce65f84ff11d655b4a6cef9ef686b6fd781c488d04c93421f4df87a7d183df5b36dfa91b4197f2a162b3178c5123651a648fb6b1c76b40475f9f2c58e98b948930952dd12429f9efb59abdef58991ab412a5579c0eb43d7117a10b15ae4777e9ea718d9b71730b37c7b10dd6219a492592c9b31a592a00f9a5afdd99708e1b8826ba528fa53aa55d1360972a67bbd0bd3a8ea276a6ee021fcb283a90e2d451bd1246ad01ae951774accd8f706c8b70215e3cba897e03298ffab8d59a72a8ddde2cf5e184151f145ca23625d760d7051b48211b77f99ce8e9f0979780c103d6597c7bee4c2876f0621fb0d906ff30681a1dae0362c2fd46d5bb38185cc38aa395367fecf6db742abdc2601234af948be850f04caf6cfab243ecb6a92ef8e893a5c3e216949dd76c93ed643fdc43b8174f7ef138b87d47812862e9052fa60a05fb08b467a4615eeb37aff740c8311b47c27b27edcb7096751732a4a3c1c70e5bde142644c67e9d2bc971a00a8b03dcb88e4aeb2ec928786976febcf08951a4f7191c971117751	CONNECTED	2026-11-14 11:52:34.043	2026-11-14 07:19:09.972	2026-11-14 11:52:34.044
\.


--
-- Data for Name: keyword_observations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.keyword_observations (id, keyword_id, provider, date, location, device, rank, result_url, created_at) FROM stdin;
\.


--
-- Data for Name: keywords; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.keywords (id, website_id, keyword, target_url, search_intent, priority, tags, created_at) FROM stdin;
kw-demo-1	0849b9db-d0a3-48c9-8ff2-f6c98523981e	growth marketing automation	https://www.mywplan.com/	COMMERCIAL	HIGH	{"Core Product",Tier-1}	2026-11-14 09:21:37.421
kw-demo-2	0849b9db-d0a3-48c9-8ff2-f6c98523981e	b2b saas seo analytics	https://www.mywplan.com/	INFORMATIONAL	HIGH	{"Core Product",Tier-1}	2026-11-14 09:21:37.423
kw-demo-3	0849b9db-d0a3-48c9-8ff2-f6c98523981e	autonomous marketing pilot	https://www.mywplan.com/	COMMERCIAL	HIGH	{"Core Product",Tier-1}	2026-11-14 09:21:37.425
kw-demo-4	0849b9db-d0a3-48c9-8ff2-f6c98523981e	content operations platform	https://www.mywplan.com/	TRANSACTIONAL	HIGH	{"Core Product",Tier-1}	2026-11-14 09:21:37.427
kw-demo-5	0849b9db-d0a3-48c9-8ff2-f6c98523981e	enterprise organic search audit	https://www.mywplan.com/	NAVIGATIONAL	HIGH	{"Core Product",Tier-1}	2026-11-14 09:21:37.428
\.


--
-- Data for Name: memberships; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.memberships (id, organization_id, user_id, role, status, created_at, updated_at) FROM stdin;
85d867dd-32bf-4f6d-bc53-8dbb51bdd546	org-growthpilot-demo-01	61598273-2178-4b24-91e8-6a38f0da5a0a	ORG_ADMIN	ACTIVE	2026-11-13 05:12:50.567	2026-11-13 05:12:50.567
\.


--
-- Data for Name: organizations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.organizations (id, name, slug, logo_url, timezone, currency, settings, status, created_at, updated_at) FROM stdin;
org-growthpilot-demo-01	Peocit Technology	acme-digital	https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80	America/New_York	USD	{"enableAi": true, "defaultCrawlDepth": 3}	ACTIVE	2026-11-12 09:39:33.679	2026-11-18 09:48:40.315
6812a468-c31a-40f2-9bf0-8de61c01cd5f	Peocit Technology	test-org-1794477248816	\N	UTC	USD	{}	ACTIVE	2026-11-12 09:54:09.162	2026-11-18 09:48:40.315
c6e981fe-56dc-49ed-8ece-4585134ac4b4	Peocit Technology	unique-slug-1794488003363	\N	UTC	USD	{}	ACTIVE	2026-11-12 12:53:23.364	2026-11-18 09:48:40.315
6cfc4ca9-e28c-4c8d-a789-bed34b50c530	Peocit Technology	unique-slug-1794477249174	\N	UTC	USD	{}	ACTIVE	2026-11-12 09:54:09.176	2026-11-18 09:48:40.315
ee4c3ff8-9144-4567-8d71-b68f2299f5cc	Peocit Technology	org-tenant-b-backlinks	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:24:10.603	2026-11-18 09:48:40.315
794458ff-e3cc-4685-a602-ea184fb8c8ad	Peocit Technology	tenant-b-1794562000829	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:26:40.83	2026-11-18 09:48:40.315
ef441b54-36e5-44c5-ae5a-1cbfd648a64e	Peocit Technology	isolated-cyber-1794477249522	\N	UTC	USD	{}	ACTIVE	2026-11-12 09:54:09.523	2026-11-18 09:48:40.315
422b13d0-5532-44c9-910f-aa489badd8e1	Peocit Technology	test-org-1794478610854	\N	UTC	USD	{}	ACTIVE	2026-11-12 10:16:51.235	2026-11-18 09:48:40.315
58205176-c543-4c7b-8a29-cf282ade32ce	Peocit Technology	unique-slug-1794478611251	\N	UTC	USD	{}	ACTIVE	2026-11-12 10:16:51.252	2026-11-18 09:48:40.315
2daed82d-6cf7-460c-8afd-8f1b8854a922	Peocit Technology	tenant-b-1794562504836	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:35:04.838	2026-11-18 09:48:40.315
77572cd0-a2d8-4044-b4f5-94e7fdc8bf2a	Peocit Technology	org-tenant-b-recs	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:57:28.191	2026-11-18 09:48:40.315
ebec12e3-a13a-4bb5-8874-e86935aaba4e	Peocit Technology	isolated-cyber-1794478611599	\N	UTC	USD	{}	ACTIVE	2026-11-12 10:16:51.599	2026-11-18 09:48:40.315
6e6ce481-d728-4df8-aea2-ee6ff8153a60	Peocit Technology	test-org-1794479488173	\N	UTC	USD	{}	ACTIVE	2026-11-12 10:31:28.518	2026-11-18 09:48:40.315
664c6dbb-7ff6-4630-90b1-1ec963a8929c	Peocit Technology	unique-slug-1794479488532	\N	UTC	USD	{}	ACTIVE	2026-11-12 10:31:28.534	2026-11-18 09:48:40.315
fa564d44-5c7c-47f1-a73c-d085e3cb1469	Peocit Technology	test-org-1794564066309	\N	UTC	USD	{}	ACTIVE	2026-11-13 10:01:06.899	2026-11-18 09:48:40.315
58845cfb-c742-415e-a2d3-61b7b25d5d89	Peocit Technology	unique-slug-1794564066926	\N	UTC	USD	{}	ACTIVE	2026-11-13 10:01:06.928	2026-11-18 09:48:40.315
95bd1011-48f1-4262-bcdc-1fad2b83de86	Peocit Technology	isolated-cyber-1794479488835	\N	UTC	USD	{}	ACTIVE	2026-11-12 10:31:28.837	2026-11-18 09:48:40.315
468c3eb2-f71d-4c5a-8cc0-43da661818e2	Peocit Technology	test-org-1794479529273	\N	UTC	USD	{}	ACTIVE	2026-11-12 10:32:09.617	2026-11-18 09:48:40.315
be733c22-08ee-414a-b511-f1476a32b697	Peocit Technology	unique-slug-1794479529634	\N	UTC	USD	{}	ACTIVE	2026-11-12 10:32:09.635	2026-11-18 09:48:40.315
ab4e2ae1-a334-4cff-83ec-0e2f3c56c2a8	Peocit Technology	isolated-cyber-1794479529919	\N	UTC	USD	{}	ACTIVE	2026-11-12 10:32:09.92	2026-11-18 09:48:40.315
387e03e2-2ca2-4815-8dac-26dc11ebfd08	Peocit Technology	test-org-1794479567826	\N	UTC	USD	{}	ACTIVE	2026-11-12 10:32:48.2	2026-11-18 09:48:40.315
9de51fd6-fb4c-4083-b912-6b3e3979d0b0	Peocit Technology	unique-slug-1794479568212	\N	UTC	USD	{}	ACTIVE	2026-11-12 10:32:48.214	2026-11-18 09:48:40.315
fc794034-6f8f-46d0-8b77-afa703641ea4	Peocit Technology	isolated-cyber-1794564066971	\N	UTC	USD	{}	ACTIVE	2026-11-13 10:01:06.972	2026-11-18 09:48:40.315
1fe0c920-57b2-478c-a98e-efcf5655599f	Peocit Technology	tenant-b-1794564490167	\N	UTC	USD	{}	ACTIVE	2026-11-13 10:08:10.169	2026-11-18 09:48:40.315
a2521ed5-fe5e-4cb4-8dcc-643e951c84b8	Peocit Technology	isolated-cyber-1794479568550	\N	UTC	USD	{}	ACTIVE	2026-11-12 10:32:48.552	2026-11-18 09:48:40.315
d49afefd-6104-43af-9549-9fc39641da2d	Peocit Technology	test-org-1794481736964	\N	UTC	USD	{}	ACTIVE	2026-11-12 11:08:57.424	2026-11-18 09:48:40.315
a0511d1d-1ebc-4c62-82b1-e6cc53b51c6d	Peocit Technology	unique-slug-1794481737436	\N	UTC	USD	{}	ACTIVE	2026-11-12 11:08:57.438	2026-11-18 09:48:40.315
035eac16-63ce-4962-af75-137b03deeabc	Peocit Technology	isolated-cyber-1794564512162	\N	UTC	USD	{}	ACTIVE	2026-11-13 10:08:32.164	2026-11-18 09:48:40.315
098d5b0a-9b39-475b-a884-6c9bc30a4e17	Peocit Technology	tenant-b-1794565139880	\N	UTC	USD	{}	ACTIVE	2026-11-13 10:18:59.881	2026-11-18 09:48:40.315
64baaefb-b3fb-4ea4-9810-e444f576319a	Peocit Technology	isolated-cyber-1794481737484	\N	UTC	USD	{}	ACTIVE	2026-11-12 11:08:57.486	2026-11-18 09:48:40.315
af8c1ebc-be0a-44e2-9684-5fff5687f3b4	Peocit Technology	test-org-1794481792329	\N	UTC	USD	{}	ACTIVE	2026-11-12 11:09:52.631	2026-11-18 09:48:40.315
be992907-1274-4eab-8ea5-5771194c860c	Peocit Technology	unique-slug-1794481792643	\N	UTC	USD	{}	ACTIVE	2026-11-12 11:09:52.644	2026-11-18 09:48:40.315
1a6bdc4b-b7ea-429e-9139-25b28568fe47	Peocit Technology	isolated-cyber-1794481792903	\N	UTC	USD	{}	ACTIVE	2026-11-12 11:09:52.904	2026-11-18 09:48:40.315
ecf40247-5127-4947-9700-2b1ab903180d	Peocit Technology	test-org-1794483277879	\N	UTC	USD	{}	ACTIVE	2026-11-12 11:34:38.184	2026-11-18 09:48:40.315
88354cea-4550-4689-a15e-d3911710dc18	Peocit Technology	unique-slug-1794483278195	\N	UTC	USD	{}	ACTIVE	2026-11-12 11:34:38.197	2026-11-18 09:48:40.315
22a6fe3f-3d1f-48dc-8b76-1fb64ebd2c2d	Peocit Technology	isolated-cyber-1794483278471	\N	UTC	USD	{}	ACTIVE	2026-11-12 11:34:38.472	2026-11-18 09:48:40.315
2082231f-e929-42b1-9335-b4c418bc312b	Peocit Technology	test-org-1794487917660	\N	UTC	USD	{}	ACTIVE	2026-11-12 12:51:58.025	2026-11-18 09:48:40.315
98f758ab-ab0f-4f53-8258-857d11722a6b	Peocit Technology	unique-slug-1794487918035	\N	UTC	USD	{}	ACTIVE	2026-11-12 12:51:58.037	2026-11-18 09:48:40.315
beecf5bc-524d-4b17-a815-3a58909ef28e	Peocit Technology	tenant-b-1794568664676	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:17:44.678	2026-11-18 09:48:40.315
d983ca7b-3167-4ccb-b650-2fac6681249f	Peocit Technology	isolated-cyber-1794487918301	\N	UTC	USD	{}	ACTIVE	2026-11-12 12:51:58.302	2026-11-18 09:48:40.315
31e718ff-6104-4d9d-80a9-2efe829ea287	Peocit Technology	test-org-1794487966296	\N	UTC	USD	{}	ACTIVE	2026-11-12 12:52:46.583	2026-11-18 09:48:40.315
924e2470-c167-4eee-a0c1-7fb3a056d9f3	Peocit Technology	unique-slug-1794487966594	\N	UTC	USD	{}	ACTIVE	2026-11-12 12:52:46.596	2026-11-18 09:48:40.315
fcd5887a-d51c-4a68-9907-7a99b76bd5bb	Peocit Technology	isolated-cyber-1794487966860	\N	UTC	USD	{}	ACTIVE	2026-11-12 12:52:46.861	2026-11-18 09:48:40.315
f3ada2e9-136c-4829-b98f-9ff07d88a0a6	Peocit Technology	test-org-1794488003061	\N	UTC	USD	{}	ACTIVE	2026-11-12 12:53:23.351	2026-11-18 09:48:40.315
d33d4551-c14b-472d-8edf-2df8d787f972	Peocit Technology	test-org-1794569910929	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:38:31.234	2026-11-18 09:48:40.315
b4d4f9ec-bb42-4d10-95ab-44111ffc34b8	Peocit Technology	unique-slug-1794569911249	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:38:31.25	2026-11-18 09:48:40.315
0b126ef2-a4f2-458e-ba8d-e5dd4d0552da	Peocit Technology	isolated-cyber-1794569911489	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:38:31.491	2026-11-18 09:48:40.315
18624d76-3ffc-4c6b-8578-39533157bcd6	Peocit Technology	test-org-1794571482898	\N	UTC	USD	{}	ACTIVE	2026-11-13 12:04:43.216	2026-11-18 09:48:40.315
cb2c3067-dbe7-4f08-a0ea-4e22cd9141ad	Peocit Technology	unique-slug-1794571483228	\N	UTC	USD	{}	ACTIVE	2026-11-13 12:04:43.229	2026-11-18 09:48:40.315
39db678d-62f8-4b48-addc-7dd9af87b593	Peocit Technology	isolated-cyber-1794488003628	\N	UTC	USD	{}	ACTIVE	2026-11-12 12:53:23.629	2026-11-18 09:48:40.315
a794456e-aeda-49bc-9cf8-bb39382b2fb5	Peocit Technology	test-org-1794489298612	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:14:58.898	2026-11-18 09:48:40.315
73d6c1bf-7250-4440-918c-8a51bdccb358	Peocit Technology	unique-slug-1794489298910	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:14:58.911	2026-11-18 09:48:40.315
4c6beff6-9426-412f-8432-fe952e403f49	Peocit Technology	test-org-1794562485259	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:34:45.571	2026-11-18 09:48:40.315
7388a5a1-5c18-4494-a74a-8ce96936dd1b	Peocit Technology	unique-slug-1794562485586	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:34:45.588	2026-11-18 09:48:40.315
c122b2c7-63b3-49c3-9c1c-94f51f8375d7	Peocit Technology	isolated-cyber-1794489299146	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:14:59.147	2026-11-18 09:48:40.315
0dc6e08d-977f-4b86-8b65-254f755ff8a3	Peocit Technology	tenant-b-1794489404843	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:16:44.845	2026-11-18 09:48:40.315
d387a7c5-e890-4083-b504-52b056756fac	Peocit Technology	tenant-b-1794489432838	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:17:12.84	2026-11-18 09:48:40.315
2adeebea-d4bf-4261-9963-aa5373b915fe	Peocit Technology	tenant-b-1794489478743	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:17:58.744	2026-11-18 09:48:40.315
63224157-a7cd-43f2-8ef4-14686d2bdc79	Peocit Technology	test-org-1794489678019	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:21:18.375	2026-11-18 09:48:40.315
56c172e9-1fcf-456d-a1e3-a80751a82415	Peocit Technology	unique-slug-1794489678387	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:21:18.388	2026-11-18 09:48:40.315
0c4eab0f-cbf8-4083-8496-0aa46a0381ab	Peocit Technology	tenant-b-1794489678636	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:21:18.637	2026-11-18 09:48:40.315
556a7ca3-054d-4b23-b804-b15f444ddcbd	Peocit Technology	isolated-cyber-1794489678666	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:21:18.667	2026-11-18 09:48:40.315
a141f16d-4540-4063-91fd-d9fe34355306	Peocit Technology	tenant-b-1794489708124	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:21:48.125	2026-11-18 09:48:40.315
96bba7df-bb90-42bd-8eb4-585a313b5db4	Peocit Technology	test-org-1794491914674	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:58:35.674	2026-11-18 09:48:40.315
98204e36-ba5e-485a-8eb8-9d913f6e1064	Peocit Technology	unique-slug-1794491915700	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:58:35.702	2026-11-18 09:48:40.315
21862540-4bae-40b3-9d53-50a54303e1ee	Peocit Technology	isolated-cyber-1794491916388	\N	UTC	USD	{}	ACTIVE	2026-11-12 13:58:36.39	2026-11-18 09:48:40.315
098b6dca-f764-498b-b400-9f7762114726	Peocit Technology	tenant-b-1794492001477	\N	UTC	USD	{}	ACTIVE	2026-11-12 14:00:01.478	2026-11-18 09:48:40.315
4675a24d-e266-4d4a-889a-309a282d1e03	Peocit Technology	test-org-1794546606740	\N	UTC	USD	{}	ACTIVE	2026-11-13 05:10:07.044	2026-11-18 09:48:40.315
04406276-f082-48e8-9967-4d7c5a61382f	Peocit Technology	unique-slug-1794546607057	\N	UTC	USD	{}	ACTIVE	2026-11-13 05:10:07.058	2026-11-18 09:48:40.315
fa29748c-4e5c-44fd-a3c6-47b0d7e1a9f3	Peocit Technology	isolated-cyber-1794546607323	\N	UTC	USD	{}	ACTIVE	2026-11-13 05:10:07.324	2026-11-18 09:48:40.315
4f82700c-5d0b-4220-88f7-ad6c326d9e63	Peocit Technology	test-org-1794549450309	\N	UTC	USD	{}	ACTIVE	2026-11-13 05:57:30.613	2026-11-18 09:48:40.315
5741716d-1673-403d-9371-20d05ad31322	Peocit Technology	unique-slug-1794549450625	\N	UTC	USD	{}	ACTIVE	2026-11-13 05:57:30.627	2026-11-18 09:48:40.315
b86e9379-8992-4f74-8e40-695f38e790f0	Peocit Technology	isolated-cyber-1794549450887	\N	UTC	USD	{}	ACTIVE	2026-11-13 05:57:30.889	2026-11-18 09:48:40.315
1f547163-057e-414f-aa8a-438b97abb54d	Peocit Technology	tenant-b-1794549499985	\N	UTC	USD	{}	ACTIVE	2026-11-13 05:58:19.987	2026-11-18 09:48:40.315
12be5853-fe3d-4159-a741-6676336420a5	Peocit Technology	tenant-b-1794550308793	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:11:48.795	2026-11-18 09:48:40.315
13e1fc42-c0ae-4b20-a1b2-2d81a9f5958d	Peocit Technology	comp-1794550403968	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:13:24.003	2026-11-18 09:48:40.315
fe08e21a-3a67-4296-abc6-7694dcf6a242	Peocit Technology	comp-1794550429461	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:13:49.495	2026-11-18 09:48:40.315
d019c819-6fe9-4c9d-b9e6-478949bd6f97	Peocit Technology	test-org-1794550440716	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:14:01.015	2026-11-18 09:48:40.315
994eb3fc-9456-404f-8848-40310766eeca	Peocit Technology	unique-slug-1794550441026	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:14:01.028	2026-11-18 09:48:40.315
d9a4457e-abe8-4c32-a9b8-d97b9fae4de1	Peocit Technology	isolated-cyber-1794550441265	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:14:01.266	2026-11-18 09:48:40.315
bf346379-4baa-4fa5-a2cb-6b7878cbe8db	Peocit Technology	tenant-b-1794550463268	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:14:23.269	2026-11-18 09:48:40.315
60a5c25f-04b6-4ebe-b48e-06ab0947991b	Peocit Technology	comp-1794550477629	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:14:37.661	2026-11-18 09:48:40.315
1d2fb2c2-36ac-4bce-8300-5af72f3addd8	Peocit Technology	test-org-1794551033779	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:23:54.081	2026-11-18 09:48:40.315
d53fd1da-6067-4d22-a42d-dce02b97bac2	Peocit Technology	unique-slug-1794551034092	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:23:54.094	2026-11-18 09:48:40.315
09cc6c75-ac5b-4d16-93d9-13e31b7ec56f	Peocit Technology	isolated-cyber-1794551034340	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:23:54.342	2026-11-18 09:48:40.315
edc3ef9b-01e4-4124-89c1-0937abd5c828	Peocit Technology	tenant-b-1794551058091	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:24:18.092	2026-11-18 09:48:40.315
d555c4a7-1968-4bed-a2dc-93a1782e0bea	Peocit Technology	comp-1794551069349	\N	UTC	USD	{}	ACTIVE	2026-11-13 06:24:29.381	2026-11-18 09:48:40.315
9f9e10a8-229f-468b-8c9f-8febffba47ba	Peocit Technology	test-org-1794553744739	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:09:05.161	2026-11-18 09:48:40.315
f34b4f9e-e414-4123-9911-e0b1ce97cb30	Peocit Technology	unique-slug-1794553745172	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:09:05.174	2026-11-18 09:48:40.315
27a0351f-ce01-4a47-a7b3-6bb8432984bc	Peocit Technology	isolated-cyber-1794553745220	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:09:05.221	2026-11-18 09:48:40.315
318b954f-59ae-4d8f-8aa0-f41bd0071080	Peocit Technology	tenant-b-1794553775864	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:09:35.865	2026-11-18 09:48:40.315
b47ae7e6-32f0-4c23-9efd-d7485417c131	Peocit Technology	test-org-1794553783515	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:09:43.827	2026-11-18 09:48:40.315
9fe86cb8-e7bc-4202-ac03-dc01f8589b4a	Peocit Technology	unique-slug-1794553783841	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:09:43.842	2026-11-18 09:48:40.315
5a6e73d3-d2d8-44c4-aa4b-45e046692e7f	Peocit Technology	isolated-cyber-1794553784100	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:09:44.101	2026-11-18 09:48:40.315
ed00b976-280a-40b7-927c-7cb4984a0f0d	Peocit Technology	test-org-1794554858975	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:27:39.28	2026-11-18 09:48:40.315
3f8b0314-408a-4a51-9462-41dc5715d893	Peocit Technology	unique-slug-1794554859293	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:27:39.295	2026-11-18 09:48:40.315
7140ab93-1b32-40ea-b7e9-a729a098652d	Peocit Technology	isolated-cyber-1794554859539	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:27:39.541	2026-11-18 09:48:40.315
8ddc723f-61d8-4fc9-9755-5600a868dcee	Peocit Technology	tenant-b-1794554874362	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:27:54.363	2026-11-18 09:48:40.315
42ca1fc1-daea-43ee-ad9a-4a7b17782bc0	Peocit Technology	test-org-1794555200197	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:33:20.493	2026-11-18 09:48:40.315
05a7ab68-7984-4d9a-8c50-b136de765ba6	Peocit Technology	unique-slug-1794555200504	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:33:20.506	2026-11-18 09:48:40.315
f8242a61-d198-4414-ae17-8c4e98fdb758	Peocit Technology	test-org-1794561964709	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:26:05.124	2026-11-18 09:48:40.315
04956425-e2cd-42e6-92c3-c36e8a5fea22	Peocit Technology	unique-slug-1794561965137	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:26:05.139	2026-11-18 09:48:40.315
3fb66ce5-344f-4370-8d3b-d5d6aeb30518	Peocit Technology	isolated-cyber-1794555200737	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:33:20.739	2026-11-18 09:48:40.315
28a1ead7-6bc8-46d0-be94-c21aeb4a21fa	Peocit Technology	tenant-b-1794555214684	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:33:34.685	2026-11-18 09:48:40.315
71eb7950-5229-40ae-8fd6-b3f514a195b5	Peocit Technology	isolated-cyber-1794561965186	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:26:05.187	2026-11-18 09:48:40.315
1bf51f18-5bc8-4898-9de6-027ffbc89d9c	Peocit Technology	isolated-cyber-1794562485851	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:34:45.852	2026-11-18 09:48:40.315
afa69125-fbf8-4724-a945-dde3fc056b94	Peocit Technology	tenant-b-1794556506608	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:55:06.609	2026-11-18 09:48:40.315
7bb5a7dc-ab15-4055-bfb9-e5cb37042d09	Peocit Technology	test-org-1794556513598	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:55:13.992	2026-11-18 09:48:40.315
e5eb4017-b75f-4ba1-bb00-e86da70e0829	Peocit Technology	unique-slug-1794556514006	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:55:14.007	2026-11-18 09:48:40.315
7293a4a1-ee4f-45ed-ad0c-544e077cd262	Peocit Technology	isolated-cyber-1794556514049	\N	UTC	USD	{}	ACTIVE	2026-11-13 07:55:14.05	2026-11-18 09:48:40.315
ee2eaac5-d987-42b5-97d5-b0b2062d4e51	Peocit Technology	test-org-1794561801099	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:23:21.407	2026-11-18 09:48:40.315
f96ad411-f93e-48f2-b625-baf10476ae75	Peocit Technology	unique-slug-1794561801418	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:23:21.419	2026-11-18 09:48:40.315
7d9454a9-c2d2-4323-bb9a-5d1edaa631df	Peocit Technology	isolated-cyber-1794561801668	\N	UTC	USD	{}	ACTIVE	2026-11-13 09:23:21.669	2026-11-18 09:48:40.315
3c881021-631a-4e61-b5f5-74a806b56ad8	Peocit Technology	test-org-1794564511509	\N	UTC	USD	{}	ACTIVE	2026-11-13 10:08:31.829	2026-11-18 09:48:40.315
f0b34c1a-0a82-4b86-9594-27af65d5828f	Peocit Technology	unique-slug-1794564511851	\N	UTC	USD	{}	ACTIVE	2026-11-13 10:08:31.854	2026-11-18 09:48:40.315
e6f1afe2-ddf6-4778-bed1-0c95883c5db7	Peocit Technology	test-org-1794565119013	\N	UTC	USD	{}	ACTIVE	2026-11-13 10:18:39.33	2026-11-18 09:48:40.315
0bfab983-b4ea-4484-b7b6-cfbcaab5b5f5	Peocit Technology	unique-slug-1794565119342	\N	UTC	USD	{}	ACTIVE	2026-11-13 10:18:39.343	2026-11-18 09:48:40.315
07ef765c-a49d-405f-9755-5b346e46c3be	Peocit Technology	isolated-cyber-1794565119622	\N	UTC	USD	{}	ACTIVE	2026-11-13 10:18:39.623	2026-11-18 09:48:40.315
d28b2bd5-a4c8-4b98-b1c9-03b12596eae4	Peocit Technology	test-org-1794568634839	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:17:15.137	2026-11-18 09:48:40.315
45a362c1-14e0-48ce-b76c-fe2766d17f6c	Peocit Technology	unique-slug-1794568635153	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:17:15.155	2026-11-18 09:48:40.315
239de1b5-d149-46b5-a59c-5c2725ec4cdf	Peocit Technology	isolated-cyber-1794568635421	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:17:15.423	2026-11-18 09:48:40.315
5284f257-e33b-49e0-b98b-23d2a173b020	Peocit Technology	test-org-1794569475490	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:31:16.081	2026-11-18 09:48:40.315
ed03da9e-e339-46d9-921d-a62bf2b98a38	Peocit Technology	unique-slug-1794569476094	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:31:16.096	2026-11-18 09:48:40.315
3b05b527-e9ce-4c56-9365-f338f57570b3	Peocit Technology	isolated-cyber-1794569476371	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:31:16.373	2026-11-18 09:48:40.315
d52adb5b-903c-420a-93b7-4711f463177c	Peocit Technology	test-org-1794570064641	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:41:05.006	2026-11-18 09:48:40.315
f7aa265a-7012-443b-aa80-ed5f4edfb5b6	Peocit Technology	unique-slug-1794570065020	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:41:05.022	2026-11-18 09:48:40.315
d8a3f8b3-8916-4261-a352-2ea3f55bb405	Peocit Technology	isolated-cyber-1794570065313	\N	UTC	USD	{}	ACTIVE	2026-11-13 11:41:05.315	2026-11-18 09:48:40.315
8c604f0c-6ec7-4ae4-abff-f88360445384	Peocit Technology	isolated-cyber-1794571483504	\N	UTC	USD	{}	ACTIVE	2026-11-13 12:04:43.505	2026-11-18 09:48:40.315
f005de82-f946-4326-aab0-439097562c6a	Peocit Technology	tenant-b-1794571506233	\N	UTC	USD	{}	ACTIVE	2026-11-13 12:05:06.235	2026-11-18 09:48:40.315
409aaa0e-216e-4123-8b22-56d0264c0b33	Peocit Technology	tenant-b-1794571544338	\N	UTC	USD	{}	ACTIVE	2026-11-13 12:05:44.339	2026-11-18 09:48:40.315
d161646a-ca1b-4be3-9a6f-81ab9771f5de	Peocit Technology	test-org-1794574545084	\N	UTC	USD	{}	ACTIVE	2026-11-13 12:55:45.534	2026-11-18 09:48:40.315
c0dd1c35-15d4-42cf-8245-385b9bb1f9d4	Peocit Technology	unique-slug-1794574545556	\N	UTC	USD	{}	ACTIVE	2026-11-13 12:55:45.559	2026-11-18 09:48:40.315
71ab4b8a-510b-4ac3-ba24-eda60ee9e532	Peocit Technology	isolated-cyber-1794574545618	\N	UTC	USD	{}	ACTIVE	2026-11-13 12:55:45.619	2026-11-18 09:48:40.315
1d34cfc3-8903-473f-9919-9e6f90629001	Peocit Technology	test-org-1794574568271	\N	UTC	USD	{}	ACTIVE	2026-11-13 12:56:08.589	2026-11-18 09:48:40.315
b34c47c7-c152-4dd4-badc-e562e890269d	Peocit Technology	unique-slug-1794574568601	\N	UTC	USD	{}	ACTIVE	2026-11-13 12:56:08.602	2026-11-18 09:48:40.315
7c62a381-ecb4-486b-b06e-5a12b90669e6	Peocit Technology	isolated-cyber-1794574568856	\N	UTC	USD	{}	ACTIVE	2026-11-13 12:56:08.857	2026-11-18 09:48:40.315
f2ff7b6c-9504-4ccd-952d-2a87ee3cf3fc	Peocit Technology	tenant-b-1794574621343	\N	UTC	USD	{}	ACTIVE	2026-11-13 12:57:01.345	2026-11-18 09:48:40.315
39067caf-0c7f-4030-b3b0-448b02594ea0	Peocit Technology	test-org-1794577103724	\N	UTC	USD	{}	ACTIVE	2026-11-13 13:38:24.295	2026-11-18 09:48:40.315
7a2155dc-6202-445f-9423-b17bd0a30a55	Peocit Technology	unique-slug-1794577104331	\N	UTC	USD	{}	ACTIVE	2026-11-13 13:38:24.333	2026-11-18 09:48:40.315
c5860afc-fcce-492e-8653-629a4348b722	Peocit Technology	isolated-cyber-1794577104405	\N	UTC	USD	{}	ACTIVE	2026-11-13 13:38:24.407	2026-11-18 09:48:40.315
e25ce8d3-236d-4a9d-923f-87164e1c661d	Peocit Technology	tenant-b-1794577151029	\N	UTC	USD	{}	ACTIVE	2026-11-13 13:39:11.03	2026-11-18 09:48:40.315
f3ab0521-b73f-4cb9-aa63-ed162e7f6c5d	Peocit Technology	test-org-1794577166001	\N	UTC	USD	{}	ACTIVE	2026-11-13 13:39:26.4	2026-11-18 09:48:40.315
cdf1cb5c-d687-45da-9d4f-b898f2f85a09	Peocit Technology	unique-slug-1794577166420	\N	UTC	USD	{}	ACTIVE	2026-11-13 13:39:26.423	2026-11-18 09:48:40.315
2dc25c0f-05e5-472c-ab16-39daa605830c	Peocit Technology	isolated-cyber-1794577166797	\N	UTC	USD	{}	ACTIVE	2026-11-13 13:39:26.799	2026-11-18 09:48:40.315
\.


--
-- Data for Name: outreach_prospects; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.outreach_prospects (id, website_id, domain, contact_name, contact_email, stage, owner_id, next_action_date, notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: recommendations; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.recommendations (id, organization_id, website_id, type, impact_hypothesis, effort, confidence, evidence, suggested_action, status, owner_id, created_at, title, category, dismissed_reason, decision_date, accepted_task_id, deduplication_key, updated_at) FROM stdin;
6c18f529-f637-4dbb-ad38-22bd8d1c40da	org-growthpilot-demo-01	b0a77ccf-bd3b-4138-b450-f979eb836e04	KEYWORD_OPPORTUNITY	Casting Call India (castingcall.in) holds high market overlap (92%). Vulnerabilities: Outdated UI/UX; Limited social‑media integration for talent showcases; Slow page load times on mobile	MEDIUM	0.95	{"source": "COMPETITOR_INTELLIGENCE", "gapPoints": {"vulnerabilities": ["Outdated UI/UX", "Limited social‑media integration for talent showcases", "Slow page load times on mobile"], "untappedOpportunities": ["Live virtual audition streaming", "AI‑driven role‑matching recommendations"], "missingFeaturesOrContent": ["Comprehensive industry salary guide", "Regional‑language audition filters"]}, "whatTheyUse": {"conversionHooks": ["Free talent registration", "Featured casting director listings", "Instant audition alert subscription"], "marketingAndSeo": ["Keyword‑optimized blog on audition tips", "YouTube tutorial series", "Local SEO for city‑specific casting calls"], "techAndFeatures": ["Searchable audition database", "Talent profile builder", "Mobile app with push alerts", "Email notification system"]}, "competitorName": "Casting Call India", "competitorDomain": "castingcall.in", "opportunityScore": 0.92, "targetContentIdea": {"title": "The Ultimate Comparison: BookMyAudition vs Casting Call India – Which Platform Gets You Auditioned Faster?", "contentFormat": "Comparison Hub & In-Depth Guide", "targetKeyword": "BookMyAudition vs Casting Call India"}}	1. Develop and launch an AI‑powered audition recommendation engine that matches talent profiles to suitable roles. 2. Release a multilingual mobile app with real‑time push notifications for new auditions. 3. Produce a weekly SEO‑optimized video series featuring interviews with top casting directors and audition success stories.	PENDING	\N	2026-11-18 08:46:53.22	Launch AI Recommendation Feature	CONTENT_GAP	\N	\N	\N	7b95c95d0d2f4b0874a1f79402fca4ea8bb875acc0ebbc0cf4e5335bdbbe79fe	2026-11-18 08:46:53.22
rec-demo-02	org-growthpilot-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	CONTENT_GAP	Capturing uncontested commercial search intent will yield an estimated 4,200 monthly high-intent organic visitors within 30 days.	MEDIUM	0.91	{}	Generate AI draft outline in Studio and assign to editorial review board.	PENDING	\N	2026-11-14 09:22:31.706	Publish Comprehensive Article on "FinOps Multi-Cloud Egress"	CONTENT_GAP	\N	\N	\N	\N	2026-11-14 09:22:31.706
rec-demo-01	org-growthpilot-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	SEO_IMPROVEMENT	Eliminating layout shift (CLS 0.28 -> 0.04) and preloading web fonts will improve mobile conversion by ~18%.	LOW	0.95	{}	Apply explicit height dimensions to pricing cards and utilize font-display: swap in CSS root.	DISMISSED	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-14 09:22:31.701	Optimize Core Web Vitals on Pricing Tier Matrix	TECHNICAL_SEO	Dismissed by user	2026-11-14 09:53:24.751	\N	\N	2026-11-14 09:53:24.752
8c8968bc-3f1b-4621-896e-da561ea59db9	org-growthpilot-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	SEO_IMPROVEMENT	Reclaiming the lost dofollow backlink from dev.to will restore lost referral traffic and strengthen authority signals within 14-21 days.	MEDIUM	0.90	{"source": "BACKLINK_RECOVERY", "metrics": {"healthScore": 95, "totalIssues": 8, "dofollowRatio": 80, "lostBacklinksCount": 1}, "severity": "HIGH", "citedUrls": ["https://www.mywplan.com/blog"], "sampleUrls": ["https://www.mywplan.com/blog"], "backlinkIds": ["bl-demo-05"], "generatedAt": "2026-11-14T09:53:28.421Z", "seoIssueIds": [], "citedEntityIds": ["bl-demo-05"], "generationMethod": "AI_GENERATED", "diagnosticSummary": "A high-authority dofollow referral link from dev.to to the blog was confirmed lost."}	Audit dev.to referring content, contact the content author to re-link to https://www.mywplan.com/blog, and ensure appropriate server redirects exist if the blog URI structure changed.	PENDING	\N	2026-11-14 09:53:28.445	Reclaim Lost Dofollow Backlink from Dev.to Targeting Blog	BACKLINK_RECOVERY	\N	\N	\N	2104f95e6d32ba4f6776a762d2f4f246b2b33ca8363ae26a978e561abfa5cc39	2026-11-14 09:53:28.445
2d6ed214-32ef-42b5-8842-d99a660b6f3e	org-growthpilot-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	SEO_IMPROVEMENT	Eliminating the 4XX response will recover lost link equity and prevent crawl budget degradation within 14 days.	LOW	0.89	{"source": "TECHNICAL_SEO", "metrics": {"healthScore": 95, "totalIssues": 8, "dofollowRatio": 80, "lostBacklinksCount": 1}, "severity": "CRITICAL", "citedUrls": ["https://www.mywplan.com/resources/legacy-whitepaper"], "sampleUrls": ["https://www.mywplan.com/resources/legacy-whitepaper"], "backlinkIds": [], "generatedAt": "2026-11-14T09:53:28.420Z", "seoIssueIds": ["issue-demo-01"], "citedEntityIds": ["issue-demo-01"], "generationMethod": "AI_GENERATED", "diagnosticSummary": "Critical 4XX broken link issue detected on resources page leading to dead end for search crawlers and users."}	Inspect the 404 URL and implement a 301 permanent redirect from https://www.mywplan.com/resources/legacy-whitepaper to the relevant active resources hub page or update internal links.	PENDING	\N	2026-11-14 09:53:28.427	Resolve 4XX Broken Link Error on Legacy Whitepaper URL	TECHNICAL_SEO	\N	\N	\N	74174c50082e08b1525dcbc09d228fb69b0f98f7df51900bb2de1b84436d6a17	2026-11-14 09:53:28.427
584af6f2-870b-411c-8eca-9a44f4d93829	org-growthpilot-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	SEO_IMPROVEMENT	Inserting semantic H1 headings incorporating target keywords will enhance contextual relevance and increase rankings for high-priority terms within 14-30 days.	LOW	0.86	{"source": "TECHNICAL_SEO", "metrics": {"healthScore": 95, "totalIssues": 8, "dofollowRatio": 80, "lostBacklinksCount": 1}, "severity": "HIGH", "citedUrls": ["https://www.mywplan.com/", "https://www.mywplan.com/features/analytics-studio"], "sampleUrls": ["https://www.mywplan.com/", "https://www.mywplan.com/features/analytics-studio"], "backlinkIds": [], "generatedAt": "2026-11-14T09:53:28.421Z", "seoIssueIds": ["issue-demo-02", "d64da589-aa27-44ca-81f9-4048d43a4fe2"], "citedEntityIds": ["issue-demo-02", "d64da589-aa27-44ca-81f9-4048d43a4fe2"], "generationMethod": "AI_GENERATED", "diagnosticSummary": "Core high-value pages lack primary H1 heading tags, hindering on-page semantic keyword optimization."}	Implement a single semantic <h1> tag containing target keywords on both https://www.mywplan.com/ (e.g., 'Growth Marketing Automation') and https://www.mywplan.com/features/analytics-studio (e.g., 'B2B SaaS SEO Analytics Studio').	PENDING	\N	2026-11-14 09:53:28.441	Add Missing H1 Elements to Homepage and Analytics Studio Landing Page	TECHNICAL_SEO	\N	\N	\N	68fa014fb54b5bba717760644012d2fec796eef3979428c562afb058318e1118	2026-11-14 09:53:28.441
6c89be90-f81b-4dff-a0a6-bcb762d11ef0	org-growthpilot-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	KEYWORD_OPPORTUNITY	Aligning high-priority commercial and transactional keywords with conversion-focused landing pages is projected to drive a 20% increase in organic qualified leads within 30-45 days.	MEDIUM	0.82	{"source": "CONTENT_GAP", "metrics": {"healthScore": 95, "totalIssues": 8, "dofollowRatio": 80, "lostBacklinksCount": 1}, "severity": "MEDIUM", "citedUrls": ["https://www.mywplan.com/", "https://www.mywplan.com/features/analytics-studio"], "sampleUrls": ["https://www.mywplan.com/", "https://www.mywplan.com/features/analytics-studio"], "backlinkIds": [], "generatedAt": "2026-11-14T09:53:28.421Z", "seoIssueIds": ["kw-demo-1", "kw-demo-2", "kw-demo-3", "kw-demo-4", "kw-demo-5"], "citedEntityIds": ["kw-demo-1", "kw-demo-2", "kw-demo-3", "kw-demo-4", "kw-demo-5"], "generationMethod": "AI_GENERATED", "diagnosticSummary": "Target high-priority commercial and transactional keywords require structured mapping and integration across landing pages."}	Map and integrate high-priority target terms ('growth marketing automation', 'autonomous marketing pilot', 'content operations platform') into page titles, meta descriptions, content subheadings, and conversion copy across core features and homepage.	PENDING	\N	2026-11-14 09:53:28.45	Optimize High-Intent Pages for Target Commercial & Transactional Keywords	CONTENT_GAP	\N	\N	\N	68331c02c4e62ab583d5931485125981af2d829940c7538e6e76f368dd6a9d6c	2026-11-14 09:53:28.45
687c4ef3-e8bf-43c6-8ad5-877e14a5c530	org-growthpilot-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	SEO_IMPROVEMENT	Adding a targeted H1 tag to the root URL will establish clear semantic hierarchy for web crawlers, improving indexation and relevance for primary brand terms within 14-30 days.	LOW	0.82	{"source": "TECHNICAL_SEO", "metrics": {"healthScore": 95, "totalIssues": 4, "dofollowRatio": 0, "lostBacklinksCount": 0}, "severity": "HIGH", "citedUrls": ["https://www.mywplan.com/"], "sampleUrls": ["https://www.mywplan.com/"], "backlinkIds": [], "generatedAt": "2026-11-14T07:20:16.148Z", "seoIssueIds": ["d64da589-aa27-44ca-81f9-4048d43a4fe2"], "citedEntityIds": ["d64da589-aa27-44ca-81f9-4048d43a4fe2"], "generationMethod": "AI_GENERATED", "diagnosticSummary": "The target URL is currently missing a foundational H1 heading, which impairs semantic document structure."}	Access the template for https://www.mywplan.com/ and insert a single, contextually relevant H1 tag containing the primary value proposition or brand keywords.	ACCEPTED	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-14 07:20:16.154	Implement H1 Tag on Homepage	TECHNICAL_SEO	\N	2026-11-14 07:20:27.099	4f6fad78-9473-49cb-af84-775cac1c8947	38d4addeaa92fea3714e4a6df2d605319cdbe0ba98bf05be6ac36293f6d2a39e	2026-11-14 07:20:27.101
\.


--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.refresh_tokens (id, user_id, token_hash, family, is_revoked, expires_at, created_at) FROM stdin;
30f11313-8580-42d8-9093-9d61271c8d4a	61598273-2178-4b24-91e8-6a38f0da5a0a	b31d92517738df615d3f3cc8bdd1ea3cca5b0bc2c9edcc9600c11faf60103c8a	bcf6a9fa-f1ba-4723-bb5b-fa2d5f9fbf09	f	2026-11-25 09:09:07.558	2026-11-18 09:09:07.561
85e5fd07-48e6-414f-a129-3a7adcb61892	61598273-2178-4b24-91e8-6a38f0da5a0a	7d1b24921889d83f29c9d8878b6f6109d1310c541282f42c5feb6408ad782f3e	5b472c0f-1606-44d6-9a9e-c57c5624783c	f	2026-11-21 05:13:55.538	2026-11-14 05:13:55.539
9959e3e6-5d2b-40f5-9eea-ff31d2929ab7	61598273-2178-4b24-91e8-6a38f0da5a0a	0b39cab90f4ca0eb656dbe500653a0940a291b71933e094b27fe48987914514c	3c7118c4-eda6-4c7e-b8d4-57c3e22e6449	t	2026-11-25 09:15:11.951	2026-11-18 09:15:11.953
219e6f6c-3129-45da-b78b-03f9956d3d64	61598273-2178-4b24-91e8-6a38f0da5a0a	abc3619bf93d303279024b6ffbc1541a666da381e709e078b41e12a60e3a779f	f829da84-67c9-4887-a7c6-84b0dc96675d	f	2026-11-25 09:18:04.212	2026-11-18 09:18:04.213
b746923e-889f-4100-965c-e72e9a1d16bb	61598273-2178-4b24-91e8-6a38f0da5a0a	f066ee5690347aa3512ba0fc6e436faef5041e08ff1e0996dce4c0e2ec7d6ba8	4cedd3f1-0280-4983-b985-e5f512541b24	t	2026-11-25 09:26:29.985	2026-11-18 09:26:29.986
f4053a4e-5e4c-406d-af45-98f63c7a8655	61598273-2178-4b24-91e8-6a38f0da5a0a	90775a9335addc80738df9772f590847c292f4bf8ad40d587473af03f09cc492	5e13ebcb-f10c-4629-9191-2ef8baea725a	t	2026-11-21 10:36:48.182	2026-11-14 10:36:48.183
05b18e3c-e62e-489d-b218-78465c6c09f1	61598273-2178-4b24-91e8-6a38f0da5a0a	73417dd82c00b300158c94753d0a588988b6c1f28ffc31a982801e84a105e6c6	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:39:30.977	2026-11-13 11:39:30.978
aae5f0fa-35b5-44e6-b880-a1613270b18c	61598273-2178-4b24-91e8-6a38f0da5a0a	1e5731f3c2e7d111c14902023f94b80a54b938c822864e4dd7377a4d6f894953	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:39:31.183	2026-11-13 11:39:31.184
c0c3edb6-71fc-417b-8531-a130847f10c8	61598273-2178-4b24-91e8-6a38f0da5a0a	6c4db3d6b976c494c5dfc64b69a285da4242f6747700bc38f923d12fe9c94001	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:39:31.39	2026-11-13 11:39:31.391
6731844d-e1fe-41c0-9c3d-1c0827d7e45a	61598273-2178-4b24-91e8-6a38f0da5a0a	feac8cbcd038a0bac55574ba5c951a64fae66614e36959b48f13dc25390f276f	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:51.917	2026-11-13 11:36:51.918
724d95b0-a926-4ca5-be94-88bf2dfca5e7	61598273-2178-4b24-91e8-6a38f0da5a0a	89665c40fddbe93df9545f1c14ff51f942cab11366190664ef2e529d63ce702c	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:16:31.56	2026-11-14 07:16:31.561
6a9aa31c-88ff-43cf-90fc-4654e6eda8aa	61598273-2178-4b24-91e8-6a38f0da5a0a	b9cc34e12372dbfca159b7c0bc9de32b7e8d3b0a88e93c07a7d039f56f4cf94b	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:17:27.649	2026-11-14 07:17:27.65
03f4a614-484b-4ba9-968d-7cbeba097a30	61598273-2178-4b24-91e8-6a38f0da5a0a	553e9d91ef9ac92e64890e857afb6389e2ac134acd0fcc9119aeb73341b8258d	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:17:52.542	2026-11-14 07:17:52.544
db8a4ecf-cebd-4e2e-87d6-eb0a3ca584e8	61598273-2178-4b24-91e8-6a38f0da5a0a	42c481afdd681cb0ed4d7216e19faa82f1d098bab715dc6dee6b8d409ab32437	db95e209-3c39-49f3-bb30-aaef02903ee0	f	2026-11-21 09:22:13.366	2026-11-14 09:22:13.367
a88de72a-d627-4afa-801e-ce950c1a8f03	61598273-2178-4b24-91e8-6a38f0da5a0a	b77e7eaedf2a1baecf0abf2e2dc650dbf56a419060bf05c99a802a36cda000b5	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-21 11:44:01.256	2026-11-14 11:44:01.258
096c4770-89ff-41be-a86a-0a4a66ffee85	61598273-2178-4b24-91e8-6a38f0da5a0a	d12798a4d4cff4f0de4d05e11bf9e5f6bb8a4f0294c172d4ea90872f10658a49	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-21 12:21:46.456	2026-11-14 12:21:46.457
b5c9e0c2-8c97-4d63-ba32-e4b3a2fefc24	61598273-2178-4b24-91e8-6a38f0da5a0a	dba1ee03a5b09891fcb0b563a5e42212349e7fb4a751375c9df5e94062ef1898	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-23 05:06:12.553	2026-11-16 05:06:12.554
253f95c4-6a84-48e1-8b85-f828ecc22a3e	61598273-2178-4b24-91e8-6a38f0da5a0a	497ca7081920581a4db654bf7c7e180cf86be4a07fc8bc09e93bea2fd3ca159e	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-23 05:49:28.273	2026-11-16 05:49:28.274
d3cc68e7-6b04-4c85-b3d5-e6fc61e5373f	61598273-2178-4b24-91e8-6a38f0da5a0a	e6fac2d7897c794a762587bb0e30b1d39deb297cc6d4e17ff9332c18b8eaaec0	cc3ebc8c-68b6-40c3-80a3-333f11bcbee0	f	2026-11-25 09:33:45.808	2026-11-18 09:33:45.81
03c39e97-4aab-4202-909f-5bf3f57cba12	61598273-2178-4b24-91e8-6a38f0da5a0a	fc90d345e154651814788bb6cba9e4ecd354c90c9168bf4b72d0e8687b1b7194	417fbb84-670f-4142-a115-52c65b3cc29b	f	2026-11-21 06:48:39.106	2026-11-14 06:48:39.108
e9d1e430-2a01-41b3-86ad-55609b143777	61598273-2178-4b24-91e8-6a38f0da5a0a	1ff82ce9e180da6d8e6fca05d2c295be18f7ed5709e2450b65f3addbc6a6af5a	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:18:32.103	2026-11-14 07:18:32.104
46856cad-a6c7-4c4e-9584-b0d1ddff20f9	61598273-2178-4b24-91e8-6a38f0da5a0a	fb561110efbb2fb61cbe7aac3e9bb6728968d1cdb7126b4b18c17a8d34bdeb65	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:19:25.382	2026-11-14 07:19:25.384
150f45e2-d1ac-4446-b5cc-69b89d779585	61598273-2178-4b24-91e8-6a38f0da5a0a	ada9498035fe7e7e59d00564315fb5684468c3b47a5f03dc6d46ba1c73f59cae	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:21:14.428	2026-11-14 07:21:14.43
d3e5dc1f-6ede-41a0-823f-a2cc18f86475	61598273-2178-4b24-91e8-6a38f0da5a0a	988d13a8b33ea346b2271a9caa4eebcd0bde14ed0a0c2bd8f5f141e0a851cb21	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-21 11:52:37.515	2026-11-14 11:52:37.517
9cb57e46-2049-42fe-a856-87d65131f488	61598273-2178-4b24-91e8-6a38f0da5a0a	c50381683264f5eb35e5b28169b716b3b94fca0bcb980dfa570ac49a8b7f4bbb	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-21 12:33:19.198	2026-11-14 12:33:19.201
627018e2-6445-4798-ae1d-bc7381d02b93	61598273-2178-4b24-91e8-6a38f0da5a0a	5ac423a3534d9743e53876c9aa8c4c3a658c39fbcff75aa6c8c458aefa5cc9a8	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-23 05:08:41.62	2026-11-16 05:08:41.622
febe80e1-cc9c-4b4e-87b8-fd031cf6daaf	61598273-2178-4b24-91e8-6a38f0da5a0a	a6bf93837a81f79555f9387d764ef3e10ca0e3d148c075b94a477f49f90b80e2	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-23 05:49:38.335	2026-11-16 05:49:38.336
2521bcca-e8f1-4ae4-9983-502068dc92ec	61598273-2178-4b24-91e8-6a38f0da5a0a	c6971d56444a6e4dab90606bc36a385304c652d9756858af97d5439d30c56c6b	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-23 05:49:38.515	2026-11-16 05:49:38.517
ea9d15d4-198e-48ed-a9c5-c50e9b9e2802	61598273-2178-4b24-91e8-6a38f0da5a0a	c74bfacaa6be02a27df63d15649136304f688e7b105fad84b4f25bf4548c6de3	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-23 05:43:12.319	2026-11-16 05:43:12.32
c46d01a5-1fb2-446a-acd8-d9b70eed941f	61598273-2178-4b24-91e8-6a38f0da5a0a	1c46ce71e710eaa822b8b8ea60b3475a4ec5d3a8f6e46ac8cc578127452ba5e2	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-21 12:12:08.479	2026-11-14 12:12:08.48
7cbb99d0-5a1c-4a62-b67a-d97757b1f399	61598273-2178-4b24-91e8-6a38f0da5a0a	a17c5ca28cc5b02adec7043d3b9ab0e2d652cf96ef2d188ea84be92f9dbb79dd	ed58933b-5b2e-4ea6-9a88-e266171ca19b	f	2026-11-25 09:43:08.241	2026-11-18 09:43:08.242
60613e56-9df8-4d4e-b628-708dc28f8bc2	61598273-2178-4b24-91e8-6a38f0da5a0a	e5e6e34f8baaa04526058f85cb85e714853786d8e1611175fdc894c41db69072	4c694a21-128f-40dc-b399-6723efc863f4	f	2026-11-25 09:44:19.289	2026-11-18 09:44:19.29
4a0e0f5a-89c1-470f-baae-42e81caeb790	61598273-2178-4b24-91e8-6a38f0da5a0a	502bd4e29f283905c26ceddfbf91b954215a160d39360a89d96edee0092ac383	9cf1812c-ad08-4674-adc8-9e45185d6b01	f	2026-11-25 09:50:22.613	2026-11-18 09:50:22.615
8f733d2e-8d5f-48f6-96b8-10196e9a5606	61598273-2178-4b24-91e8-6a38f0da5a0a	b12f8ccf020b4d4b74ebadda3d7a18d430762fe2ef9ab56fadbf6d03abfdfe05	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 05:39:10.597	2026-11-13 05:39:10.598
65b433e8-b19c-4f2d-bd34-84202e8fe5bb	61598273-2178-4b24-91e8-6a38f0da5a0a	565edc691e9be008f643a0ae996e3e8bbdcb3d9d97dd7583856bbefc2ac60f99	82117c62-fd5a-41e3-8012-20711e120170	f	2026-11-20 05:12:57.952	2026-11-13 05:12:57.953
deff981f-1a83-4b52-93d1-82f464e8ee43	61598273-2178-4b24-91e8-6a38f0da5a0a	e9cdd59daf238a04a76b6323e15c22ff52a78c4723a0c4c77c884f52023e5e02	48d3a6a8-02a3-47e1-a8df-0c2dcb193c20	f	2026-11-20 05:14:34.737	2026-11-13 05:14:34.739
75d36f2c-c858-4b5b-8923-5c5b94705086	61598273-2178-4b24-91e8-6a38f0da5a0a	217473a7f945c2900e7f03032f7e510e77566f9fa447c5a6eeb9ab4dbcd3bb4f	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 05:15:15.127	2026-11-13 05:15:15.129
738a6138-4112-4b89-9e76-181e3b5b474b	61598273-2178-4b24-91e8-6a38f0da5a0a	a77153de45d5fa6bc568a56f5de8768decc5f2f7d40137d3cc91c91a6a41cf42	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 05:17:35.384	2026-11-13 05:17:35.385
61f102c0-5cb6-42b0-b061-668f15176d8b	61598273-2178-4b24-91e8-6a38f0da5a0a	cc3a22808f2f158a33fb45aca4db6ebf42480356be51f0ed37dd4dff2e6ac3a0	353ad08a-a5fa-4361-8f5b-762001d2116e	t	2026-11-20 05:20:19.094	2026-11-13 05:20:19.096
14a6dab2-c1ff-45c8-a45e-38f32d507154	61598273-2178-4b24-91e8-6a38f0da5a0a	42db67856f922bf09ad12f12aa907cb71767ff502bfc064407db645f7854741b	353ad08a-a5fa-4361-8f5b-762001d2116e	f	2026-11-20 05:20:19.124	2026-11-13 05:20:19.125
846b5752-3072-465c-95ee-18b8fee5d99f	61598273-2178-4b24-91e8-6a38f0da5a0a	2060985c87df691da41adb930bac1e62f035fac55dae625f2247ba8367e0abd8	57958aed-21e7-4b64-b23d-56d8e8664f94	f	2026-11-21 06:55:16.221	2026-11-14 06:55:16.223
b73d6352-878e-48b3-bd05-feed4c374d6a	61598273-2178-4b24-91e8-6a38f0da5a0a	eb414d29d1b76a7283912f6fe5992ce40d34331d9e34e23a0c1cf057b299c499	7013eb5d-4f47-4fa8-b344-b1d56ccfd460	f	2026-11-20 05:21:53.441	2026-11-13 05:21:53.442
a783a9b3-90c8-48f9-bb69-c830c854eee5	61598273-2178-4b24-91e8-6a38f0da5a0a	d44d1160a897b1382796d9772d93e484e0071a147b40ae1317c01d7f0547afcb	7013eb5d-4f47-4fa8-b344-b1d56ccfd460	t	2026-11-20 05:21:53.423	2026-11-13 05:21:53.425
56004e03-2507-47f4-bcb2-e7157af29267	61598273-2178-4b24-91e8-6a38f0da5a0a	458e18456dae77d43be1062fb4dcfcbadacd5fd9072fb9cd2edf7a640fdd9e1e	137bfa17-5dd9-44aa-bab4-7aa52efc43ef	t	2026-11-20 05:27:59.073	2026-11-13 05:27:59.075
7be2a2a8-da7a-4497-b6c4-9b4a8be4b127	61598273-2178-4b24-91e8-6a38f0da5a0a	ee57267721af702ff73e822d407790e0c4e6870eb16dc135426502fd3f8f326f	137bfa17-5dd9-44aa-bab4-7aa52efc43ef	f	2026-11-20 05:27:59.102	2026-11-13 05:27:59.103
a844f847-7812-4739-8be9-03f4e1f81ad4	61598273-2178-4b24-91e8-6a38f0da5a0a	08dfe7aa1591cda05663130ac659b8deed19e08597b4c96e8162aa5fb8467b26	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 05:17:42.112	2026-11-13 05:17:42.113
416a8728-8f8c-4818-a4fd-37db9353226b	61598273-2178-4b24-91e8-6a38f0da5a0a	d6dee627eab86ccac939b4d1c6f1f5c1c5f7d35b4a5baf9dfa722e8585cc443d	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:38:50.058	2026-11-14 07:38:50.059
1019c83a-6032-4973-803d-11ffbb6cdb10	61598273-2178-4b24-91e8-6a38f0da5a0a	5455fa5f4c9ce5e22e4378aa3cdc474ece615a7033dbc191ce63333db3a6a8b1	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:38:50.093	2026-11-14 07:38:50.095
1041538c-172f-472a-8ca5-ee83c0260d99	61598273-2178-4b24-91e8-6a38f0da5a0a	58ac67fa18ba22e808d70591d0ecf536a5c5eb44b48e6227f9648bc1e798fc36	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 09:26:50.794	2026-11-14 09:26:50.795
d4a88199-e7bf-4d03-a778-271d47b50484	61598273-2178-4b24-91e8-6a38f0da5a0a	1eac249ad34f367942a00ecddf534ee6abc943a40fa020588009bdec6fe4acf6	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 10:08:18.875	2026-11-14 10:08:18.877
11353c6d-ed61-4cc0-93df-1fe6a81efe72	61598273-2178-4b24-91e8-6a38f0da5a0a	f31fd4d72f0078c7d67c95f889e70663f7596577f821655e9298b79e0b03a363	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-23 05:16:17.79	2026-11-16 05:16:17.792
e6c78679-c8e5-4f54-8b31-dcd6c05a3508	61598273-2178-4b24-91e8-6a38f0da5a0a	bca46eaf5f7a58379578c2856d830899445369e8fbe76aeeb7a8c659243d33c3	5e13ebcb-f10c-4629-9191-2ef8baea725a	t	2026-11-21 10:51:58.375	2026-11-14 10:51:58.376
7ba98760-c202-4c9c-b41d-60d4b1b0cf60	61598273-2178-4b24-91e8-6a38f0da5a0a	81ebbcfdac39246003814e0fc01587453d2094f7e32c8618a171f3668fa50057	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-22 06:33:24.536	2026-11-15 06:33:24.537
084cf8e1-d813-43d5-bc67-6d3a72114631	61598273-2178-4b24-91e8-6a38f0da5a0a	f7d87d1ffa88ab5f6136730d754afed567c56a0d813236d1db6a3592497e981a	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-23 05:16:42.807	2026-11-16 05:16:42.808
41836420-883e-4d8e-a3db-8ba6015bad8b	61598273-2178-4b24-91e8-6a38f0da5a0a	a2f6e000185aa2e6e20c3ce4c8242c84710cd7549502bc6ac23974ebcbaaf062	2468c782-3732-4035-937e-0af5784637c1	f	2026-11-21 05:33:45.619	2026-11-14 05:33:45.62
ba4ab4ea-077f-4f73-9ef1-74827e74742f	61598273-2178-4b24-91e8-6a38f0da5a0a	65766e59eb035e9217f36d155c6e2f087a42b1d6471970d5e92da7282902f453	21061524-9b6a-4fa6-8623-3e009b515913	f	2026-11-21 05:41:09.273	2026-11-14 05:41:09.274
6bfeb5e7-768d-4feb-8b0d-dc008a96d2cb	61598273-2178-4b24-91e8-6a38f0da5a0a	909d78daa18439468a39fd8a2ee1f5611c74fdf6dedad06c749025d0065ee7db	f297732e-849f-4d09-8400-4b10590f1657	t	2026-11-21 06:55:53.056	2026-11-14 06:55:53.058
262a417c-5fbd-43d9-9678-2eaffc0a5bd4	61598273-2178-4b24-91e8-6a38f0da5a0a	e7e34f82dd33c4ed59f96515d095cc9022b00d2ec8e558e4bbd1360130e93ee5	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 08:40:53.505	2026-11-14 08:40:53.507
56389b80-6d64-4344-a188-0ec7ec8d74d1	61598273-2178-4b24-91e8-6a38f0da5a0a	1fd6993c96de6909ec71c309400d1d18115fda24660bc36c9de99a7658b6790d	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 09:32:37.267	2026-11-14 09:32:37.268
1cd3573c-7a34-4024-9839-a3b91b8781b3	61598273-2178-4b24-91e8-6a38f0da5a0a	a88ed309829ded03c6212b6c910620177405aa2728e324560bf97514c774e719	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 10:14:27.811	2026-11-14 10:14:27.813
df60048d-ce23-4f45-94df-a12a2a0d4795	61598273-2178-4b24-91e8-6a38f0da5a0a	756ba164e22fa09250f63456efcebc3dae0b1e7695617be5608c7f4b5306493c	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-22 12:48:13.389	2026-11-15 12:48:13.39
8cdc0555-7767-4810-b772-f9ee88bf11c5	61598273-2178-4b24-91e8-6a38f0da5a0a	3bf4678816b241bd1c0e8282a9ccf67aa0cf2ffd9a090cfa197eaa210a9de0f4	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-23 05:29:23.659	2026-11-16 05:29:23.66
c0cd7d78-ce7a-42dd-8815-6379a7265538	61598273-2178-4b24-91e8-6a38f0da5a0a	2f89a95bb4bcd9f0f8455db900d48a8c62a878baca41d1100a8b2be1c67490cd	d8382738-d1e9-4f86-a2a8-63e7dc6b4d78	t	2026-11-23 05:49:52.641	2026-11-16 05:49:52.642
a6d2cbd2-1fdf-49eb-9239-50dd2f1d7ede	61598273-2178-4b24-91e8-6a38f0da5a0a	c4bd10563695e114e4ab90e891a0742171143d692369ca0c680bbe4b7f3a20de	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 06:32:05.167	2026-11-13 06:32:05.168
af5ba81e-7a0a-4011-9539-6224b18ea1a9	61598273-2178-4b24-91e8-6a38f0da5a0a	2d3b7f4fa397702f8243d63be1153914ba4416ebd2c91ad19af44c6edcc1749a	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 07:16:19.814	2026-11-13 07:16:19.815
e1a30bc9-034b-42ec-984f-7ff9d0cc17d4	61598273-2178-4b24-91e8-6a38f0da5a0a	b89adda2fad06e1d51f642fe1524425f06b4e5c7bb5e996b09138011a7792218	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 07:17:08.162	2026-11-13 07:17:08.164
245ce661-ed65-4bdf-832e-01a3ea57b766	61598273-2178-4b24-91e8-6a38f0da5a0a	efbb9589579b820cf2ccd89d730447dedacb5680ee8d2b6ee0605e311a56fd0e	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 07:17:08.391	2026-11-13 07:17:08.392
7be31830-2d8c-4da3-88a7-b4fb3665ff98	61598273-2178-4b24-91e8-6a38f0da5a0a	7ee9588582adb35a7f0e59fd107b89f1c033d614dffacdf4de24e91858b467b1	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 07:19:34.575	2026-11-13 07:19:34.576
5ad84e2f-aeb7-4a85-91af-f2fb59398d18	61598273-2178-4b24-91e8-6a38f0da5a0a	e2c78dea9128a418306265730ed8ffb4e79ccebaa3b38ad691d3be948288b711	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 07:19:51.54	2026-11-13 07:19:51.542
7391a91e-f3e2-4815-8dbb-c33716f9db8b	61598273-2178-4b24-91e8-6a38f0da5a0a	05af0131278cc5c4d4cd640731f47d17d78ed8d0d5f6646d8e755b9231f7be37	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 07:19:51.841	2026-11-13 07:19:51.843
5333778f-b52a-422c-aeb7-7373e802251d	61598273-2178-4b24-91e8-6a38f0da5a0a	f69f9094c9feae2241f817b50b83d706e159ea7860e885e3b78d5c2d653b2d0e	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 07:41:08.654	2026-11-13 07:41:08.655
973914eb-a477-4fc4-95a1-c5614ecee0b0	61598273-2178-4b24-91e8-6a38f0da5a0a	d648e214660c27f845e9e38231d369a99713251b8a5a89b0cede3fbc11fa8b83	86bfef3a-3d74-4d83-aec6-2991048b187b	t	2026-11-20 08:47:10.106	2026-11-13 08:47:10.107
b0d09c5e-22da-42ef-8854-3f62674854c3	61598273-2178-4b24-91e8-6a38f0da5a0a	4319587e11570eb90912bba774334a6e3d73c3542b26bac4de5a2baf055e7b58	86bfef3a-3d74-4d83-aec6-2991048b187b	f	2026-11-20 09:05:48.675	2026-11-13 09:05:48.677
da952ad6-cdc2-488d-b550-c7a03ea74b3e	61598273-2178-4b24-91e8-6a38f0da5a0a	5326e28ad95c016fa8a79be45dd57e4acedaac8519d82c7de82ba5251303adb1	3518c588-19ab-4fc2-88f7-977304f41e8b	f	2026-11-20 09:29:19.193	2026-11-13 09:29:19.195
da49766c-ea8d-4156-8dce-d21b27cda528	61598273-2178-4b24-91e8-6a38f0da5a0a	029277e672d83fef47e1166492d72ad8cc688936f00998621e0881f885fd4dbb	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 10:14:35.415	2026-11-13 10:14:35.418
d10b6e40-1f24-4627-bf17-329edcf9b860	61598273-2178-4b24-91e8-6a38f0da5a0a	8b9f368d62186394120d16e7ab999f3a533eee9310f91b91d2601e9d234f2e85	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 08:44:13.959	2026-11-14 08:44:13.96
d55c93e6-6c51-4df0-93a5-1e144bc7393b	61598273-2178-4b24-91e8-6a38f0da5a0a	105b8094f074170697d61a4d0a693f0d5de78666f2d6d78807863b40d33f03f9	94ec6368-9943-43ea-ba04-09f7b94e4dae	f	2026-11-21 06:21:24.455	2026-11-14 06:21:24.457
5937b5fc-173e-4103-92b8-b83f2a80b7c0	61598273-2178-4b24-91e8-6a38f0da5a0a	c8753e8e57783b156699565f0453f7e763d46b49bf7169607ac48b7791735fc3	f297732e-849f-4d09-8400-4b10590f1657	t	2026-11-21 06:56:17.421	2026-11-14 06:56:17.422
37a62254-d983-4da7-90e3-f41edac246d9	61598273-2178-4b24-91e8-6a38f0da5a0a	5c8953f4cb62303e7e5e2d3cc4b93d9c59fd09bb103a29172372b42941286760	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 09:32:39.157	2026-11-14 09:32:39.158
4a9c97a5-ea8a-4db9-a299-134085302a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	7d2d971b2a65c0f632b5b784915ba49e82412b38e687239cef3f5cd616a2cdb1	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 06:59:04.292	2026-11-14 06:59:04.294
e6b149fe-f877-4486-84bc-fe4859208698	61598273-2178-4b24-91e8-6a38f0da5a0a	0ad309ec1f067cd297132622cae1e340c33b37eaf06f0edf80650758b137d679	65d577a1-711e-4013-931c-78f10cf09e52	f	2026-11-21 06:27:39.823	2026-11-14 06:27:39.824
5a042939-3c2b-4d13-a7b0-009f2af0f92a	61598273-2178-4b24-91e8-6a38f0da5a0a	8ec4614ad80f195a42723bc19161a9cbe75b1381b31e7fc28391a5577bd1d4a9	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:41:03.534	2026-11-13 11:41:03.539
567a61ca-b4ce-4589-840b-092389b55c62	61598273-2178-4b24-91e8-6a38f0da5a0a	34e956f27a8d97f13abb6c2d3672ac05a38bac131d0cf1bc8bf2e9e67c82c09d	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 10:30:15.15	2026-11-13 10:30:15.151
cd9b75ce-c268-47c9-934d-fa87ff26d1e4	61598273-2178-4b24-91e8-6a38f0da5a0a	2d23893d55d06fe939703cbe488925299c9a4265e365833b817f0d8bd003ac88	db95e209-3c39-49f3-bb30-aaef02903ee0	t	2026-11-21 08:51:24.897	2026-11-14 08:51:24.898
8e2eb373-48c3-40a4-8928-b218750addf2	61598273-2178-4b24-91e8-6a38f0da5a0a	a772d7dd0cec3519f88afa8a2096d1723c094704ecdb36d1932c39657e997fff	db95e209-3c39-49f3-bb30-aaef02903ee0	t	2026-11-21 08:51:56.799	2026-11-14 08:51:56.8
ca39077a-fc72-4a65-9be1-0dc051507e86	61598273-2178-4b24-91e8-6a38f0da5a0a	d702202eef8e0af1880127d13773780099b6170fe55786d0afee25a80fdea304	f297732e-849f-4d09-8400-4b10590f1657	t	2026-11-21 06:56:41.001	2026-11-14 06:56:41.002
9692d494-26ba-49d0-9056-d2bb914adc8a	61598273-2178-4b24-91e8-6a38f0da5a0a	85674fde87a1bdda6a75acfad2d58a0610fe44cf7a49936c16ab779d7bdf2dd2	f297732e-849f-4d09-8400-4b10590f1657	t	2026-11-21 06:58:46.311	2026-11-14 06:58:46.313
13607f2b-27a4-4b83-82d2-390c5ea5edb1	61598273-2178-4b24-91e8-6a38f0da5a0a	52e01ab1067a2ee8a6c8509162921dc00c3465a324023b1865d139847487c44b	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 09:33:07.159	2026-11-14 09:33:07.161
b63dd0ed-111f-4a8e-bca8-cfbc1883b23d	61598273-2178-4b24-91e8-6a38f0da5a0a	7fe947dd9891f0c8fd7973875df31fcb5014985f0077c5f1f2f83667c1335fa6	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 10:16:46.996	2026-11-14 10:16:46.997
bf29bfe5-0cdb-4dd2-a1df-c4bc275ba3f4	61598273-2178-4b24-91e8-6a38f0da5a0a	e2a6c14e03a6a80e52771a44eba142e51755a47b083da856fe0082fefd719857	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-22 13:05:18.5	2026-11-15 13:05:18.501
56c1adb4-93c0-4c2a-bf73-8dc4bd6a1c20	61598273-2178-4b24-91e8-6a38f0da5a0a	1640978edeffb8cf9e0bf3357fa37cfbd03ea949029466895bf742efc234b39e	d8382738-d1e9-4f86-a2a8-63e7dc6b4d78	t	2026-11-23 05:50:44.113	2026-11-16 05:50:44.114
7e593fc2-214e-495c-9725-e1e110927eaa	61598273-2178-4b24-91e8-6a38f0da5a0a	93dbdd61d35ee6b3964de1a50155d3c0488b2eddabc29316ad35520edba47811	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:52.468	2026-11-13 11:36:52.469
9a019a68-1541-4dcf-9dbe-3aff2040b420	61598273-2178-4b24-91e8-6a38f0da5a0a	4244dc36b330c070eb823831d2c94180f577aca33a6cfccad2e8edc1c9e6d310	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:52.632	2026-11-13 11:36:52.633
77e47244-4f37-4fe7-b350-2f95d0f3045e	61598273-2178-4b24-91e8-6a38f0da5a0a	ac0689efeb730e42b44583bd878f1c0e0396a99941e496dcdc27644de6d5d1fe	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:52.809	2026-11-13 11:36:52.81
74ce083b-01ce-43cf-b76a-1523a1883c95	61598273-2178-4b24-91e8-6a38f0da5a0a	c6639d92ec4d1cc1df30525b3e9a7725e5d7e9e33ba34f39bbbeb8f5b128bce3	560005ab-6a4d-4d74-a5b4-89a512288dd9	t	2026-11-23 05:50:56.836	2026-11-16 05:50:56.837
ea1bb966-c8aa-41e4-bf67-ec854c377738	61598273-2178-4b24-91e8-6a38f0da5a0a	f7e009a9b6d654f0d010a82484f4ff0a1d5566cae04d7e99434b0398a3f874d6	f297732e-849f-4d09-8400-4b10590f1657	t	2026-11-21 06:56:49.075	2026-11-14 06:56:49.077
2a80f59a-cd0b-42bc-b424-3c3109254b03	61598273-2178-4b24-91e8-6a38f0da5a0a	94a71cbe832e67562b0977eb61b21967438fbd7ceca9e8ed627eb2a3c861f15a	db95e209-3c39-49f3-bb30-aaef02903ee0	t	2026-11-21 08:55:21.068	2026-11-14 08:55:21.069
84beb375-b455-4fde-a84f-9d7ecd98d3ac	61598273-2178-4b24-91e8-6a38f0da5a0a	a6201a407186b720cbc51cc0303f8a37decae1b20f09f7945fd47542806c29df	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 09:37:22.23	2026-11-14 09:37:22.231
0bc10baf-511f-4379-a829-2e77e659d6f1	61598273-2178-4b24-91e8-6a38f0da5a0a	4988e3280daa4809f221f2523aa0c7b6b3ded67e74bc64f5751f6162c416d4be	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:04:34.805	2026-11-14 07:04:34.806
498bdd04-4d4e-4584-b34f-1a4f4d0573cf	61598273-2178-4b24-91e8-6a38f0da5a0a	5187fc6203db535eb7ca6f4c20d47c1b9cf8821589550f5828b932119dd2b03e	db95e209-3c39-49f3-bb30-aaef02903ee0	t	2026-11-21 09:10:27.078	2026-11-14 09:10:27.08
6b326010-f8de-4dc6-ade2-f7d6bf80c19f	61598273-2178-4b24-91e8-6a38f0da5a0a	d82c02b77f0839650064d3c8310fd77f224391cd6e50a7d2004df361924e1a36	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 09:41:19.798	2026-11-14 09:41:19.799
6e884426-b7ac-47c8-baaf-fe739cf39034	61598273-2178-4b24-91e8-6a38f0da5a0a	c9a481ff2963f952d47dfe209dadef9fdf44027cd8a785494128808e36a57d2e	5e13ebcb-f10c-4629-9191-2ef8baea725a	t	2026-11-21 11:02:32.775	2026-11-14 11:02:32.776
6cfc339e-3bc0-49a1-a3ff-c9c37a88802a	61598273-2178-4b24-91e8-6a38f0da5a0a	0009150167912245c7c2e3203d5b2f37c94359f9f397f9343630f51773ea5ecf	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-22 14:13:53.608	2026-11-15 14:13:53.61
1d072aa5-564d-43a2-a050-a1cb7ddd7829	61598273-2178-4b24-91e8-6a38f0da5a0a	ce0bfc59828ea7ee1e09e1e2c01db999f1f7d05e836a52571764cd3dada856e3	560005ab-6a4d-4d74-a5b4-89a512288dd9	t	2026-11-23 05:56:18.744	2026-11-16 05:56:18.745
71b25c99-9bf1-4d38-90c3-42395892e307	61598273-2178-4b24-91e8-6a38f0da5a0a	263f3b6b6a903b17069025242a0b8d847ad902245af914c9de20d806f915ef03	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:53.143	2026-11-13 11:36:53.144
b174604a-c480-497b-a939-ee744280599d	61598273-2178-4b24-91e8-6a38f0da5a0a	b79514af996bc22d519627b1f8e0159ee94ee5b6f438f91344aab3c63b970b90	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:53.298	2026-11-13 11:36:53.299
e35c9095-a326-428a-bbde-5e1aacc466c0	61598273-2178-4b24-91e8-6a38f0da5a0a	32e63d9444ade461dd8847945baf1da0c901186fe9c12609cf7c4cf2162dcc3c	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:53.983	2026-11-13 11:36:53.984
588c1e3d-633a-435b-a2bf-f93d2be25e31	61598273-2178-4b24-91e8-6a38f0da5a0a	3fef836a62f6060a9b2cd516ae721ec7819a0eb3de8d55f9a158052f571fd0ee	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:00:46.851	2026-11-14 07:00:46.853
01388394-fade-423d-9e66-86c3e33ddf64	61598273-2178-4b24-91e8-6a38f0da5a0a	ab16cca40dc735f3fc5249deac460821e5a9edcbe6620eecbb6f375247b63559	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:11:52.813	2026-11-14 07:11:52.814
bd1864dc-4027-4d70-bae7-40625b8c9aaa	61598273-2178-4b24-91e8-6a38f0da5a0a	bf16d98c94dfbca08c1ede1d9dd93ba61852224742cd4162e65b86b274405fb6	db95e209-3c39-49f3-bb30-aaef02903ee0	t	2026-11-21 09:17:14.873	2026-11-14 09:17:14.874
39ec409a-acdb-4174-90c2-7248ee3e1899	61598273-2178-4b24-91e8-6a38f0da5a0a	3885dc261f25a5471332bd8b687494254ec5a8e34cd45e6237ef822c43dc541f	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 09:45:57.89	2026-11-14 09:45:57.891
d327fabf-a59d-450b-9915-367b2f603f26	61598273-2178-4b24-91e8-6a38f0da5a0a	06d0b8f830e791333cdbb78859f6c849e45878d9b320891bd3a71d46115a6cb0	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-22 14:58:22.784	2026-11-15 14:58:22.786
5bf716a2-6135-421f-997c-c75f2632368d	61598273-2178-4b24-91e8-6a38f0da5a0a	f8f9a349032574749e488dc7fa63e30cacf29c882b88b36dea705297a40acaaf	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:08:30.351	2026-11-13 11:08:30.352
c561efe2-14d7-4b9b-b98b-a71bcb78d633	61598273-2178-4b24-91e8-6a38f0da5a0a	b8698744e8269d3419197cf46064f5023ab0c9bddbddbbdcd30461d9520d18eb	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-23 05:42:26.954	2026-11-16 05:42:26.955
0f5e4a94-6215-4f52-8180-56c1a8a7f432	61598273-2178-4b24-91e8-6a38f0da5a0a	e270982ae6945c275028cb8e9d91a64b6106f7c4d8190b1f19f9d53581739ac6	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:14:09.197	2026-11-13 11:14:09.198
c972507f-e8f3-4705-9813-5085eb11a8a4	61598273-2178-4b24-91e8-6a38f0da5a0a	c7099ef942e5ad58fb5917f89dd75ae33a5a6a7a4047d6f81882d115dc9e42f1	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:32:18.44	2026-11-13 11:32:18.442
bac7db8f-014c-4317-a961-fb16a106597e	61598273-2178-4b24-91e8-6a38f0da5a0a	746cdb72be9f83406d991c420f45289d4e6c9f99ad8253b0a97be0ce7929795c	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:34:46.259	2026-11-13 11:34:46.26
d4e70764-967b-45a3-a7bb-cd8ed4698c90	61598273-2178-4b24-91e8-6a38f0da5a0a	a13959f7a3b5cd72a7dfe04fd40f1c3935afe9d8b5e083ff15e2834f5795f9ed	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:34:47.702	2026-11-13 11:34:47.703
1359b395-65be-4e3a-b597-1c951f205074	61598273-2178-4b24-91e8-6a38f0da5a0a	9b7b8f422bad26d1f39a477795e1e2ad5c34d2033afcdbb1c7f243e354323345	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:56.989	2026-11-13 11:36:56.99
52220efa-7bed-4bd7-8b8d-ee5869af2f92	61598273-2178-4b24-91e8-6a38f0da5a0a	34d6e0ce5ffab3ecf67c02a23670f6b6b3ea9a13135b45167c1b5e7448103dcc	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:57.129	2026-11-13 11:36:57.13
f85488bc-6bf6-4870-8f30-a95255d6cdc8	61598273-2178-4b24-91e8-6a38f0da5a0a	945a4c8b756b4883396646ce2a9c240e917cf62ba4cc7eccc413254b9bda56fd	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:59.118	2026-11-13 11:36:59.119
c66ccb5b-b605-4dd5-9b52-5fffbb88db2c	61598273-2178-4b24-91e8-6a38f0da5a0a	4a610c123cfecf62ac5bb420f51dd832e10192b993e7ca9477e9ae574caafe66	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:59.317	2026-11-13 11:36:59.318
0533f9cb-2862-4291-95e6-2778d7bc7e9a	61598273-2178-4b24-91e8-6a38f0da5a0a	60094af57170d7d1a8622f0428c86eb4d53c01a31dac39cd99620acdb5d6d3f6	db95e209-3c39-49f3-bb30-aaef02903ee0	t	2026-11-21 09:17:24.193	2026-11-14 09:17:24.194
066108fd-3b86-473e-9216-b0dcefaa3054	61598273-2178-4b24-91e8-6a38f0da5a0a	04e108f5e1adf3dfcb1d70107302186cb4725ffd2e8da743afae5d8122674f85	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 09:51:32.029	2026-11-14 09:51:32.03
5ae45ad4-078b-48b5-889e-45e5142653df	61598273-2178-4b24-91e8-6a38f0da5a0a	069b4c17e9c2386b5df88dd69f291a56ca3535cbcbb554e4984dfe85688a8a7d	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:12:17.747	2026-11-14 07:12:17.748
069e17b9-533e-48f6-9105-5c8a9e6de56e	61598273-2178-4b24-91e8-6a38f0da5a0a	43b71e04a9bd58cdd56497801f4dc84be2801ab76ede8f265a6d4c5a4923b208	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-21 12:12:06.8	2026-11-14 12:12:06.802
b55f910f-bd09-4498-b3e1-fd0ed961d56d	61598273-2178-4b24-91e8-6a38f0da5a0a	2d8bc1c62eae138933f9c96344472229518e00dc83146f4088e08d4cced5ba31	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-22 17:02:02.419	2026-11-15 17:02:02.42
7c018682-0937-4349-bc99-17d002a46836	61598273-2178-4b24-91e8-6a38f0da5a0a	069c4c55c309e9671269b64283e1ffa65ec30a7b467da95623fb510c68785b21	560005ab-6a4d-4d74-a5b4-89a512288dd9	t	2026-11-23 06:14:46.187	2026-11-16 06:14:46.188
de7b6215-06c5-42e1-9247-10e186308899	61598273-2178-4b24-91e8-6a38f0da5a0a	b1dea12ca5a20dec53988d3712c204ec798f7795f4d1ee7d4f102d677f26bdad	dff83a9e-3ccd-4c68-b97b-cedb6d3fd3d6	f	2026-11-20 13:05:45.899	2026-11-13 13:05:45.9
67fc1703-1403-4004-a132-7e3292e8c82f	61598273-2178-4b24-91e8-6a38f0da5a0a	69a9672c986107778c0bb1899ca56e8ceae48cba47f184fb4dd7a741d4daa415	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:56.807	2026-11-13 11:36:56.809
1402923e-68fe-4dac-b304-fd44c15eaede	61598273-2178-4b24-91e8-6a38f0da5a0a	c704a8c6051e31ee032389817ea7de304f6760e3d8dcfd4de8974546ebe4f0cf	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:56.631	2026-11-13 11:36:56.632
4ca5e7d0-f08d-4004-a5d3-f45018f82e72	61598273-2178-4b24-91e8-6a38f0da5a0a	6f26e334cf68c6f27fc5be3f84d1d5bf0a23a5c48d0513a4a6bd5e165606e614	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:59.489	2026-11-13 11:36:59.49
a4b63183-645c-4c98-b0b7-61cb02a1f331	61598273-2178-4b24-91e8-6a38f0da5a0a	0556abc3459e15a3ee233f637ecb8cef8e16793b4487da01994002a21192896a	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:59.64	2026-11-13 11:36:59.641
474f2a94-7d14-4d01-abd5-c696e7ae571a	61598273-2178-4b24-91e8-6a38f0da5a0a	e3dfbc8056ae784eb89107dab586e8cbb6d7706054b167e4709ebf26fead6afb	db95e209-3c39-49f3-bb30-aaef02903ee0	t	2026-11-21 09:18:06.07	2026-11-14 09:18:06.075
16ed6dbd-0e99-491f-8f73-9611d8fd0776	61598273-2178-4b24-91e8-6a38f0da5a0a	4e5031e80952646992099f143b6ad717358bb6ef6b9721b1a7e00268a36cc17c	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 09:52:29.225	2026-11-14 09:52:29.226
0bde7356-7eaa-47be-a5ba-3007ce478966	61598273-2178-4b24-91e8-6a38f0da5a0a	3775b72e94a5a751f8a89a10ab24b1e646374b1aa7a9aa5bede4292058d63369	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:13:21.561	2026-11-14 07:13:21.565
34fce711-97e6-41b4-a781-0cd6a2874c7a	61598273-2178-4b24-91e8-6a38f0da5a0a	284b98222601c6f224eebf91c98ed782737237ce0fef32d292b69c77429e3909	878d7e6a-533a-4cb6-ab83-0f64acb879a6	f	2026-11-21 10:33:06.853	2026-11-14 10:33:06.854
ee1560f1-7a88-41d7-a766-6114e516b0f7	61598273-2178-4b24-91e8-6a38f0da5a0a	e695bf7c824a99d1ee28897618241a48423dfb936d77d93fd5ba92f39315e672	5e13ebcb-f10c-4629-9191-2ef8baea725a	t	2026-11-21 11:16:31.485	2026-11-14 11:16:31.487
a087445c-64d3-472f-acdf-fe9954b1b97a	61598273-2178-4b24-91e8-6a38f0da5a0a	e337f7307aee1628a05b35159172a9b1a5257feb4167db1376f906c3a619c9a8	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-21 11:16:43.321	2026-11-14 11:16:43.322
d9122efa-1bcd-4afd-aca6-bf7fc71f1c99	61598273-2178-4b24-91e8-6a38f0da5a0a	e4e78953f868eb38a579764d1b2bfcc810590c587ea3efa42dfb5ce51aaa00e4	d69f8c7e-9570-4a0c-abd2-bbadf4130953	f	2026-11-20 13:44:19.943	2026-11-13 13:44:19.946
95580fef-2ca2-48c8-800b-112b954d06c0	61598273-2178-4b24-91e8-6a38f0da5a0a	2a9ee6bfd9c3cd0514d6fd9055119e90d06d40de2009749613c3b318a68ff861	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:52.982	2026-11-13 11:36:52.983
9013b4ee-a39f-4319-952f-7e5a51821ac8	61598273-2178-4b24-91e8-6a38f0da5a0a	54def1761caecea3b49d95206345c3567555bb95e0c4b271aa78acaa4591cb47	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:53.462	2026-11-13 11:36:53.463
78cc642d-d261-450d-ac30-a66a9c87e7f2	61598273-2178-4b24-91e8-6a38f0da5a0a	f774eb4f3c8aeeda8698a89f8b7705bd2c2dc99e4367dd2f4021b671912db079	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:53.652	2026-11-13 11:36:53.654
d6ce5d7d-61ed-42ab-8b80-36050cb25678	61598273-2178-4b24-91e8-6a38f0da5a0a	f9dd9ce13d747a8b5eaca90ceee476d0b51c084a6c608d710e60f93171beb2fc	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:53.807	2026-11-13 11:36:53.808
c1f5034c-b96f-49ab-9046-46a45a5eeeee	61598273-2178-4b24-91e8-6a38f0da5a0a	783e5010ef6f93e099091b6e1417a4d7f15e96a121cc55c4ffb71c0985b6503e	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:54.149	2026-11-13 11:36:54.15
1677ddc6-9303-47ef-b586-5fa7f1913ae6	61598273-2178-4b24-91e8-6a38f0da5a0a	250628eaa2e0707fffe33d832f96e7ade33b850caaf1971eefe8a21a1d47b506	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:59.816	2026-11-13 11:36:59.817
439eff11-0a09-4f30-af58-bb9e00e5cf47	61598273-2178-4b24-91e8-6a38f0da5a0a	69fd89d088859239631125f68a6e6c996c54b2eb193c1523100cd854f43059d5	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:52.108	2026-11-13 11:36:52.109
b5d3c86c-e8c2-4eb3-87da-785503dd0b7b	61598273-2178-4b24-91e8-6a38f0da5a0a	e3d482716643b60e1a82c39188a63eaa6a82ddfbac1f36bcd944ce9e6e334635	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:52.277	2026-11-13 11:36:52.278
56e2521b-fc35-4ee5-91e0-e4ba478da093	61598273-2178-4b24-91e8-6a38f0da5a0a	f376e08549d1931bc7b0c9159f7cf5284db87d228a25a44bb3d8562ba5c5f8e4	16da0b66-1953-4d23-bf5e-94cf8a4e9ba1	f	2026-11-20 14:01:25.59	2026-11-13 14:01:25.592
0cd52bf6-241e-4830-8a7b-4fd39e62cc5b	61598273-2178-4b24-91e8-6a38f0da5a0a	0115b084b829a7f9c6c67dfaddb67f9b1a1bb9aece7da19e70077552ce919ccf	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-21 11:24:19.386	2026-11-14 11:24:19.388
3d289f16-5407-41a0-8c76-24f791f9282e	61598273-2178-4b24-91e8-6a38f0da5a0a	8c2b378cc3e019b5820418eb257ae97ba786e53f7031d4f3e08cf2eb90b327bd	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-21 12:21:34.671	2026-11-14 12:21:34.672
c6acbc80-45b1-467b-8e56-1051f7164d90	61598273-2178-4b24-91e8-6a38f0da5a0a	048c022e2504093334593f34cd4b6663b11244cc212b6e2ec4af914b6d9a915c	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-22 17:13:51.58	2026-11-15 17:13:51.581
0001880d-2b45-4038-9469-a42a4a12957a	61598273-2178-4b24-91e8-6a38f0da5a0a	2f6b4726f36fec156b4a71dfc492853bc27827abc5a17c3a55f27c0c100700ba	9f12cbb0-20f0-4412-a95f-a58ad8678834	f	2026-11-21 06:47:35.641	2026-11-14 06:47:35.642
31f25ec6-5317-4f87-9c1b-b9879b19195e	61598273-2178-4b24-91e8-6a38f0da5a0a	a1a26a50dd2293196fa71ea4847249c318214dd3a4f29133c6d867d978e29c1a	14bf3f82-7c2f-463d-a2e7-1c98f0ed7188	t	2026-11-21 07:13:37.157	2026-11-14 07:13:37.159
a67e4a8c-804e-4ac4-8c04-52d5030dac3a	61598273-2178-4b24-91e8-6a38f0da5a0a	fd1a761183e3530ba0d54b0e11fb0085ddb8582c342011fc2a523901f72891b8	db95e209-3c39-49f3-bb30-aaef02903ee0	t	2026-11-21 09:20:06.003	2026-11-14 09:20:06.004
8e08d026-4db1-41f8-a358-121051cc65cb	61598273-2178-4b24-91e8-6a38f0da5a0a	6ff0e183c608a2e7cf22edc71e3aa20696bb7c5be4993ffc2c40cdbfefaf731d	53c8413c-1788-4c5b-9198-aa839b848fc0	f	2026-11-20 14:07:46.852	2026-11-13 14:07:46.853
11000bf4-24b1-4018-ad07-571a9dcdf8f3	61598273-2178-4b24-91e8-6a38f0da5a0a	d0945e438038b2321a019287a7ca3ef0b50dd8884fdf1d72cf48ebdbfab3841a	878d7e6a-533a-4cb6-ab83-0f64acb879a6	t	2026-11-21 09:53:02.474	2026-11-14 09:53:02.475
327a3da0-709f-45ca-9066-9b7e4e7aa0ef	61598273-2178-4b24-91e8-6a38f0da5a0a	66e8d730674162befc886a3b7dac5a2b62165337c4e7c2ed52a601f58bf94f0b	9b8ce72b-b16d-4c30-9aaa-541d4e5ebb90	t	2026-11-23 05:49:05.543	2026-11-16 05:49:05.544
6c532547-f5fa-4e2c-a22d-a0816dc6c9e0	61598273-2178-4b24-91e8-6a38f0da5a0a	a1e0369df2c940d10a7f01c91e38d901f0db938f22219d84467ae86182668b84	29293609-784f-4561-a299-4863c86b6f2d	f	2026-11-21 05:09:53.418	2026-11-14 05:09:53.423
56844295-751a-4242-b2de-2738792161c6	61598273-2178-4b24-91e8-6a38f0da5a0a	0bba10510f1a94d0a4a9b9ada41429b795fef63a0788a5ae1cd48b144b15d41c	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:56.439	2026-11-13 11:36:56.44
adf93bb4-8352-4874-8123-fb7d0a2022e5	61598273-2178-4b24-91e8-6a38f0da5a0a	a63f3d49c145d3e549115ad50f23e79eb65071e6dcbccf5a6c62ff69e7829d88	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:34:47.877	2026-11-13 11:34:47.878
8f7f559f-da39-4f5c-a5e5-6d23736388b8	61598273-2178-4b24-91e8-6a38f0da5a0a	1cee5e39572c825c69cf00d2891c73c3ddbcdacf365bb9373634c4322e676783	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:34:48.068	2026-11-13 11:34:48.069
c2fe2521-3611-433a-9e9a-e864d986bc87	61598273-2178-4b24-91e8-6a38f0da5a0a	f2a10f0dd261a21a5813fb91f3169754db92a71aa38680c941f2b9b97a7b04ca	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:34:48.243	2026-11-13 11:34:48.243
a17a27e0-f1d4-47fd-8e91-99147cf681d5	61598273-2178-4b24-91e8-6a38f0da5a0a	ab6debd7aff9c986da739196e4d2c736c84846c4a4de0b6f151ee455b002d1e9	11cc1e93-cf79-4363-aa76-56e45f460e59	t	2026-11-20 11:36:51.704	2026-11-13 11:36:51.705
\.


--
-- Data for Name: report_runs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.report_runs (id, report_id, status, file_path, file_format, generated_at, created_at) FROM stdin;
reprun-demo-01	rep-demo-01	COMPLETED	/downloads/executive-report-nov-2026.pdf	PDF	2026-11-13 21:22:31.718	2026-11-14 09:22:31.719
reprun-demo-02	rep-demo-02	COMPLETED	/downloads/seo-crawler-audit-nov-2026.csv	CSV	2026-11-14 03:22:31.723	2026-11-14 09:22:31.723
\.


--
-- Data for Name: reports; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.reports (id, organization_id, title, template_type, filters, schedule, status, created_at) FROM stdin;
rep-demo-01	org-growthpilot-demo-01	Executive Cross-Channel ROI & Telemetry Audit	EXECUTIVE	{}	MONTHLY	ACTIVE	2026-11-14 09:22:31.716
rep-demo-02	org-growthpilot-demo-01	Technical SEO Health & Crawler In-Depth Diagnostics	SEO	{}	WEEKLY	ACTIVE	2026-11-14 09:22:31.722
\.


--
-- Data for Name: seo_issues; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.seo_issues (id, website_id, rule_key, url, severity, evidence, recommendation, status, first_seen_at, last_seen_at, owner_id, due_date, task_id, created_at, updated_at) FROM stdin;
a74454fb-6700-4d25-95c0-0689c014f889	0849b9db-d0a3-48c9-8ff2-f6c98523981e	TITLE_TOO_LONG	https://www.mywplan.com/	LOW	{"title": "MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform", "length": 64}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-12 11:40:47.443	2026-11-16 12:43:32.423	\N	\N	\N	2026-11-12 11:40:47.443	2026-11-16 12:43:32.425
05149b86-0b13-4cbc-8815-7175f3e61755	0849b9db-d0a3-48c9-8ff2-f6c98523981e	META_DESCRIPTION_TOO_LONG	https://www.mywplan.com/	LOW	{"length": 178}	Reduce meta description to 160 characters or less.	OPEN	2026-11-12 11:40:47.448	2026-11-16 12:43:32.43	\N	\N	\N	2026-11-12 11:40:47.448	2026-11-16 12:43:32.431
d64da589-aa27-44ca-81f9-4048d43a4fe2	0849b9db-d0a3-48c9-8ff2-f6c98523981e	MISSING_H1	https://www.mywplan.com/	HIGH	{"h1Count": 0}	Include exactly one primary <h1> heading summarizing the main subject.	OPEN	2026-11-12 11:40:47.451	2026-11-16 12:43:32.435	\N	\N	\N	2026-11-12 11:40:47.451	2026-11-16 12:43:32.436
619fefcd-9204-43f8-afd1-0dd7c7c21bd5	0849b9db-d0a3-48c9-8ff2-f6c98523981e	MISSING_CANONICAL	https://www.mywplan.com/	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-12 11:40:47.455	2026-11-16 12:43:32.439	\N	\N	\N	2026-11-12 11:40:47.455	2026-11-16 12:43:32.441
6d16c66d-46d2-4df2-b8c5-9b7ca0407f23	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:09.965	2026-11-18 09:01:08.872	\N	\N	\N	2026-11-18 07:18:09.965	2026-11-18 09:01:08.873
2a2a33e9-6007-4de5-86b1-c5b471cc933a	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:09.968	2026-11-18 09:01:08.876	\N	\N	\N	2026-11-18 07:18:09.968	2026-11-18 09:01:08.877
b5ddad53-c913-44ef-bb38-51333017eefb	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/roles	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:09.97	2026-11-18 09:01:08.88	\N	\N	\N	2026-11-18 07:18:09.97	2026-11-18 09:01:08.881
743b63a7-f52b-45d7-b4f8-bd15ab54e2e7	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/roles	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:09.971	2026-11-18 09:01:08.884	\N	\N	\N	2026-11-18 07:18:09.971	2026-11-18 09:01:08.885
70066aa0-f192-454d-b3ab-3514788b84a4	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/roles	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:09.972	2026-11-18 09:01:08.889	\N	\N	\N	2026-11-18 07:18:09.972	2026-11-18 09:01:08.89
2ec506f2-10e9-45f4-8796-9f304dad43fb	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/castings	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:09.973	2026-11-18 09:01:08.893	\N	\N	\N	2026-11-18 07:18:09.973	2026-11-18 09:01:08.895
adea72e3-89af-4def-b522-ea411a879f67	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/castings	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:09.974	2026-11-18 09:01:08.897	\N	\N	\N	2026-11-18 07:18:09.974	2026-11-18 09:01:08.898
9146156c-25c3-4df5-a18a-9b85cf3a1041	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/castings	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:09.975	2026-11-18 09:01:08.901	\N	\N	\N	2026-11-18 07:18:09.975	2026-11-18 09:01:08.903
541a8db0-3e82-49b8-a4f9-74603c2b39c4	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/about	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:09.977	2026-11-18 09:01:08.907	\N	\N	\N	2026-11-18 07:18:09.977	2026-11-18 09:01:08.908
74cfccbd-6ff3-4ced-90d0-8178caa14728	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/about	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:09.978	2026-11-18 09:01:08.911	\N	\N	\N	2026-11-18 07:18:09.978	2026-11-18 09:01:08.913
ba881ee0-8168-4e78-a48a-683685d92485	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/about	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:09.979	2026-11-18 09:01:08.916	\N	\N	\N	2026-11-18 07:18:09.979	2026-11-18 09:01:08.918
024124d1-7f46-49d3-85aa-c52c32f76e78	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/faq	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:09.98	2026-11-18 09:01:08.921	\N	\N	\N	2026-11-18 07:18:09.98	2026-11-18 09:01:08.923
2dd365c8-7885-441d-b468-132a0b5d4269	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/faq	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:09.982	2026-11-18 09:01:08.927	\N	\N	\N	2026-11-18 07:18:09.982	2026-11-18 09:01:08.928
0beb7051-fff5-458e-8349-6bd0b63181c5	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/faq	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:09.984	2026-11-18 09:01:08.93	\N	\N	\N	2026-11-18 07:18:09.984	2026-11-18 09:01:08.931
114310a5-e89d-485e-9252-ef458b6be586	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/contact	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:09.985	2026-11-18 09:01:08.934	\N	\N	\N	2026-11-18 07:18:09.985	2026-11-18 09:01:08.935
f6bec58c-c762-459c-b917-35377d41ef07	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/contact	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:09.987	2026-11-18 09:01:08.939	\N	\N	\N	2026-11-18 07:18:09.987	2026-11-18 09:01:08.94
a612b018-69ba-4f40-9ff8-8f532471f574	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/contact	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:09.988	2026-11-18 09:01:08.943	\N	\N	\N	2026-11-18 07:18:09.988	2026-11-18 09:01:08.944
bd561b35-bbc1-412f-9b07-bf202290e1b4	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/how-it-works	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:09.99	2026-11-18 09:01:08.946	\N	\N	\N	2026-11-18 07:18:09.99	2026-11-18 09:01:08.947
58e13d98-e56e-4f59-8ac4-52a97af22b98	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/how-it-works	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:09.993	2026-11-18 09:01:08.95	\N	\N	\N	2026-11-18 07:18:09.993	2026-11-18 09:01:08.952
0b792eeb-14bb-47c1-9c5e-d027ca177097	0849b9db-d0a3-48c9-8ff2-f6c98523981e	TITLE_TOO_LONG	https://www.mywplan.com/	LOW	{"title": "MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform", "length": 64}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-14 10:47:26.097	2026-11-14 10:47:26.097	\N	\N	\N	2026-11-14 10:47:26.097	2026-11-14 10:47:26.097
64b4e659-8707-4702-bf1a-67ac133c2f52	0849b9db-d0a3-48c9-8ff2-f6c98523981e	META_DESCRIPTION_TOO_LONG	https://www.mywplan.com/	LOW	{"length": 178}	Reduce meta description to 160 characters or less.	OPEN	2026-11-14 10:47:26.1	2026-11-14 10:47:26.1	\N	\N	\N	2026-11-14 10:47:26.1	2026-11-14 10:47:26.1
5f7ddfa6-d246-4503-9f3d-1b2c1d22758e	0849b9db-d0a3-48c9-8ff2-f6c98523981e	MISSING_H1	https://www.mywplan.com/	HIGH	{"h1Count": 0}	Include exactly one primary <h1> heading summarizing the main subject.	OPEN	2026-11-14 10:47:26.101	2026-11-14 10:47:26.101	\N	\N	\N	2026-11-14 10:47:26.101	2026-11-14 10:47:26.101
27be1f5e-3974-4448-bb2f-34ed82e096ef	0849b9db-d0a3-48c9-8ff2-f6c98523981e	MISSING_CANONICAL	https://www.mywplan.com/	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-14 10:47:26.101	2026-11-14 10:47:26.101	\N	\N	\N	2026-11-14 10:47:26.101	2026-11-14 10:47:26.101
3e509096-9e65-4007-bf01-59a0adadbbb3	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/pricing	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:09.999	2026-11-18 09:01:08.964	\N	\N	\N	2026-11-18 07:18:09.999	2026-11-18 09:01:08.965
1e9d4d04-6e94-4241-9fb6-cd6937dc7882	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/pricing	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:10.001	2026-11-18 09:01:08.968	\N	\N	\N	2026-11-18 07:18:10.001	2026-11-18 09:01:08.969
57fb55f3-1b82-420b-8c10-1923701500a5	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/workshops	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:10.004	2026-11-18 09:01:08.973	\N	\N	\N	2026-11-18 07:18:10.004	2026-11-18 09:01:08.974
33693b4a-f66c-4846-8948-6bbb9ec56726	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/workshops	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:10.006	2026-11-18 09:01:08.977	\N	\N	\N	2026-11-18 07:18:10.006	2026-11-18 09:01:08.978
bdf4f104-8ac9-41cd-a2fc-9fe0a7d59650	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/workshops	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:10.007	2026-11-18 09:01:08.98	\N	\N	\N	2026-11-18 07:18:10.007	2026-11-18 09:01:08.982
b450f08b-fded-4dbf-9b83-563750989e3e	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/ai-studio	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:10.008	2026-11-18 09:01:08.984	\N	\N	\N	2026-11-18 07:18:10.008	2026-11-18 09:01:08.985
442a1dab-cbd3-40ff-9b84-4aaa66fdae86	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/ai-studio	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:10.009	2026-11-18 09:01:08.988	\N	\N	\N	2026-11-18 07:18:10.009	2026-11-18 09:01:08.989
b9c71fc9-b5ec-4468-b9fd-3d092bc1715a	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/ai-studio	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:10.01	2026-11-18 09:01:08.992	\N	\N	\N	2026-11-18 07:18:10.01	2026-11-18 09:01:08.993
712af1a2-e403-451d-9f0e-72c36d92136b	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/blog	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:10.011	2026-11-18 09:01:08.996	\N	\N	\N	2026-11-18 07:18:10.011	2026-11-18 09:01:08.997
ed711db0-a26e-4da8-9e26-1ec270d1feff	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/blog	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:10.012	2026-11-18 09:01:08.999	\N	\N	\N	2026-11-18 07:18:10.012	2026-11-18 09:01:09.001
9e64bfa4-a9bd-4dbe-8bba-a543bb91247b	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/blog	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:10.013	2026-11-18 09:01:09.004	\N	\N	\N	2026-11-18 07:18:10.013	2026-11-18 09:01:09.005
96e26c1d-7932-4812-b138-7da2f237c0c4	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/trust-safety	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:10.015	2026-11-18 09:01:09.008	\N	\N	\N	2026-11-18 07:18:10.015	2026-11-18 09:01:09.009
900780cb-2436-46ad-9785-cd6ed59e7fdb	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/trust-safety	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:10.017	2026-11-18 09:01:09.012	\N	\N	\N	2026-11-18 07:18:10.017	2026-11-18 09:01:09.013
17419ab0-9afc-488c-9408-dd435f7256be	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/trust-safety	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:10.018	2026-11-18 09:01:09.016	\N	\N	\N	2026-11-18 07:18:10.018	2026-11-18 09:01:09.017
issue-demo-02	0849b9db-d0a3-48c9-8ff2-f6c98523981e	MISSING_H1	https://www.mywplan.com/features/analytics-studio	HIGH	{"h1Count": 0}	Inject semantic <h1> tag containing primary keyword: "Real-time Marketing Analytics Studio".	OPEN	2026-11-14 09:21:37.416	2026-11-14 09:21:37.416	61598273-2178-4b24-91e8-6a38f0da5a0a	\N	\N	2026-11-14 09:21:37.416	2026-11-18 09:07:53.261
d5f8d601-70a5-43f3-9f8f-72ab3347099c	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/no-scam	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:10.021	2026-11-18 09:01:09.025	\N	\N	\N	2026-11-18 07:18:10.021	2026-11-18 09:01:09.027
41736ad6-26dd-4663-b4d0-50cbe8b0792b	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/no-scam	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:10.022	2026-11-18 09:01:09.03	\N	\N	\N	2026-11-18 07:18:10.022	2026-11-18 09:01:09.031
f95bca4d-ac17-44c5-a5e0-02a681ccb9d1	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/terms	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:10.023	2026-11-18 09:01:09.033	\N	\N	\N	2026-11-18 07:18:10.023	2026-11-18 09:01:09.034
baab774f-d5b3-42aa-b7d8-0a5ab07a7ae9	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/terms	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:10.024	2026-11-18 09:01:09.038	\N	\N	\N	2026-11-18 07:18:10.024	2026-11-18 09:01:09.039
f101e266-5867-411f-b060-d219aa213a0b	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/terms	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:10.026	2026-11-18 09:01:09.042	\N	\N	\N	2026-11-18 07:18:10.026	2026-11-18 09:01:09.043
fc1139c6-204f-479e-a20c-53f4fe35c791	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/privacy-policy	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:10.028	2026-11-18 09:01:09.046	\N	\N	\N	2026-11-18 07:18:10.028	2026-11-18 09:01:09.047
d17fbe68-434a-4b65-a823-4871536c15e0	b0a77ccf-bd3b-4138-b450-f979eb836e04	META_DESCRIPTION_TOO_LONG	https://web.bookmyaudition.com/privacy-policy	LOW	{"length": 208}	Reduce meta description to 160 characters or less.	OPEN	2026-11-18 07:18:10.029	2026-11-18 09:01:09.05	\N	\N	\N	2026-11-18 07:18:10.029	2026-11-18 09:01:09.051
26eeefea-14be-47fb-8634-f50a02182bc3	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/privacy-policy	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:10.031	2026-11-18 09:01:09.055	\N	\N	\N	2026-11-18 07:18:10.031	2026-11-18 09:01:09.056
0bb70c51-344c-494e-a6b6-9fc97f5318ec	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/roles	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.035	2026-11-18 09:01:09.066	\N	\N	\N	2026-11-18 07:18:10.035	2026-11-18 09:01:09.067
875c74ea-85f3-4645-8ed7-de9d10bc9280	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/castings	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.036	2026-11-18 09:01:09.071	\N	\N	\N	2026-11-18 07:18:10.036	2026-11-18 09:01:09.072
83d3a0c1-dd30-499a-ba93-63da1b15d604	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/about	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.037	2026-11-18 09:01:09.075	\N	\N	\N	2026-11-18 07:18:10.037	2026-11-18 09:01:09.077
b856a96f-3e0d-4286-b071-e590e8654c60	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/faq	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.038	2026-11-18 09:01:09.08	\N	\N	\N	2026-11-18 07:18:10.038	2026-11-18 09:01:09.082
5f87af5b-1beb-4dc6-83d6-0befba8285ab	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/how-it-works	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.041	2026-11-18 09:01:09.091	\N	\N	\N	2026-11-18 07:18:10.041	2026-11-18 09:01:09.092
3c30bbcb-2d05-426d-8de4-4de5638b7437	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/pricing	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.042	2026-11-18 09:01:09.095	\N	\N	\N	2026-11-18 07:18:10.042	2026-11-18 09:01:09.096
591d3daa-0582-4d14-b2de-9b8e101fbb6b	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/workshops	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.044	2026-11-18 09:01:09.099	\N	\N	\N	2026-11-18 07:18:10.044	2026-11-18 09:01:09.1
b798501b-1ed6-44e3-b39e-e3bfce949373	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/ai-studio	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.046	2026-11-18 09:01:09.104	\N	\N	\N	2026-11-18 07:18:10.046	2026-11-18 09:01:09.105
8e590c1a-78c6-4b8f-8edf-59a01ce16cbf	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/blog	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.048	2026-11-18 09:01:09.108	\N	\N	\N	2026-11-18 07:18:10.048	2026-11-18 09:01:09.109
f0f64957-362f-4b88-82a3-ea0b92fbbc61	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/trust-safety	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.052	2026-11-18 09:01:09.113	\N	\N	\N	2026-11-18 07:18:10.052	2026-11-18 09:01:09.114
6984a5e9-6da5-4b78-b343-26b7335cf55f	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/no-scam	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.054	2026-11-18 09:01:09.116	\N	\N	\N	2026-11-18 07:18:10.054	2026-11-18 09:01:09.117
7d86e3ff-c92f-4e43-b306-e281f037577f	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/privacy-policy	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.057	2026-11-18 09:01:09.126	\N	\N	\N	2026-11-18 07:18:10.057	2026-11-18 09:01:09.127
b6f63e26-df4c-47b8-b84d-cadb9c1d621e	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.058	2026-11-18 09:01:09.129	\N	\N	\N	2026-11-18 07:18:10.058	2026-11-18 09:01:09.13
80859b72-500b-4549-b5b8-d54cdf225faf	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/roles	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.059	2026-11-18 09:01:09.133	\N	\N	\N	2026-11-18 07:18:10.059	2026-11-18 09:01:09.134
d0e9e0bb-71ce-433c-9883-4f6d1374ba51	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/castings	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.06	2026-11-18 09:01:09.139	\N	\N	\N	2026-11-18 07:18:10.06	2026-11-18 09:01:09.14
41c0bffa-c976-4d90-84a8-9509905128b6	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/about	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.061	2026-11-18 09:01:09.143	\N	\N	\N	2026-11-18 07:18:10.061	2026-11-18 09:01:09.144
3d6572ce-d7de-4da5-8d82-c5c1712ad50d	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/faq	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.063	2026-11-18 09:01:09.147	\N	\N	\N	2026-11-18 07:18:10.063	2026-11-18 09:01:09.148
6a37a14a-70a5-45b7-ab00-5066603de4d1	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/contact	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.064	2026-11-18 09:01:09.152	\N	\N	\N	2026-11-18 07:18:10.064	2026-11-18 09:01:09.153
820d85dc-5c9e-4afc-9451-37cd9a1fec4b	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/how-it-works	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.066	2026-11-18 09:01:09.156	\N	\N	\N	2026-11-18 07:18:10.066	2026-11-18 09:01:09.157
811e77a1-f1fc-4609-a1c4-03f324ae5b79	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/pricing	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.067	2026-11-18 09:01:09.16	\N	\N	\N	2026-11-18 07:18:10.067	2026-11-18 09:01:09.162
ab8d479a-fd4a-400c-87a3-7c9ed8e0b338	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/workshops	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.069	2026-11-18 09:01:09.164	\N	\N	\N	2026-11-18 07:18:10.069	2026-11-18 09:01:09.166
df0e08e6-8491-4e9f-a747-535b222a846f	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/ai-studio	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.07	2026-11-18 09:01:09.169	\N	\N	\N	2026-11-18 07:18:10.07	2026-11-18 09:01:09.17
280ebaa1-6aa3-417e-8549-16c2d20a3ed5	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/blog	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.072	2026-11-18 09:01:09.174	\N	\N	\N	2026-11-18 07:18:10.072	2026-11-18 09:01:09.175
4ca6d796-6c6c-41b0-8e61-d758990c6af3	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/trust-safety	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.073	2026-11-18 09:01:09.178	\N	\N	\N	2026-11-18 07:18:10.073	2026-11-18 09:01:09.179
ebfd2987-3bd2-4d94-99a6-18ced34bd169	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/no-scam	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.074	2026-11-18 09:01:09.181	\N	\N	\N	2026-11-18 07:18:10.074	2026-11-18 09:01:09.182
3c8db8a2-da63-4cf6-a726-de3e307395fe	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/terms	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.076	2026-11-18 09:01:09.187	\N	\N	\N	2026-11-18 07:18:10.076	2026-11-18 09:01:09.188
c1304d73-b889-4e6a-a9eb-b9c494c50eed	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:09.962	2026-11-18 09:01:08.865	\N	\N	\N	2026-11-18 07:18:09.962	2026-11-18 09:01:08.866
83871b00-a0c6-41e9-bfa6-843259cdd247	b0a77ccf-bd3b-4138-b450-f979eb836e04	MISSING_CANONICAL	https://web.bookmyaudition.com/how-it-works	LOW	{"canonicalUrl": null}	Add a self-referential <link rel="canonical"> tag to prevent duplicate content.	OPEN	2026-11-18 07:18:09.995	2026-11-18 09:01:08.955	\N	\N	\N	2026-11-18 07:18:09.995	2026-11-18 09:01:08.956
a801a64b-81c6-4763-883b-5383136195e3	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/pricing	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:09.997	2026-11-18 09:01:08.959	\N	\N	\N	2026-11-18 07:18:09.997	2026-11-18 09:01:08.96
5f89eb7f-f653-4dfc-9d52-0b00c5e5ef28	b0a77ccf-bd3b-4138-b450-f979eb836e04	TITLE_TOO_LONG	https://web.bookmyaudition.com/no-scam	LOW	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "length": 72}	Shorten title tag to under 60 characters to avoid search snippet truncation.	OPEN	2026-11-18 07:18:10.02	2026-11-18 09:01:09.021	\N	\N	\N	2026-11-18 07:18:10.02	2026-11-18 09:01:09.022
3a1011a2-8182-426c-bf98-10f2cf7f3db3	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.033	2026-11-18 09:01:09.059	\N	\N	\N	2026-11-18 07:18:10.033	2026-11-18 09:01:09.061
97c1c08b-24a4-4c52-b65a-542d5002d0df	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/contact	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/terms", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.04	2026-11-18 09:01:09.085	\N	\N	\N	2026-11-18 07:18:10.04	2026-11-18 09:01:09.087
b740b63e-fa97-4cba-9689-a0bd4c271075	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_TITLE	https://web.bookmyaudition.com/terms	MEDIUM	{"title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "sharedWith": ["https://web.bookmyaudition.com/", "https://web.bookmyaudition.com/roles", "https://web.bookmyaudition.com/castings", "https://web.bookmyaudition.com/about", "https://web.bookmyaudition.com/faq", "https://web.bookmyaudition.com/contact", "https://web.bookmyaudition.com/how-it-works", "https://web.bookmyaudition.com/pricing", "https://web.bookmyaudition.com/workshops", "https://web.bookmyaudition.com/ai-studio", "https://web.bookmyaudition.com/blog", "https://web.bookmyaudition.com/trust-safety", "https://web.bookmyaudition.com/no-scam", "https://web.bookmyaudition.com/privacy-policy"]}	Create unique title tags for every indexable URL to prevent keyword cannibalization.	OPEN	2026-11-18 07:18:10.055	2026-11-18 09:01:09.121	\N	\N	\N	2026-11-18 07:18:10.055	2026-11-18 09:01:09.122
de2eea36-3248-4633-9113-8beef7a00280	b0a77ccf-bd3b-4138-b450-f979eb836e04	DUPLICATE_META_DESCRIPTION	https://web.bookmyaudition.com/privacy-policy	LOW	{"count": 15, "duplicateDescription": "Casting directors are searching for talented actors in singing, dancing or actin"}	Write distinct meta descriptions tailored to each specific landing page.	OPEN	2026-11-18 07:18:10.077	2026-11-18 09:01:09.191	\N	\N	\N	2026-11-18 07:18:10.077	2026-11-18 09:01:09.193
issue-demo-03	0849b9db-d0a3-48c9-8ff2-f6c98523981e	LARGE_IMAGE_ASSET	https://www.mywplan.com/assets/hero-banner.png	MEDIUM	{"format": "PNG", "originalSizeKb": 2840}	Convert hero image to modern AVIF/WebP format to reduce payload by ~82%.	OPEN	2026-11-14 09:21:37.418	2026-11-14 09:21:37.418	61598273-2178-4b24-91e8-6a38f0da5a0a	\N	\N	2026-11-14 09:21:37.418	2026-11-18 09:07:53.261
issue-demo-04	0849b9db-d0a3-48c9-8ff2-f6c98523981e	DUPLICATE_META_DESCRIPTION	https://www.mywplan.com/solutions/enterprise	LOW	{"duplicateWith": "/solutions/scale"}	Draft unique, value-oriented 155-character meta descriptions for both landing pages.	OPEN	2026-11-14 09:21:37.419	2026-11-14 09:21:37.419	61598273-2178-4b24-91e8-6a38f0da5a0a	\N	\N	2026-11-14 09:21:37.419	2026-11-18 09:07:53.261
issue-demo-01	0849b9db-d0a3-48c9-8ff2-f6c98523981e	BROKEN_LINK_4XX	https://www.mywplan.com/resources/legacy-whitepaper	CRITICAL	{"statusCode": 404, "referringPages": ["/blog", "/pricing"]}	Configure permanent 301 redirect to /blog/saas-growth-playbook to preserve link equity.	IN_PROGRESS	2026-11-14 09:21:37.412	2026-11-14 09:21:37.412	61598273-2178-4b24-91e8-6a38f0da5a0a	\N	9c26069f-5c26-490e-86ed-d13dd0b403df	2026-11-14 09:21:37.412	2026-11-18 09:07:53.261
\.


--
-- Data for Name: social_accounts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.social_accounts (id, integration_id, platform, external_account_id, display_name, capabilities, created_at, organization_id, brand_id, account_handle, profile_image_url, status, connected_by_id, token_expires_at, updated_at) FROM stdin;
\.


--
-- Data for Name: social_credentials; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.social_credentials (id, social_account_id, encrypted_access_token, encrypted_refresh_token, iv, tag, token_expires_at, scopes, key_version, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: social_media_assets; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.social_media_assets (id, organization_id, brand_id, filename, original_name, mime_type, size_bytes, storage_url, width, height, duration_seconds, created_at) FROM stdin;
\.


--
-- Data for Name: social_post_metrics; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.social_post_metrics (id, post_id, target_id, platform, impressions, reach, likes, comments, shares, clicks, engagement_rate, synced_at) FROM stdin;
metric-post-01	post-demo-01	\N	LINKEDIN	14200	9800	486	62	38	840	0.076	2026-11-14 09:22:31.714
\.


--
-- Data for Name: social_post_targets; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.social_post_targets (id, post_id, social_account_id, provider_post_id, status, error_message, created_at, platform, custom_content, published_url, idempotency_key, published_at) FROM stdin;
\.


--
-- Data for Name: social_posts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.social_posts (id, organization_id, campaign_id, content, media_urls, status, scheduled_at, published_at, owner_id, created_at, updated_at, brand_id, author_id, version) FROM stdin;
50dacf1d-d8bb-4af3-978a-d37be5622c06	org-growthpilot-demo-01	\N	This is my growth Acedmy 	{}	PUBLISHED	2026-11-17 06:59:33	2026-11-16 06:59:33.062	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-16 06:59:33.044	2026-11-16 06:59:33.062	\N	61598273-2178-4b24-91e8-6a38f0da5a0a	1
b206549a-b560-4630-aab3-b9eb94d7c17e	org-growthpilot-demo-01	\N	"Sun ek kaam kar, ek badhiya post bana aur LinkedIn pe daal de."\n\nHow many times have you given this exact prompt to your team, only to get back generic, lifeless AI fluff? \n\nDelegating content creation shouldn't feel like rolling the dice. If you want your personal brand to actually convert, you need a system, not a scramble.\n\nHere is the 3-step framework to stop wasting time and start scaling your LinkedIn presence:\n\n• **Deconstruct your voice:** Feed your best-performing past posts into your workflow so the output actually sounds like *you*, not a robot.\n• **Focus on the hook:** 80% of your post's success happens in the first line. Spend your energy nailing the opening tension.\n• **Automate the distribution:** Use dedicated planning tools to batch your content so you're never scrambling for a post at 9 AM.\n\nStop ghostwriting for yourself and stop settling for bad AI. \n\n👉 Ready to turn your brain-dumps into viral LinkedIn posts in seconds? Streamline your content engine today with **MyWPlan**.\n\n#LinkedInGrowth #PersonalBranding #MyWPlan	{}	PUBLISHED	\N	2026-11-16 06:51:02.553	\N	2026-11-16 06:40:53.713	2026-11-16 06:51:02.553	\N	\N	1
47091097-f943-4957-83f3-d549176e0652	org-growthpilot-demo-01	\N	🚀 Ready to supercharge your 20‑30s portfolio? I just published **“5 Smart Investment Strategies for Young Professionals”**—and here’s a sneak‑peek you can start using TODAY:\n\n- **Auto‑invest 15% of every paycheck** into a diversified ETF basket—set it & forget it.  \n- **Max out your employer’s 401	{}	PUBLISHED	\N	2026-11-16 06:51:52.374	\N	2026-11-16 06:51:52.375	2026-11-16 06:51:52.375	\N	\N	1
ac156e6a-a5c8-4a5b-949f-295d10fcfe8a	org-growthpilot-demo-01	\N	🚀 Ready to own your financial destiny in 2026?  \n\n**3 smart DIY steps to wealth freedom:**  \n- **Automate** a minimum‑10% salary transfer into a high‑yield savings or cash‑flow account.  \n- **Invest** monthly in a low‑cost, diversified index fund (	{}	PUBLISHED	\N	2026-11-16 06:53:23.489	\N	2026-11-16 06:40:28.234	2026-11-16 06:53:23.489	\N	\N	1
fb1d0973-f287-48e6-b676-119de6d1c35e	org-growthpilot-demo-01	\N	This is the first post based on the my growth pilot 	{}	FAILED	2026-11-17 07:09:59.169	\N	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-16 07:09:59.182	2026-11-16 07:09:59.811	\N	61598273-2178-4b24-91e8-6a38f0da5a0a	2
7d4f998b-9298-440a-a0c0-542b35c861c1	org-growthpilot-demo-01	\N	This is my first post based on the linked \n	{}	PUBLISHED	2026-11-17 07:11:08.146	2026-11-16 07:11:09.052	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-16 07:11:08.16	2026-11-16 07:11:09.052	\N	61598273-2178-4b24-91e8-6a38f0da5a0a	2
7f364371-18f6-456f-944b-de9569972936	org-growthpilot-demo-01	\N	**💡 Want your money to work harder than you do?**  \n\n- **Automate** your savings & investments so you never miss a beat.  \n- **Diversify** across stocks, bonds, real estate & alternatives to smooth risk.  \n- **Review & adjust** your portfolio every quarter—stay ahead of market shifts.  \n\n🚀 Turn these	{}	PUBLISHED	\N	2026-11-16 07:15:36.613	\N	2026-11-16 05:41:38.483	2026-11-16 07:15:36.613	\N	\N	2
29f8dc65-2ef2-4998-a942-5dace9c6926a	org-growthpilot-demo-01	\N	Job cancellation test post	{}	PENDING_APPROVAL	\N	\N	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-12 10:27:58.082	2026-11-18 09:07:53.263	\N	\N	1
17541470-e0b0-40dc-bf9e-4cef00d202fa	org-growthpilot-demo-01	\N	Job cancellation test post - delayed 1 hour	{}	PENDING_APPROVAL	\N	\N	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-12 10:29:04.914	2026-11-18 09:07:53.263	\N	\N	1
post-demo-01	org-growthpilot-demo-01	\N	🚀 Thrilled to announce the launch of GrowthPilot 2.0! Autonomous marketing telemetry, live GSC/GA4 ingestion, and unified competitor gap audits in one seamless workspace.\n\nLearn more: https://mywplan.com	{}	PUBLISHED	\N	2026-11-13 09:22:31.71	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-14 09:22:31.711	2026-11-18 09:07:53.263	\N	\N	1
1574d435-1da6-4ae9-96cb-2621a8826ded	org-growthpilot-demo-01	\N	Testing automated social publishing live dispatch with GrowthPilot! #GrowthPilot #Testing	{}	PUBLISHED	2026-11-17 06:51:30.187	2026-11-16 06:51:30.764	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-16 06:51:30.503	2026-11-18 09:07:53.263	\N	\N	1
8a6b6426-3729-4ae3-80ef-03aa996f743d	org-growthpilot-demo-01	\N	Testing sandbox simulated dispatch for growthPilots24 business page!	{}	PUBLISHED	\N	2026-11-16 07:34:37.205	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-16 07:34:37.166	2026-11-18 09:07:53.263	\N	\N	2
\.


--
-- Data for Name: sync_runs; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sync_runs (id, integration_id, resource, status, records_synced, error_code, error_details, started_at, completed_at) FROM stdin;
51c7fc64-968c-464e-80f4-7520f8fe68a4	bdbca804-ca33-4051-87d5-6b59f10ee3e7	GA4_BACKFILL_90D	SUCCEEDED	0	\N	\N	2026-11-14 11:24:16.1	2026-11-14 11:24:16.116
be07f2f9-a1b1-41b3-92aa-a6a0615e01e5	95c2d0f3-e001-4a44-b5b6-ef6209dccc2f	GSC_BACKFILL_90D	SUCCEEDED	0	\N	\N	2026-11-14 11:52:32.54	2026-11-14 11:52:32.684
6ecdda0c-6ebf-4109-bd10-aecb4d9200d6	bdbca804-ca33-4051-87d5-6b59f10ee3e7	GA4_BACKFILL_90D	SUCCEEDED	0	\N	\N	2026-11-14 11:52:34.019	2026-11-14 11:52:34.041
332f99cc-1b1e-4fe5-9228-38b2a6818334	bdbca804-ca33-4051-87d5-6b59f10ee3e7	GA4_BACKFILL_90D	SUCCEEDED	0	\N	\N	2026-11-14 07:19:19.513	2026-11-14 07:19:19.869
a1b326da-a053-4383-b878-90c8b5951f41	bdbca804-ca33-4051-87d5-6b59f10ee3e7	GA4_BACKFILL_90D	SUCCEEDED	0	\N	\N	2026-11-14 10:54:05.667	2026-11-14 10:54:06.165
36962718-8f05-4dd5-af26-af211b8dc779	95c2d0f3-e001-4a44-b5b6-ef6209dccc2f	GSC_BACKFILL_90D	SUCCEEDED	0	\N	\N	2026-11-14 10:54:07.087	2026-11-14 10:54:07.335
64176540-0fd3-4036-9c84-30c13b9e3223	bdbca804-ca33-4051-87d5-6b59f10ee3e7	DAILY_METRICS	SUCCEEDED	0	\N	\N	2026-11-14 11:18:05.315	2026-11-14 11:18:05.913
0e1bf7ce-ebd5-4b89-b2e3-81fd0c85c40b	95c2d0f3-e001-4a44-b5b6-ef6209dccc2f	DAILY_METRICS	SUCCEEDED	0	\N	\N	2026-11-14 11:19:22.872	2026-11-14 11:19:23.073
2a40a2ab-6783-47e4-b650-7f7fcca06cc7	bdbca804-ca33-4051-87d5-6b59f10ee3e7	DAILY_METRICS	SUCCEEDED	0	\N	\N	2026-11-14 11:19:24.278	2026-11-14 11:19:24.752
821b4c94-45a9-44ff-85ff-2b436e2f7185	95c2d0f3-e001-4a44-b5b6-ef6209dccc2f	GSC_BACKFILL_90D	SUCCEEDED	0	\N	\N	2026-11-14 11:24:14.878	2026-11-14 11:24:14.997
\.


--
-- Data for Name: tasks; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.tasks (id, organization_id, title, description, status, priority, owner_id, assignee_id, due_at, labels, linked_entity_type, linked_entity_id, created_at, updated_at) FROM stdin;
4f6fad78-9473-49cb-af84-775cac1c8947	org-growthpilot-demo-01	Execute AI Recommendation: Implement H1 Tag on Homepage	Suggested Action: Access the template for https://www.mywplan.com/ and insert a single, contextually relevant H1 tag containing the primary value proposition or brand keywords.\n\nImpact Hypothesis: Adding a targeted H1 tag to the root URL will establish clear semantic hierarchy for web crawlers, improving indexation and relevance for primary brand terms within 14-30 days.\n\nCategory: TECHNICAL_SEO | Effort: LOW | Confidence: 82%\n\nEvidence Summary: {"source":"TECHNICAL_SEO","metrics":{"healthScore":95,"totalIssues":4,"dofollowRatio":0,"lostBacklinksCount":0},"severity":"HIGH","citedUrls":["https://www.mywplan.com/"],"sampleUrls":["https://www.mywplan.com/"],"backlinkIds":[],"generatedAt":"2026-11-14T07:20:16.148Z","seoIssueIds":["d64da589-aa27-44ca-81f9-4048d43a4fe2"],"citedEntityIds":["d64da589-aa27-44ca-81f9-4048d43a4fe2"],"generationMethod":"AI_GENERATED","diagnosticSummary":"The target URL is currently missing a foundational H1 heading, which impairs semantic document structure."}	IN_REVIEW	HIGH	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-24 07:20:27.096	{"AI Recommendation",TECHNICAL_SEO,SEO_IMPROVEMENT}	RECOMMENDATION	687c4ef3-e8bf-43c6-8ad5-877e14a5c530	2026-11-14 07:20:27.097	2026-11-14 08:58:05.753
73dddb3b-8ed5-4e6c-b5c7-c3b871bb7628	org-growthpilot-demo-01	: Fix missing meta descriptions on mywplan	Automated remediation task dispatched autonomously via GrowthPilot AI command.	TODO	HIGH	\N	\N	\N	{AI-Automated,GrowthPilot-Core}	\N	\N	2026-11-16 05:32:13.223	2026-11-16 05:32:13.223
065b9b9e-652a-4b70-890c-a61e1509c0e3	org-growthpilot-demo-01	Resolve SEO: MISSING_TITLE on acmecloud.io	Recommendation: Add an informative, keyword-targeted <title> tag between 50-60 characters including brand suffix.\nTarget URL: https://acmecloud.io/pricing	TODO	HIGH	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-21 05:37:41.712	{SEO,HIGH}	SEO_ISSUE	issue-02	2026-11-14 05:37:41.716	2026-11-18 09:07:33.083
9c26069f-5c26-490e-86ed-d13dd0b403df	org-growthpilot-demo-01	Resolve SEO: BROKEN_LINK_4XX on mywplan.com	Recommendation: Configure permanent 301 redirect to /blog/saas-growth-playbook to preserve link equity.\nTarget URL: https://www.mywplan.com/resources/legacy-whitepaper	TODO	URGENT	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-21 09:35:43.312	{SEO,CRITICAL}	SEO_ISSUE	issue-demo-01	2026-11-14 09:35:43.314	2026-11-18 09:07:33.083
task-seo-01	org-growthpilot-demo-01	Fix 404 redirect for /blog/legacy-migration-guide	Implement a permanent 301 redirect to the modern cloud migration guide to recover link equity.	TODO	URGENT	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-18 00:00:00	{SEO,"Technical Fix",P0}	SEO_ISSUE	issue-01	2026-11-12 09:39:33.854	2026-11-18 09:07:33.083
6cec9016-9282-4c18-b1d0-0d3de6bbc0b3	org-growthpilot-demo-01	Resolve SEO: BROKEN_LINK_4XX on acmecloud.io	Recommendation: Fix internal links pointing to this 404 URL or configure a 301 redirect to the modern migration guide.\nTarget URL: https://acmecloud.io/blog/legacy-migration-guide	DONE	URGENT	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-19 11:51:52.178	{SEO,CRITICAL}	SEO_ISSUE	issue-01	2026-11-12 11:51:52.18	2026-11-18 09:07:33.083
e9fa9a3e-7072-4e1c-842d-776e5ef4779e	org-growthpilot-demo-01	Execute AI Recommendation: Update /pricing metadata with proposed title: "Cloud Pricing & ROI Cal	Impact Hypothesis: Adding target <title> and meta descriptions to pricing page is projected to recover 15-22% organic search impressions in 14 days.\nEffort: LOW\nConfidence: 92%	TODO	HIGH	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-22 11:53:49.878	{"AI Recommendation",SEO_IMPROVEMENT}	\N	\N	2026-11-12 11:53:49.879	2026-11-18 09:07:33.083
ba58a8b2-1eb3-4cc5-9d72-c7850957a680	org-growthpilot-demo-01	Resolve SEO: HTTP_5XX_SERVER_ERROR on acmecloud.io	Recommendation: Inspect backend web server logs and repair internal server error.\nTarget URL: https://acmecloud.io/	TODO	URGENT	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-20 12:11:46.707	{SEO,CRITICAL}	SEO_ISSUE	0ba6f4a5-e6e9-444b-a214-52ff17a8965c	2026-11-13 12:11:46.708	2026-11-18 09:07:33.083
835d2461-34ee-4efe-912e-673820709d6e	org-growthpilot-demo-01	Resolve SEO: HTTP_4XX_CLIENT_ERROR on tech-audit-test.com	Recommendation: Fix or remove broken URL, or configure a permanent 301 redirect to an active page.\nTarget URL: https://tech-audit-test.com/	TODO	HIGH	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-20 12:58:34.571	{SEO,HIGH}	SEO_ISSUE	8e8287a9-8780-4f16-a5ec-fc6c5bf9f0a0	2026-11-13 12:58:34.572	2026-11-18 09:07:33.083
596702cc-9f6f-4cf6-9b32-35ff337fd6de	org-growthpilot-demo-01	Resolve SEO: HTTP_4XX_CLIENT_ERROR on acmecloud.io	Recommendation: Fix or remove broken URL, or configure a permanent 301 redirect to an active page.\nTarget URL: https://acmecloud.io/	TODO	HIGH	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-20 13:38:25.12	{SEO,HIGH}	SEO_ISSUE	5b4b011e-0d0a-4532-8d31-9b41d6ce9d6e	2026-11-13 13:38:25.122	2026-11-18 09:07:33.083
task-demo-01	org-growthpilot-demo-01	Implement 301 redirect for legacy whitepaper	Autonomous task generated from system diagnostics and operational sprint plans.	TODO	URGENT	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-17 09:22:31.694	{SEO,Technical,P0}	\N	\N	2026-11-14 09:22:31.695	2026-11-18 09:07:33.083
task-demo-02	org-growthpilot-demo-01	Inject semantic <h1> in features/analytics-studio	Autonomous task generated from system diagnostics and operational sprint plans.	IN_PROGRESS	HIGH	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-19 09:22:31.694	{SEO,On-Page}	\N	\N	2026-11-14 09:22:31.697	2026-11-18 09:07:33.083
task-demo-03	org-growthpilot-demo-01	Review Q4 Content Strategy and AI Briefs	Autonomous task generated from system diagnostics and operational sprint plans.	TODO	MEDIUM	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-21 09:22:31.694	{Content,Review}	\N	\N	2026-11-14 09:22:31.698	2026-11-18 09:07:33.083
task-demo-04	org-growthpilot-demo-01	Authorize GA4 Real-time Conversion Stream	Autonomous task generated from system diagnostics and operational sprint plans.	DONE	LOW	61598273-2178-4b24-91e8-6a38f0da5a0a	61598273-2178-4b24-91e8-6a38f0da5a0a	2026-11-12 09:22:31.694	{Analytics,Telemetry}	\N	\N	2026-11-14 09:22:31.699	2026-11-18 09:07:33.083
a929d366-1b6d-4990-9a62-49262eb9b4c5	org-growthpilot-demo-01	Fix SEO issues	Automated remediation task dispatched autonomously via GrowthPilot AI command.	TODO	HIGH	\N	\N	\N	{AI-Automated,GrowthPilot-Core}	\N	\N	2026-11-18 10:16:12.262	2026-11-18 10:16:12.262
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.users (id, email, password_hash, name, avatar_url, status, preferences, created_at, updated_at) FROM stdin;
61598273-2178-4b24-91e8-6a38f0da5a0a	demo@growth.com	$2b$12$VMQppZnqfw4qGWn3c8N0t.LudctyRWQ.NF/aoScJF8GYUxI1on8xa	GrowthPilot Admin	\N	ACTIVE	{}	2026-11-13 05:12:50.554	2026-11-18 09:07:53.248
\.


--
-- Data for Name: websites; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.websites (id, organization_id, brand_id, url, domain, timezone, owner_id, status, verification_token, is_verified, settings, created_at, updated_at) FROM stdin;
b0a77ccf-bd3b-4138-b450-f979eb836e04	org-growthpilot-demo-01	\N	https://web.bookmyaudition.com/	web.bookmyaudition.com	UTC	61598273-2178-4b24-91e8-6a38f0da5a0a	ACTIVE	gp-verify-webbookmyauditioncom	t	{"lastAiDiscoveryAt": "2026-11-18T09:00:13.278Z", "latestAiDiscovery": {"analyzedAt": "2026-11-18T09:00:13.278Z", "websiteDna": {"url": "https://web.bookmyaudition.com/", "title": "Acting Auditions in India, Casting Directors, Bollywood - BOOKMYAUDITION", "domain": "web.bookmyaudition.com", "metaDesc": "Casting directors are searching for talented actors in singing, dancing or acting. BookMyAudition simplifies the process of commercial auditions across India including Bollywood, film, theatre and web series.", "brandName": "WEB", "pageSnippet": "BookMyAuditionDiscover acting auditions across India including Bollywood movies, web series, theatre and ad films.", "topKeywords": ["acting auditions", "Bollywood auditions", "casting directors", "Indian casting platform", "theatre auditions", "web series auditions", "audition portal India"], "targetAudience": "Aspiring actors, singers, dancers, and models in India seeking auditions, plus casting directors and production houses looking for talent", "primaryIndustry": "Casting & Audition Marketplace for Performing Arts in India", "detectedHeadings": ["BookMyAudition"], "primaryOfferings": ["Audition Listings", "Talent Profile Management"], "coreValueProposition": "A centralized platform that streamlines discovery, application, and management of acting, singing, and dancing auditions across Bollywood, film, theatre, and web series in India."}, "competitors": [{"name": "Casting Call India", "domain": "castingcall.in", "overview": "A long‑standing Indian platform that aggregates casting calls and lets talent create profiles to apply for film, TV, and theatre projects.", "gapPoints": {"vulnerabilities": ["Limited coverage beyond major metros", "User interface not fully optimized for mobile"], "untappedOpportunities": ["Video audition submissions", "AI‑driven talent‑casting matching"], "missingFeaturesOrContent": ["Analytics dashboard for talent performance", "Regional language support"]}, "threatLevel": "DIRECT_RIVAL", "whatTheyUse": {"conversionHooks": ["Free talent registration", "Instant audition notification subscription", "Featured talent spotlight for a fee"], "marketingAndSeo": ["SEO targeting \\"casting calls India\\" and city‑specific audition keywords", "Content blog with audition tips", "YouTube tutorial series"], "techAndFeatures": ["Searchable audition database", "Talent profile pages with photo uploads", "Email & SMS audition alerts", "Mobile‑responsive website"]}, "overlapScore": 90, "howToBeatThem": {"actionSteps": ["1. Deploy an AI recommendation engine that matches talent profiles with relevant auditions in real time.", "2. Redesign the mobile UI/UX to achieve a sub‑2‑second load time and intuitive navigation.", "3. Introduce a secure video‑submission feature allowing actors to upload audition clips directly."], "recommendedTask": {"title": "Launch a micro‑influencer campaign with regional acting schools", "priority": "HIGH", "description": "Partner with 10‑15 acting institutes across Tier‑2 cities to promote BookMyAudition via workshops, social posts, and exclusive audition listings."}, "targetContentIdea": {"title": "Ultimate Guide to Finding Bollywood Auditions in 2024 – Compare Top Casting Platforms", "contentFormat": "Comparison Hub & In-Depth Guide", "targetKeyword": "Bollywood audition platforms"}, "strategicAdvantage": "Leverage AI matchmaking, mobile‑first design, and video audition capabilities to provide a faster, more personalized casting experience."}}, {"name": "Casting Bay", "domain": "castingbay.com", "overview": "An Indian casting portal that lists film, TV, and ad‑film auditions and offers subscription tools for casting directors.", "gapPoints": {"vulnerabilities": ["No integrated payment system for audition fees", "Sparse schema markup for search visibility"], "untappedOpportunities": ["Fast, AMP‑based pages for mobile search", "Rich structured data for each audition"], "missingFeaturesOrContent": ["Comprehensive audition preparation video library", "Real‑time chat between talent and casting directors"]}, "threatLevel": "DIRECT_RIVAL", "whatTheyUse": {"conversionHooks": ["Free 7‑day trial for casting directors", "Talent spotlight packages", "Monthly audition digest"], "marketingAndSeo": ["SEO for \\"casting agencies India\\" and \\"film auditions\\"", "LinkedIn outreach to production houses", "Webinars on audition preparation"], "techAndFeatures": ["Casting call listings with filters", "Talent search for casting directors", "Subscription plans for agencies", "Email newsletters"]}, "overlapScore": 88, "howToBeatThem": {"actionSteps": ["1. Implement structured data (JSON‑LD) for every audition listing to boost SERP visibility.", "2. Add a secure escrow service that lets casting directors collect audition fees directly on the platform.", "3. Produce a weekly series of high‑quality audition‑prep videos hosted on the site and YouTube."], "recommendedTask": {"title": "Create a weekly live Q&A series with top Indian casting directors", "priority": "HIGH", "description": "Host live sessions on Instagram and YouTube where casting directors answer real‑time questions, driving engagement and backlink opportunities."}, "targetContentIdea": {"title": "How to Prepare for a Bollywood Audition – Step‑by‑Step Checklist", "contentFormat": "Guide", "targetKeyword": "Bollywood audition preparation"}, "strategicAdvantage": "Offer an end‑to‑end workflow with built‑in payment escrow, rich schema for SEO, and premium video‑prep content to attract both talent and casting directors."}}, {"name": "StarNow India", "domain": "starnow.co.in", "overview": "The Indian arm of the global StarNow network, connecting talent with casting calls worldwide, including Bollywood and regional film projects.", "gapPoints": {"vulnerabilities": ["Generic global focus, lacking deep Indian market localization", "Higher pricing tiers compared with local competitors"], "untappedOpportunities": ["Multilingual interface (Hindi, Tamil, Telugu)", "Localized pricing and payment options (UPI, Paytm)"], "missingFeaturesOrContent": ["Region‑specific audition guides", "Community forums for Indian talent"]}, "threatLevel": "DIRECT_RIVAL", "whatTheyUse": {"conversionHooks": ["Premium membership for increased visibility", "Featured talent spots on homepage", "Free basic profile creation"], "marketingAndSeo": ["Broad SEO covering \\"casting calls\\" and \\"modeling jobs\\" worldwide", "Paid social campaigns on Facebook/Instagram", "Partnerships with film schools"], "techAndFeatures": ["Global talent database with AI suggestions", "Mobile app for audition alerts", "In‑app messaging between talent and casting directors", "Premium featured listings"]}, "overlapScore": 85, "howToBeatThem": {"actionSteps": ["1. Publish comparison landing pages.", "2. Target their branded keywords.", "3. Emphasize speed and affordability."], "recommendedTask": {"title": "Launch Competitor Outranking Campaign vs StarNow India", "priority": "MEDIUM", "description": "Execute SEO and content strategy to target starnow.co.in keyword gaps."}, "targetContentIdea": {"title": "Top 5 Reasons to Choose WEB Over Competitors", "contentFormat": "Comparison Hub & In-Depth Review", "targetKeyword": "StarNow India alternatives"}, "strategicAdvantage": "Deliver faster time-to-value and superior AI-assisted execution."}}], "persistedCount": 0, "executiveSummary": "Market intelligence analysis completed for web.bookmyaudition.com. Identified 3 key market rivals with direct positioning overlap and distinct strategic vulnerability gaps."}}	2026-11-18 07:18:04.559	2026-11-18 09:00:13.282
0849b9db-d0a3-48c9-8ff2-f6c98523981e	org-growthpilot-demo-01	\N	https://www.mywplan.com/	mywplan.com	UTC	61598273-2178-4b24-91e8-6a38f0da5a0a	ACTIVE	gp-verify-mywplancom	t	{"lastAiDiscoveryAt": "2026-11-18T08:57:38.449Z", "latestAiDiscovery": {"analyzedAt": "2026-11-18T08:57:38.448Z", "websiteDna": {"url": "https://www.mywplan.com/", "title": "MyWPlan is Smart Personal Finance & DIY Wealth Planning Platform", "domain": "mywplan.com", "metaDesc": "MyWPlan is a global DIY wealth-planning platform that helps individuals track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future.", "brandName": "MYWPLAN", "pageSnippet": "", "topKeywords": ["personal finance", "wealth planning", "DIY financial planning", "asset tracking", "budgeting", "financial goals"], "targetAudience": "Individuals seeking to self‑manage their finances, track assets and liabilities, and plan long‑term financial goals", "primaryIndustry": "DIY Personal Finance and Wealth Planning SaaS", "detectedHeadings": [], "primaryOfferings": ["Asset & Liability Tracking", "Goal‑Based Wealth Planning", "Budget & Expense Management"], "coreValueProposition": "A global, all‑in‑one platform that lets users track assets, liabilities, income, expenses, insurance, and life goals to build a secure financial future."}, "competitors": [{"name": "Mint", "domain": "mint.com", "overview": "Free budgeting and expense‑tracking tool that aggregates bank accounts, credit cards, and bills for consumers.", "gapPoints": {"vulnerabilities": ["Limited long‑term wealth planning tools", "No comprehensive goal‑based planning module"], "untappedOpportunities": ["Integrating insurance and life‑goal tracking", "Advanced retirement projection"], "missingFeaturesOrContent": ["Holistic net‑worth dashboard", "AI‑driven financial forecasts"]}, "threatLevel": "DIRECT_RIVAL", "whatTheyUse": {"conversionHooks": ["Free instant account sync signup", "Gamified budgeting challenges"], "marketingAndSeo": ["High‑volume keyword targeting for budgeting and credit score", "Finance‑tips content hub", "Bank partnership integrations"], "techAndFeatures": ["Automatic transaction categorization", "Bill reminders", "Free credit score monitoring"]}, "overlapScore": 88, "howToBeatThem": {"actionSteps": ["1. Publish a pillar guide comparing Mint vs MyWPlan focusing on long‑term planning.", "2. Implement an AI‑driven net‑worth forecasting tool.", "3. Run targeted PPC ads on keywords like 'wealth planning software' and 'goal based budgeting'."], "recommendedTask": {"title": "Launch a 'Financial Freedom Challenge' campaign", "priority": "HIGH", "description": "Create a 30‑day challenge encouraging users to set and track a major financial goal using MyWPlan, promoted via email and social media."}, "targetContentIdea": {"title": "Mint vs MyWPlan: Which Platform Gives You True Financial Freedom?", "contentFormat": "Comparison Hub & In-Depth Guide", "targetKeyword": "mint vs mywplan"}, "strategicAdvantage": "Offer deeper wealth‑planning and goal‑tracking features beyond budgeting, positioning MyWPlan as the only all‑in‑one DIY wealth planner."}}, {"name": "Personal Capital", "domain": "personalcapital.com", "overview": "Free financial dashboard with paid advisory services, focusing on investment tracking and retirement planning.", "gapPoints": {"vulnerabilities": ["Paid advisory services can be cost‑prohibitive", "Interface can be complex for non‑investors"], "untappedOpportunities": ["Simplified DIY planning for non‑investors", "Insurance and life‑goal modules"], "missingFeaturesOrContent": ["Comprehensive insurance tracking", "Holistic life‑goal planning"]}, "threatLevel": "DIRECT_RIVAL", "whatTheyUse": {"conversionHooks": ["Free dashboard after email signup", "Invitation to paid advisory services"], "marketingAndSeo": ["SEO for 'retirement calculator' and 'investment tracker'", "Thought‑leadership articles", "Webinars"], "techAndFeatures": ["Investment account aggregation", "Retirement planner", "Fee analyzer"]}, "overlapScore": 92, "howToBeatThem": {"actionSteps": ["1. Publish comparison landing pages.", "2. Target their branded keywords.", "3. Emphasize speed and affordability."], "recommendedTask": {"title": "Launch Competitor Outranking Campaign vs Personal Capital", "priority": "MEDIUM", "description": "Execute SEO and content strategy to target personalcapital.com keyword gaps."}, "targetContentIdea": {"title": "Top 5 Reasons to Choose MYWPLAN Over Competitors", "contentFormat": "Comparison Hub & In-Depth Review", "targetKeyword": "Personal Capital alternatives"}, "strategicAdvantage": "Deliver faster time-to-value and superior AI-assisted execution."}}], "persistedCount": 2, "executiveSummary": "Market intelligence analysis completed for mywplan.com. Identified 2 key market rivals with direct positioning overlap and distinct strategic vulnerability gaps."}}	2026-11-12 11:40:44.015	2026-11-18 09:07:33.077
\.


--
-- Name: _prisma_migrations _prisma_migrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public._prisma_migrations
    ADD CONSTRAINT _prisma_migrations_pkey PRIMARY KEY (id);


--
-- Name: ad_accounts ad_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ad_accounts
    ADD CONSTRAINT ad_accounts_pkey PRIMARY KEY (id);


--
-- Name: ad_daily_metrics ad_daily_metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ad_daily_metrics
    ADD CONSTRAINT ad_daily_metrics_pkey PRIMARY KEY (id);


--
-- Name: analytics_daily analytics_daily_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_daily
    ADD CONSTRAINT analytics_daily_pkey PRIMARY KEY (id);


--
-- Name: approvals approvals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approvals
    ADD CONSTRAINT approvals_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: backlink_history backlink_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.backlink_history
    ADD CONSTRAINT backlink_history_pkey PRIMARY KEY (id);


--
-- Name: backlinks backlinks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.backlinks
    ADD CONSTRAINT backlinks_pkey PRIMARY KEY (id);


--
-- Name: brands brands_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brands
    ADD CONSTRAINT brands_pkey PRIMARY KEY (id);


--
-- Name: campaigns campaigns_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campaigns
    ADD CONSTRAINT campaigns_pkey PRIMARY KEY (id);


--
-- Name: competitor_analysis_runs competitor_analysis_runs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_analysis_runs
    ADD CONSTRAINT competitor_analysis_runs_pkey PRIMARY KEY (id);


--
-- Name: competitor_backlink_gaps competitor_backlink_gaps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_backlink_gaps
    ADD CONSTRAINT competitor_backlink_gaps_pkey PRIMARY KEY (id);


--
-- Name: competitor_content_audits competitor_content_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_content_audits
    ADD CONSTRAINT competitor_content_audits_pkey PRIMARY KEY (id);


--
-- Name: competitor_domains competitor_domains_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_domains
    ADD CONSTRAINT competitor_domains_pkey PRIMARY KEY (id);


--
-- Name: competitor_keyword_rankings competitor_keyword_rankings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_keyword_rankings
    ADD CONSTRAINT competitor_keyword_rankings_pkey PRIMARY KEY (id);


--
-- Name: competitor_opportunities competitor_opportunities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_opportunities
    ADD CONSTRAINT competitor_opportunities_pkey PRIMARY KEY (id);


--
-- Name: content_activity_logs content_activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_activity_logs
    ADD CONSTRAINT content_activity_logs_pkey PRIMARY KEY (id);


--
-- Name: content_approvals content_approvals_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_approvals
    ADD CONSTRAINT content_approvals_pkey PRIMARY KEY (id);


--
-- Name: content_assignments content_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_assignments
    ADD CONSTRAINT content_assignments_pkey PRIMARY KEY (id);


--
-- Name: content_comments content_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_comments
    ADD CONSTRAINT content_comments_pkey PRIMARY KEY (id);


--
-- Name: content_items content_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_items
    ADD CONSTRAINT content_items_pkey PRIMARY KEY (id);


--
-- Name: content_revisions content_revisions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_revisions
    ADD CONSTRAINT content_revisions_pkey PRIMARY KEY (id);


--
-- Name: content_tag_relations content_tag_relations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_tag_relations
    ADD CONSTRAINT content_tag_relations_pkey PRIMARY KEY (content_item_id, tag_id);


--
-- Name: content_tags content_tags_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_tags
    ADD CONSTRAINT content_tags_pkey PRIMARY KEY (id);


--
-- Name: content_versions content_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_versions
    ADD CONSTRAINT content_versions_pkey PRIMARY KEY (id);


--
-- Name: crawl_pages crawl_pages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.crawl_pages
    ADD CONSTRAINT crawl_pages_pkey PRIMARY KEY (id);


--
-- Name: crawl_runs crawl_runs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.crawl_runs
    ADD CONSTRAINT crawl_runs_pkey PRIMARY KEY (id);


--
-- Name: integrations integrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.integrations
    ADD CONSTRAINT integrations_pkey PRIMARY KEY (id);


--
-- Name: keyword_observations keyword_observations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.keyword_observations
    ADD CONSTRAINT keyword_observations_pkey PRIMARY KEY (id);


--
-- Name: keywords keywords_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.keywords
    ADD CONSTRAINT keywords_pkey PRIMARY KEY (id);


--
-- Name: memberships memberships_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.memberships
    ADD CONSTRAINT memberships_pkey PRIMARY KEY (id);


--
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);


--
-- Name: outreach_prospects outreach_prospects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.outreach_prospects
    ADD CONSTRAINT outreach_prospects_pkey PRIMARY KEY (id);


--
-- Name: recommendations recommendations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recommendations
    ADD CONSTRAINT recommendations_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: report_runs report_runs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.report_runs
    ADD CONSTRAINT report_runs_pkey PRIMARY KEY (id);


--
-- Name: reports reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_pkey PRIMARY KEY (id);


--
-- Name: seo_issues seo_issues_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.seo_issues
    ADD CONSTRAINT seo_issues_pkey PRIMARY KEY (id);


--
-- Name: social_accounts social_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_accounts
    ADD CONSTRAINT social_accounts_pkey PRIMARY KEY (id);


--
-- Name: social_credentials social_credentials_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_credentials
    ADD CONSTRAINT social_credentials_pkey PRIMARY KEY (id);


--
-- Name: social_media_assets social_media_assets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_media_assets
    ADD CONSTRAINT social_media_assets_pkey PRIMARY KEY (id);


--
-- Name: social_post_metrics social_post_metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_post_metrics
    ADD CONSTRAINT social_post_metrics_pkey PRIMARY KEY (id);


--
-- Name: social_post_targets social_post_targets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_post_targets
    ADD CONSTRAINT social_post_targets_pkey PRIMARY KEY (id);


--
-- Name: social_posts social_posts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_posts
    ADD CONSTRAINT social_posts_pkey PRIMARY KEY (id);


--
-- Name: sync_runs sync_runs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sync_runs
    ADD CONSTRAINT sync_runs_pkey PRIMARY KEY (id);


--
-- Name: tasks tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: websites websites_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.websites
    ADD CONSTRAINT websites_pkey PRIMARY KEY (id);


--
-- Name: ad_daily_metrics_ad_account_id_campaign_id_date_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ad_daily_metrics_ad_account_id_campaign_id_date_key ON public.ad_daily_metrics USING btree (ad_account_id, campaign_id, date);


--
-- Name: analytics_daily_website_id_source_date_dimensions_hash_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX analytics_daily_website_id_source_date_dimensions_hash_key ON public.analytics_daily USING btree (website_id, source, date, dimensions_hash);


--
-- Name: analytics_daily_website_id_source_date_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX analytics_daily_website_id_source_date_idx ON public.analytics_daily USING btree (website_id, source, date);


--
-- Name: audit_logs_organization_id_occurred_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX audit_logs_organization_id_occurred_at_idx ON public.audit_logs USING btree (organization_id, occurred_at);


--
-- Name: backlink_history_backlink_id_recorded_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX backlink_history_backlink_id_recorded_at_idx ON public.backlink_history USING btree (backlink_id, recorded_at);


--
-- Name: backlinks_organization_id_website_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX backlinks_organization_id_website_id_status_idx ON public.backlinks USING btree (organization_id, website_id, status);


--
-- Name: backlinks_website_id_source_domain_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX backlinks_website_id_source_domain_idx ON public.backlinks USING btree (website_id, source_domain);


--
-- Name: backlinks_website_id_source_url_target_url_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX backlinks_website_id_source_url_target_url_key ON public.backlinks USING btree (website_id, source_url, target_url);


--
-- Name: backlinks_website_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX backlinks_website_id_status_idx ON public.backlinks USING btree (website_id, status);


--
-- Name: competitor_analysis_runs_competitor_domain_id_analysis_type_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_analysis_runs_competitor_domain_id_analysis_type_idx ON public.competitor_analysis_runs USING btree (competitor_domain_id, analysis_type);


--
-- Name: competitor_analysis_runs_website_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_analysis_runs_website_id_status_idx ON public.competitor_analysis_runs USING btree (website_id, status);


--
-- Name: competitor_backlink_gaps_competitor_domain_id_domain_authority_; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_backlink_gaps_competitor_domain_id_domain_authority_ ON public.competitor_backlink_gaps USING btree (competitor_domain_id, domain_authority);


--
-- Name: competitor_backlink_gaps_competitor_domain_id_referring_domain_; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX competitor_backlink_gaps_competitor_domain_id_referring_domain_ ON public.competitor_backlink_gaps USING btree (competitor_domain_id, referring_domain);


--
-- Name: competitor_content_audits_competitor_domain_id_crawl_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_content_audits_competitor_domain_id_crawl_status_idx ON public.competitor_content_audits USING btree (competitor_domain_id, crawl_status);


--
-- Name: competitor_content_audits_competitor_domain_id_keyword_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_content_audits_competitor_domain_id_keyword_idx ON public.competitor_content_audits USING btree (competitor_domain_id, keyword);


--
-- Name: competitor_domains_organization_id_website_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_domains_organization_id_website_id_idx ON public.competitor_domains USING btree (organization_id, website_id);


--
-- Name: competitor_domains_website_id_domain_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX competitor_domains_website_id_domain_key ON public.competitor_domains USING btree (website_id, domain);


--
-- Name: competitor_domains_website_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_domains_website_id_status_idx ON public.competitor_domains USING btree (website_id, status);


--
-- Name: competitor_keyword_rankings_competitor_domain_id_gap_category_i; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_keyword_rankings_competitor_domain_id_gap_category_i ON public.competitor_keyword_rankings USING btree (competitor_domain_id, gap_category);


--
-- Name: competitor_keyword_rankings_competitor_domain_id_keyword_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_keyword_rankings_competitor_domain_id_keyword_idx ON public.competitor_keyword_rankings USING btree (competitor_domain_id, keyword);


--
-- Name: competitor_keyword_rankings_competitor_domain_id_observed_at_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_keyword_rankings_competitor_domain_id_observed_at_id ON public.competitor_keyword_rankings USING btree (competitor_domain_id, observed_at);


--
-- Name: competitor_opportunities_deduplication_key_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_opportunities_deduplication_key_idx ON public.competitor_opportunities USING btree (deduplication_key);


--
-- Name: competitor_opportunities_organization_id_website_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_opportunities_organization_id_website_id_status_idx ON public.competitor_opportunities USING btree (organization_id, website_id, status);


--
-- Name: competitor_opportunities_website_id_opportunity_score_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX competitor_opportunities_website_id_opportunity_score_idx ON public.competitor_opportunities USING btree (website_id, opportunity_score);


--
-- Name: content_activity_logs_content_item_id_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX content_activity_logs_content_item_id_created_at_idx ON public.content_activity_logs USING btree (content_item_id, created_at);


--
-- Name: content_approvals_content_item_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX content_approvals_content_item_id_status_idx ON public.content_approvals USING btree (content_item_id, status);


--
-- Name: content_assignments_content_item_id_user_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX content_assignments_content_item_id_user_id_idx ON public.content_assignments USING btree (content_item_id, user_id);


--
-- Name: content_comments_content_item_id_is_resolved_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX content_comments_content_item_id_is_resolved_idx ON public.content_comments USING btree (content_item_id, is_resolved);


--
-- Name: content_items_organization_id_brand_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX content_items_organization_id_brand_id_idx ON public.content_items USING btree (organization_id, brand_id);


--
-- Name: content_items_organization_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX content_items_organization_id_status_idx ON public.content_items USING btree (organization_id, status);


--
-- Name: content_items_organization_id_website_id_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX content_items_organization_id_website_id_idx ON public.content_items USING btree (organization_id, website_id);


--
-- Name: content_revisions_content_item_id_version_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX content_revisions_content_item_id_version_idx ON public.content_revisions USING btree (content_item_id, version);


--
-- Name: content_tags_organization_id_name_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX content_tags_organization_id_name_key ON public.content_tags USING btree (organization_id, name);


--
-- Name: keyword_observations_keyword_id_date_location_device_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX keyword_observations_keyword_id_date_location_device_key ON public.keyword_observations USING btree (keyword_id, date, location, device);


--
-- Name: memberships_organization_id_user_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX memberships_organization_id_user_id_key ON public.memberships USING btree (organization_id, user_id);


--
-- Name: organizations_slug_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX organizations_slug_key ON public.organizations USING btree (slug);


--
-- Name: recommendations_deduplication_key_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX recommendations_deduplication_key_idx ON public.recommendations USING btree (deduplication_key);


--
-- Name: recommendations_organization_id_category_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX recommendations_organization_id_category_idx ON public.recommendations USING btree (organization_id, category);


--
-- Name: recommendations_organization_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX recommendations_organization_id_status_idx ON public.recommendations USING btree (organization_id, status);


--
-- Name: recommendations_organization_id_website_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX recommendations_organization_id_website_id_status_idx ON public.recommendations USING btree (organization_id, website_id, status);


--
-- Name: refresh_tokens_token_hash_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX refresh_tokens_token_hash_key ON public.refresh_tokens USING btree (token_hash);


--
-- Name: refresh_tokens_user_id_family_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX refresh_tokens_user_id_family_idx ON public.refresh_tokens USING btree (user_id, family);


--
-- Name: seo_issues_website_id_status_severity_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX seo_issues_website_id_status_severity_idx ON public.seo_issues USING btree (website_id, status, severity);


--
-- Name: social_accounts_organization_id_platform_external_account_i_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX social_accounts_organization_id_platform_external_account_i_key ON public.social_accounts USING btree (organization_id, platform, external_account_id);


--
-- Name: social_accounts_organization_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX social_accounts_organization_id_status_idx ON public.social_accounts USING btree (organization_id, status);


--
-- Name: social_credentials_social_account_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX social_credentials_social_account_id_key ON public.social_credentials USING btree (social_account_id);


--
-- Name: social_media_assets_organization_id_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX social_media_assets_organization_id_created_at_idx ON public.social_media_assets USING btree (organization_id, created_at);


--
-- Name: social_post_metrics_post_id_synced_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX social_post_metrics_post_id_synced_at_idx ON public.social_post_metrics USING btree (post_id, synced_at);


--
-- Name: social_post_targets_idempotency_key_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX social_post_targets_idempotency_key_key ON public.social_post_targets USING btree (idempotency_key);


--
-- Name: social_post_targets_post_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX social_post_targets_post_id_status_idx ON public.social_post_targets USING btree (post_id, status);


--
-- Name: social_posts_organization_id_status_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX social_posts_organization_id_status_idx ON public.social_posts USING btree (organization_id, status);


--
-- Name: social_posts_scheduled_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX social_posts_scheduled_at_idx ON public.social_posts USING btree (scheduled_at);


--
-- Name: tasks_organization_id_status_priority_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX tasks_organization_id_status_priority_idx ON public.tasks USING btree (organization_id, status, priority);


--
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- Name: websites_organization_id_domain_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX websites_organization_id_domain_key ON public.websites USING btree (organization_id, domain);


--
-- Name: ad_accounts ad_accounts_integration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ad_accounts
    ADD CONSTRAINT ad_accounts_integration_id_fkey FOREIGN KEY (integration_id) REFERENCES public.integrations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: ad_daily_metrics ad_daily_metrics_ad_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ad_daily_metrics
    ADD CONSTRAINT ad_daily_metrics_ad_account_id_fkey FOREIGN KEY (ad_account_id) REFERENCES public.ad_accounts(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: analytics_daily analytics_daily_website_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.analytics_daily
    ADD CONSTRAINT analytics_daily_website_id_fkey FOREIGN KEY (website_id) REFERENCES public.websites(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: approvals approvals_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.approvals
    ADD CONSTRAINT approvals_reviewer_id_fkey FOREIGN KEY (reviewer_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: audit_logs audit_logs_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: audit_logs audit_logs_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: backlink_history backlink_history_backlink_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.backlink_history
    ADD CONSTRAINT backlink_history_backlink_id_fkey FOREIGN KEY (backlink_id) REFERENCES public.backlinks(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: backlinks backlinks_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.backlinks
    ADD CONSTRAINT backlinks_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: backlinks backlinks_website_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.backlinks
    ADD CONSTRAINT backlinks_website_id_fkey FOREIGN KEY (website_id) REFERENCES public.websites(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: brands brands_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.brands
    ADD CONSTRAINT brands_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: campaigns campaigns_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campaigns
    ADD CONSTRAINT campaigns_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: campaigns campaigns_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.campaigns
    ADD CONSTRAINT campaigns_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: competitor_analysis_runs competitor_analysis_runs_competitor_domain_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_analysis_runs
    ADD CONSTRAINT competitor_analysis_runs_competitor_domain_id_fkey FOREIGN KEY (competitor_domain_id) REFERENCES public.competitor_domains(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: competitor_analysis_runs competitor_analysis_runs_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_analysis_runs
    ADD CONSTRAINT competitor_analysis_runs_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: competitor_analysis_runs competitor_analysis_runs_website_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_analysis_runs
    ADD CONSTRAINT competitor_analysis_runs_website_id_fkey FOREIGN KEY (website_id) REFERENCES public.websites(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: competitor_backlink_gaps competitor_backlink_gaps_competitor_domain_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_backlink_gaps
    ADD CONSTRAINT competitor_backlink_gaps_competitor_domain_id_fkey FOREIGN KEY (competitor_domain_id) REFERENCES public.competitor_domains(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: competitor_content_audits competitor_content_audits_competitor_domain_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_content_audits
    ADD CONSTRAINT competitor_content_audits_competitor_domain_id_fkey FOREIGN KEY (competitor_domain_id) REFERENCES public.competitor_domains(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: competitor_domains competitor_domains_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_domains
    ADD CONSTRAINT competitor_domains_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: competitor_domains competitor_domains_website_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_domains
    ADD CONSTRAINT competitor_domains_website_id_fkey FOREIGN KEY (website_id) REFERENCES public.websites(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: competitor_keyword_rankings competitor_keyword_rankings_competitor_domain_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_keyword_rankings
    ADD CONSTRAINT competitor_keyword_rankings_competitor_domain_id_fkey FOREIGN KEY (competitor_domain_id) REFERENCES public.competitor_domains(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: competitor_opportunities competitor_opportunities_competitor_domain_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_opportunities
    ADD CONSTRAINT competitor_opportunities_competitor_domain_id_fkey FOREIGN KEY (competitor_domain_id) REFERENCES public.competitor_domains(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: competitor_opportunities competitor_opportunities_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_opportunities
    ADD CONSTRAINT competitor_opportunities_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: competitor_opportunities competitor_opportunities_website_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.competitor_opportunities
    ADD CONSTRAINT competitor_opportunities_website_id_fkey FOREIGN KEY (website_id) REFERENCES public.websites(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_activity_logs content_activity_logs_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_activity_logs
    ADD CONSTRAINT content_activity_logs_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: content_activity_logs content_activity_logs_content_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_activity_logs
    ADD CONSTRAINT content_activity_logs_content_item_id_fkey FOREIGN KEY (content_item_id) REFERENCES public.content_items(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_approvals content_approvals_content_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_approvals
    ADD CONSTRAINT content_approvals_content_item_id_fkey FOREIGN KEY (content_item_id) REFERENCES public.content_items(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_approvals content_approvals_requested_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_approvals
    ADD CONSTRAINT content_approvals_requested_by_id_fkey FOREIGN KEY (requested_by_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: content_approvals content_approvals_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_approvals
    ADD CONSTRAINT content_approvals_reviewer_id_fkey FOREIGN KEY (reviewer_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: content_assignments content_assignments_assigned_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_assignments
    ADD CONSTRAINT content_assignments_assigned_by_id_fkey FOREIGN KEY (assigned_by_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: content_assignments content_assignments_content_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_assignments
    ADD CONSTRAINT content_assignments_content_item_id_fkey FOREIGN KEY (content_item_id) REFERENCES public.content_items(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_assignments content_assignments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_assignments
    ADD CONSTRAINT content_assignments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_comments content_comments_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_comments
    ADD CONSTRAINT content_comments_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_comments content_comments_content_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_comments
    ADD CONSTRAINT content_comments_content_item_id_fkey FOREIGN KEY (content_item_id) REFERENCES public.content_items(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_comments content_comments_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_comments
    ADD CONSTRAINT content_comments_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.content_comments(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_comments content_comments_resolved_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_comments
    ADD CONSTRAINT content_comments_resolved_by_id_fkey FOREIGN KEY (resolved_by_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: content_items content_items_brand_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_items
    ADD CONSTRAINT content_items_brand_id_fkey FOREIGN KEY (brand_id) REFERENCES public.brands(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: content_items content_items_campaign_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_items
    ADD CONSTRAINT content_items_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES public.campaigns(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: content_items content_items_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_items
    ADD CONSTRAINT content_items_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_items content_items_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_items
    ADD CONSTRAINT content_items_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: content_items content_items_website_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_items
    ADD CONSTRAINT content_items_website_id_fkey FOREIGN KEY (website_id) REFERENCES public.websites(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: content_revisions content_revisions_content_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_revisions
    ADD CONSTRAINT content_revisions_content_item_id_fkey FOREIGN KEY (content_item_id) REFERENCES public.content_items(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_revisions content_revisions_editor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_revisions
    ADD CONSTRAINT content_revisions_editor_id_fkey FOREIGN KEY (editor_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: content_tag_relations content_tag_relations_content_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_tag_relations
    ADD CONSTRAINT content_tag_relations_content_item_id_fkey FOREIGN KEY (content_item_id) REFERENCES public.content_items(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_tag_relations content_tag_relations_tag_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_tag_relations
    ADD CONSTRAINT content_tag_relations_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.content_tags(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_tags content_tags_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_tags
    ADD CONSTRAINT content_tags_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_versions content_versions_content_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_versions
    ADD CONSTRAINT content_versions_content_item_id_fkey FOREIGN KEY (content_item_id) REFERENCES public.content_items(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: content_versions content_versions_editor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_versions
    ADD CONSTRAINT content_versions_editor_id_fkey FOREIGN KEY (editor_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: crawl_pages crawl_pages_crawl_run_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.crawl_pages
    ADD CONSTRAINT crawl_pages_crawl_run_id_fkey FOREIGN KEY (crawl_run_id) REFERENCES public.crawl_runs(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: crawl_runs crawl_runs_website_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.crawl_runs
    ADD CONSTRAINT crawl_runs_website_id_fkey FOREIGN KEY (website_id) REFERENCES public.websites(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: integrations integrations_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.integrations
    ADD CONSTRAINT integrations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: keyword_observations keyword_observations_keyword_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.keyword_observations
    ADD CONSTRAINT keyword_observations_keyword_id_fkey FOREIGN KEY (keyword_id) REFERENCES public.keywords(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: keywords keywords_website_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.keywords
    ADD CONSTRAINT keywords_website_id_fkey FOREIGN KEY (website_id) REFERENCES public.websites(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: memberships memberships_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.memberships
    ADD CONSTRAINT memberships_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: memberships memberships_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.memberships
    ADD CONSTRAINT memberships_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: outreach_prospects outreach_prospects_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.outreach_prospects
    ADD CONSTRAINT outreach_prospects_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: outreach_prospects outreach_prospects_website_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.outreach_prospects
    ADD CONSTRAINT outreach_prospects_website_id_fkey FOREIGN KEY (website_id) REFERENCES public.websites(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: recommendations recommendations_accepted_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recommendations
    ADD CONSTRAINT recommendations_accepted_task_id_fkey FOREIGN KEY (accepted_task_id) REFERENCES public.tasks(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: recommendations recommendations_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recommendations
    ADD CONSTRAINT recommendations_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: recommendations recommendations_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recommendations
    ADD CONSTRAINT recommendations_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: recommendations recommendations_website_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recommendations
    ADD CONSTRAINT recommendations_website_id_fkey FOREIGN KEY (website_id) REFERENCES public.websites(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: refresh_tokens refresh_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: report_runs report_runs_report_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.report_runs
    ADD CONSTRAINT report_runs_report_id_fkey FOREIGN KEY (report_id) REFERENCES public.reports(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: reports reports_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: seo_issues seo_issues_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.seo_issues
    ADD CONSTRAINT seo_issues_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: seo_issues seo_issues_website_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.seo_issues
    ADD CONSTRAINT seo_issues_website_id_fkey FOREIGN KEY (website_id) REFERENCES public.websites(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: social_accounts social_accounts_brand_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_accounts
    ADD CONSTRAINT social_accounts_brand_id_fkey FOREIGN KEY (brand_id) REFERENCES public.brands(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: social_accounts social_accounts_connected_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_accounts
    ADD CONSTRAINT social_accounts_connected_by_id_fkey FOREIGN KEY (connected_by_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: social_accounts social_accounts_integration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_accounts
    ADD CONSTRAINT social_accounts_integration_id_fkey FOREIGN KEY (integration_id) REFERENCES public.integrations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: social_accounts social_accounts_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_accounts
    ADD CONSTRAINT social_accounts_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: social_credentials social_credentials_social_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_credentials
    ADD CONSTRAINT social_credentials_social_account_id_fkey FOREIGN KEY (social_account_id) REFERENCES public.social_accounts(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: social_media_assets social_media_assets_brand_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_media_assets
    ADD CONSTRAINT social_media_assets_brand_id_fkey FOREIGN KEY (brand_id) REFERENCES public.brands(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: social_media_assets social_media_assets_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_media_assets
    ADD CONSTRAINT social_media_assets_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: social_post_metrics social_post_metrics_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_post_metrics
    ADD CONSTRAINT social_post_metrics_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.social_posts(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: social_post_metrics social_post_metrics_target_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_post_metrics
    ADD CONSTRAINT social_post_metrics_target_id_fkey FOREIGN KEY (target_id) REFERENCES public.social_post_targets(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: social_post_targets social_post_targets_post_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_post_targets
    ADD CONSTRAINT social_post_targets_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.social_posts(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: social_post_targets social_post_targets_social_account_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_post_targets
    ADD CONSTRAINT social_post_targets_social_account_id_fkey FOREIGN KEY (social_account_id) REFERENCES public.social_accounts(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: social_posts social_posts_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_posts
    ADD CONSTRAINT social_posts_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: social_posts social_posts_brand_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_posts
    ADD CONSTRAINT social_posts_brand_id_fkey FOREIGN KEY (brand_id) REFERENCES public.brands(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: social_posts social_posts_campaign_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_posts
    ADD CONSTRAINT social_posts_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES public.campaigns(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: social_posts social_posts_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_posts
    ADD CONSTRAINT social_posts_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: social_posts social_posts_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.social_posts
    ADD CONSTRAINT social_posts_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: sync_runs sync_runs_integration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sync_runs
    ADD CONSTRAINT sync_runs_integration_id_fkey FOREIGN KEY (integration_id) REFERENCES public.integrations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: tasks tasks_assignee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_assignee_id_fkey FOREIGN KEY (assignee_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: tasks tasks_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: tasks tasks_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: websites websites_brand_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.websites
    ADD CONSTRAINT websites_brand_id_fkey FOREIGN KEY (brand_id) REFERENCES public.brands(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: websites websites_organization_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.websites
    ADD CONSTRAINT websites_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- Name: websites websites_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.websites
    ADD CONSTRAINT websites_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--

\unrestrict 5QGaamRpINNWIvfWXoGcjumKUfYBArUbfdk87e2aUdRdP6U0e916NcW4RGP2i5A


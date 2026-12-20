-- Propzoria database schema (PostgreSQL). Run once on an empty database: psql "$DATABASE_URL" -f scripts/schema.sql

CREATE TABLE IF NOT EXISTS users (
  id SERIAL NOT NULL,
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  agency text,
  role text NOT NULL DEFAULT 'dealer'::text,
  pass_hash text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  status text NOT NULL DEFAULT 'active'::text,
  verified boolean NOT NULL DEFAULT false,
  city text,
  country text DEFAULT 'PK'::text,
  bio text,
  website text,
  last_login timestamp with time zone,
  CONSTRAINT users_email_key UNIQUE (email),
  CONSTRAINT users_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS plans (
  code text NOT NULL,
  kind text NOT NULL,
  name text NOT NULL,
  audience text[] DEFAULT '{}'::text[],
  price integer NOT NULL DEFAULT 0,
  period_days integer NOT NULL DEFAULT 30,
  max_ads integer,
  featured_credits integer NOT NULL DEFAULT 0,
  perks jsonb DEFAULT '[]'::jsonb,
  description text,
  active boolean NOT NULL DEFAULT true,
  sort integer DEFAULT 0,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT plans_pkey PRIMARY KEY (code)
);

CREATE TABLE IF NOT EXISTS settings (
  key text NOT NULL,
  value jsonb NOT NULL,
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT settings_pkey PRIMARY KEY (key)
);

CREATE TABLE IF NOT EXISTS listings (
  id SERIAL NOT NULL,
  user_id integer,
  purpose text NOT NULL,
  type text NOT NULL,
  society_id integer,
  society_name text NOT NULL,
  title text NOT NULL,
  marla numeric NOT NULL,
  price bigint NOT NULL,
  beds integer DEFAULT 0,
  baths integer DEFAULT 0,
  phone text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'pending'::text,
  featured_until timestamp with time zone,
  views integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  country text DEFAULT 'PK'::text,
  city text DEFAULT 'Lahore'::text,
  currency text DEFAULT 'PKR'::text,
  orig_price numeric,
  area_value numeric,
  area_unit text DEFAULT 'marla'::text,
  updated_at timestamp with time zone,
  CONSTRAINT listings_pkey PRIMARY KEY (id),
  CONSTRAINT listings_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS listings_status_society_id_idx ON public.listings USING btree (status, society_id);
CREATE INDEX IF NOT EXISTS listings_user_id_idx ON public.listings USING btree (user_id);

CREATE TABLE IF NOT EXISTS images (
  id SERIAL NOT NULL,
  listing_id integer,
  mime text NOT NULL,
  data bytea NOT NULL,
  sort integer DEFAULT 0,
  CONSTRAINT images_pkey PRIMARY KEY (id),
  CONSTRAINT images_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS images_listing_id_idx ON public.images USING btree (listing_id);

CREATE TABLE IF NOT EXISTS classifieds (
  id SERIAL NOT NULL,
  user_id integer NOT NULL,
  cat text NOT NULL,
  sub text NOT NULL,
  title text NOT NULL,
  price bigint NOT NULL,
  unit text DEFAULT ''::text,
  city text NOT NULL,
  area text NOT NULL,
  fields jsonb DEFAULT '{}'::jsonb,
  description text DEFAULT ''::text,
  phone text,
  status text NOT NULL DEFAULT 'pending'::text,
  views integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  expires_at timestamp with time zone DEFAULT (now() + '30 days'::interval),
  CONSTRAINT classifieds_pkey PRIMARY KEY (id),
  CONSTRAINT classifieds_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS classifieds_status_idx ON public.classifieds USING btree (status, cat, created_at DESC);

CREATE TABLE IF NOT EXISTS cl_images (
  id SERIAL NOT NULL,
  ad_id integer NOT NULL,
  mime text NOT NULL,
  data bytea NOT NULL,
  sort integer DEFAULT 0,
  CONSTRAINT cl_images_pkey PRIMARY KEY (id),
  CONSTRAINT cl_images_ad_id_fkey FOREIGN KEY (ad_id) REFERENCES classifieds(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS leads (
  id SERIAL NOT NULL,
  kind text NOT NULL,
  ref_id text,
  ref_title text,
  ref_url text,
  owner_id integer,
  sender_id integer,
  name text NOT NULL,
  phone text,
  email text,
  message text,
  status text NOT NULL DEFAULT 'new'::text,
  note text,
  ip text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone,
  CONSTRAINT leads_pkey PRIMARY KEY (id),
  CONSTRAINT leads_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT leads_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS leads_owner_idx ON public.leads USING btree (owner_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS favorites (
  user_id integer NOT NULL,
  ref text NOT NULL,
  title text,
  url text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT favorites_pkey PRIMARY KEY (user_id, ref),
  CONSTRAINT favorites_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS saved_searches (
  id SERIAL NOT NULL,
  user_id integer NOT NULL,
  name text NOT NULL,
  url text NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT saved_searches_pkey PRIMARY KEY (id),
  CONSTRAINT saved_searches_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id SERIAL NOT NULL,
  user_id integer NOT NULL,
  plan_code text NOT NULL,
  status text NOT NULL DEFAULT 'active'::text,
  starts_at timestamp with time zone DEFAULT now(),
  ends_at timestamp with time zone NOT NULL,
  credits_left integer NOT NULL DEFAULT 0,
  order_id integer,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT subscriptions_pkey PRIMARY KEY (id),
  CONSTRAINT subscriptions_plan_code_fkey FOREIGN KEY (plan_code) REFERENCES plans(code),
  CONSTRAINT subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS subs_user_idx ON public.subscriptions USING btree (user_id, ends_at DESC);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL NOT NULL,
  user_id integer,
  plan text NOT NULL,
  listing_id integer,
  society_id integer,
  banner_title text,
  banner_text text,
  banner_link text,
  amount integer NOT NULL,
  method text NOT NULL,
  txn_ref text NOT NULL,
  status text NOT NULL DEFAULT 'pending'::text,
  starts_at timestamp with time zone,
  ends_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  kind text,
  invoice_no text,
  tax integer DEFAULT 0,
  total integer,
  plan_name text,
  period_days integer,
  paid_at timestamp with time zone,
  notes text,
  CONSTRAINT orders_pkey PRIMARY KEY (id),
  CONSTRAINT orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT orders_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS orders_status_plan_society_id_idx ON public.orders USING btree (status, plan, society_id);

CREATE TABLE IF NOT EXISTS dev_projects (
  id SERIAL NOT NULL,
  user_id integer NOT NULL,
  name text NOT NULL,
  country text DEFAULT 'PK'::text,
  city text NOT NULL,
  location text,
  kind text,
  stage text,
  authority text,
  approval_ref text,
  units jsonb DEFAULT '[]'::jsonb,
  price_min bigint,
  price_max bigint,
  currency text DEFAULT 'PKR'::text,
  plan jsonb DEFAULT '{}'::jsonb,
  amenities text[] DEFAULT '{}'::text[],
  description text,
  website text,
  video text,
  lat numeric,
  lng numeric,
  status text NOT NULL DEFAULT 'pending'::text,
  views integer DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone,
  CONSTRAINT dev_projects_pkey PRIMARY KEY (id),
  CONSTRAINT dev_projects_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS dp_status_idx ON public.dev_projects USING btree (status, created_at DESC);

CREATE TABLE IF NOT EXISTS dp_images (
  id SERIAL NOT NULL,
  project_id integer NOT NULL,
  mime text NOT NULL,
  data bytea NOT NULL,
  tag text DEFAULT 'photo'::text,
  sort integer DEFAULT 0,
  CONSTRAINT dp_images_pkey PRIMARY KEY (id),
  CONSTRAINT dp_images_project_id_fkey FOREIGN KEY (project_id) REFERENCES dev_projects(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS push_subs (
  id SERIAL NOT NULL,
  user_id integer NOT NULL,
  endpoint text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  ua text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  last_ok timestamp with time zone,
  CONSTRAINT push_subs_endpoint_key UNIQUE (endpoint),
  CONSTRAINT push_subs_pkey PRIMARY KEY (id),
  CONSTRAINT push_subs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS push_subs_user ON public.push_subs USING btree (user_id);

CREATE TABLE IF NOT EXISTS password_resets (
  token_hash text NOT NULL,
  user_id integer NOT NULL,
  created_by integer,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone NOT NULL,
  used_at timestamp with time zone,
  CONSTRAINT password_resets_pkey PRIMARY KEY (token_hash),
  CONSTRAINT password_resets_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS password_resets_user ON public.password_resets USING btree (user_id);

CREATE TABLE IF NOT EXISTS audit_log (
  id SERIAL NOT NULL,
  actor_id integer,
  actor_name text,
  action text NOT NULL,
  target text,
  meta jsonb,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT audit_log_pkey PRIMARY KEY (id),
  CONSTRAINT audit_log_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS audit_created_idx ON public.audit_log USING btree (created_at DESC);


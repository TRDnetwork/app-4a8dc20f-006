-- TaskFlow Dark - Task Manager Schema
-- All tables prefixed with app_dcae_

-- User profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS app_dcae_profiles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    username text,
    full_name text,
    avatar_url text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Enable RLS on profiles
ALTER TABLE app_dcae_profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own profile" ON app_dcae_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON app_dcae_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON app_dcae_profiles;
DROP POLICY IF EXISTS "Users can delete own profile" ON app_dcae_profiles;

-- Create RLS policies for profiles
CREATE POLICY "Users can view own profile" ON app_dcae_profiles
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile" ON app_dcae_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON app_dcae_profiles
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own profile" ON app_dcae_profiles
    FOR DELETE USING (auth.uid() = user_id);

-- Tasks table
CREATE TABLE IF NOT EXISTS app_dcae_tasks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title text NOT NULL,
    priority text NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
    is_completed boolean DEFAULT false,
    due_date timestamptz,
    description text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Enable RLS on tasks
ALTER TABLE app_dcae_tasks ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own tasks" ON app_dcae_tasks;
DROP POLICY IF EXISTS "Users can insert own tasks" ON app_dcae_tasks;
DROP POLICY IF EXISTS "Users can update own tasks" ON app_dcae_tasks;
DROP POLICY IF EXISTS "Users can delete own tasks" ON app_dcae_tasks;

-- Create RLS policies for tasks
CREATE POLICY "Users can view own tasks" ON app_dcae_tasks
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own tasks" ON app_dcae_tasks
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own tasks" ON app_dcae_tasks
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own tasks" ON app_dcae_tasks
    FOR DELETE USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_app_dcae_tasks_user_id ON app_dcae_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_app_dcae_tasks_priority ON app_dcae_tasks(priority);
CREATE INDEX IF NOT EXISTS idx_app_dcae_tasks_is_completed ON app_dcae_tasks(is_completed);
CREATE INDEX IF NOT EXISTS idx_app_dcae_tasks_created_at ON app_dcae_tasks(created_at DESC);

-- Create index for profiles
CREATE INDEX IF NOT EXISTS idx_app_dcae_profiles_user_id ON app_dcae_profiles(user_id);

-- Add tasks table to realtime publication for live updates
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'app_dcae_tasks'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.app_dcae_tasks;
    END IF;
END $$;

-- Add profiles table to realtime publication
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'app_dcae_profiles'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.app_dcae_profiles;
    END IF;
END $$;

-- Create storage bucket for task attachments
INSERT INTO storage.buckets (id, name, public)
VALUES ('app_dcae_attachments', 'app_dcae_attachments', false)
ON CONFLICT (id) DO NOTHING;

-- Drop existing storage policies if they exist
DROP POLICY IF EXISTS "Users can upload own attachments" ON storage.objects;
DROP POLICY IF EXISTS "Users can view own attachments" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own attachments" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own attachments" ON storage.objects;

-- Create storage policies for task attachments
CREATE POLICY "Users can upload own attachments" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'app_dcae_attachments' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Users can view own attachments" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'app_dcae_attachments' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Users can update own attachments" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'app_dcae_attachments' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "Users can delete own attachments" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'app_dcae_attachments' AND
        (storage.foldername(name))[1] = auth.uid()::text
    );
-- Sample data for TaskFlow Dark
-- Note: These are sample tasks for demonstration purposes
-- In production, tasks would be created by actual users

-- First, let's create a sample user profile (assuming auth.users has a user with id '00000000-0000-0000-0000-000000000000')
INSERT INTO app_dcae_profiles (user_id, username, full_name)
VALUES 
    ('00000000-0000-0000-0000-000000000000', 'demo_user', 'Demo User')
ON CONFLICT (user_id) DO NOTHING;

-- Sample tasks for the demo user
INSERT INTO app_dcae_tasks (user_id, title, priority, is_completed, description)
VALUES
    ('00000000-0000-0000-0000-000000000000', 'Complete project proposal', 'high', false, 'Finish the project proposal document and send to client'),
    ('00000000-0000-0000-0000-000000000000', 'Buy groceries', 'medium', true, 'Milk, eggs, bread, and vegetables'),
    ('00000000-0000-0000-0000-000000000000', 'Schedule team meeting', 'high', false, 'Coordinate with team for weekly sync'),
    ('00000000-0000-0000-0000-000000000000', 'Read new book', 'low', false, 'Start reading the new programming book'),
    ('00000000-0000-0000-0000-000000000000', 'Update resume', 'medium', false, 'Add recent projects and skills'),
    ('00000000-0000-0000-0000-000000000000', 'Call dentist', 'low', true, 'Schedule annual checkup appointment'),
    ('00000000-0000-0000-0000-000000000000', 'Plan weekend trip', 'medium', false, 'Research destinations and book accommodations'),
    ('00000000-0000-0000-0000-000000000000', 'Fix bug in login flow', 'high', false, 'Users reporting issues with OAuth integration')
ON CONFLICT DO NOTHING;
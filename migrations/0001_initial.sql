-- TacticalArena Database Schema
-- Initial migration for all tables

-- Enable UUID extension for generating unique IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table for authentication and player data
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    is_active BOOLEAN DEFAULT true NOT NULL,
    is_admin BOOLEAN DEFAULT false NOT NULL,
    last_login TIMESTAMP WITH TIME ZONE,
    email_verified BOOLEAN DEFAULT false NOT NULL,
    verification_token TEXT,
    reset_token TEXT,
    reset_token_expires TIMESTAMP WITH TIME ZONE
);

-- Create indexes for users table
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_created_at ON users(created_at);
CREATE INDEX idx_users_is_active ON users(is_active);

-- Contact messages table for support/feedback
CREATE TABLE contact_messages (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    is_read BOOLEAN DEFAULT false NOT NULL,
    admin_response TEXT,
    responded_at TIMESTAMP WITH TIME ZONE,
    responded_by INTEGER REFERENCES users(id)
);

-- Create indexes for contact messages
CREATE INDEX idx_contact_messages_created_at ON contact_messages(created_at);
CREATE INDEX idx_contact_messages_is_read ON contact_messages(is_read);
CREATE INDEX idx_contact_messages_email ON contact_messages(email);

-- Matches table for game session tracking
CREATE TABLE matches (
    id SERIAL PRIMARY KEY,
    match_uuid UUID DEFAULT uuid_generate_v4() UNIQUE NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    ended_at TIMESTAMP WITH TIME ZONE,
    winner VARCHAR(50),
    winner_id INTEGER REFERENCES users(id),
    map VARCHAR(50) NOT NULL DEFAULT 'arena1',
    max_players INTEGER NOT NULL DEFAULT 10,
    final_player_count INTEGER,
    duration INTEGER, -- in seconds
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('waiting', 'active', 'ended', 'cancelled')),
    server_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create indexes for matches table
CREATE INDEX idx_matches_started_at ON matches(started_at);
CREATE INDEX idx_matches_ended_at ON matches(ended_at);
CREATE INDEX idx_matches_winner_id ON matches(winner_id);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_matches_map ON matches(map);
CREATE INDEX idx_matches_match_uuid ON matches(match_uuid);

-- User match participation and performance
CREATE TABLE user_matches (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    kills INTEGER NOT NULL DEFAULT 0,
    deaths INTEGER NOT NULL DEFAULT 0,
    headshots INTEGER NOT NULL DEFAULT 0,
    accuracy REAL NOT NULL DEFAULT 0 CHECK (accuracy >= 0 AND accuracy <= 1),
    damage INTEGER NOT NULL DEFAULT 0,
    shots_fired INTEGER NOT NULL DEFAULT 0,
    shots_hit INTEGER NOT NULL DEFAULT 0,
    distance_traveled REAL DEFAULT 0,
    time_alive INTEGER DEFAULT 0, -- in seconds
    placement INTEGER, -- final ranking in match (1 = winner)
    score INTEGER NOT NULL DEFAULT 0,
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    left_at TIMESTAMP WITH TIME ZONE,
    was_bot BOOLEAN DEFAULT false NOT NULL,
    UNIQUE(user_id, match_id)
);

-- Create indexes for user_matches table
CREATE INDEX idx_user_matches_user_id ON user_matches(user_id);
CREATE INDEX idx_user_matches_match_id ON user_matches(match_id);
CREATE INDEX idx_user_matches_kills ON user_matches(kills);
CREATE INDEX idx_user_matches_kd_ratio ON user_matches((kills::real / GREATEST(deaths, 1)));
CREATE INDEX idx_user_matches_placement ON user_matches(placement);
CREATE INDEX idx_user_matches_joined_at ON user_matches(joined_at);

-- User statistics aggregation table
CREATE TABLE user_stats (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    total_kills INTEGER NOT NULL DEFAULT 0,
    total_deaths INTEGER NOT NULL DEFAULT 0,
    total_matches INTEGER NOT NULL DEFAULT 0,
    total_wins INTEGER NOT NULL DEFAULT 0,
    total_headshots INTEGER NOT NULL DEFAULT 0,
    total_damage INTEGER NOT NULL DEFAULT 0,
    total_shots_fired INTEGER NOT NULL DEFAULT 0,
    total_shots_hit INTEGER NOT NULL DEFAULT 0,
    total_distance_traveled REAL NOT NULL DEFAULT 0,
    total_time_played INTEGER NOT NULL DEFAULT 0, -- in seconds
    best_kill_streak INTEGER NOT NULL DEFAULT 0,
    best_match_kills INTEGER NOT NULL DEFAULT 0,
    total_accuracy REAL NOT NULL DEFAULT 0 CHECK (total_accuracy >= 0 AND total_accuracy <= 1),
    win_rate REAL NOT NULL DEFAULT 0 CHECK (win_rate >= 0 AND win_rate <= 1),
    average_placement REAL NOT NULL DEFAULT 0,
    elo_rating INTEGER NOT NULL DEFAULT 1200,
    rank_tier VARCHAR(20) DEFAULT 'unranked',
    last_match_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create indexes for user_stats table
CREATE INDEX idx_user_stats_user_id ON user_stats(user_id);
CREATE INDEX idx_user_stats_total_kills ON user_stats(total_kills);
CREATE INDEX idx_user_stats_kd_ratio ON user_stats((total_kills::real / GREATEST(total_deaths, 1)));
CREATE INDEX idx_user_stats_win_rate ON user_stats(win_rate);
CREATE INDEX idx_user_stats_elo_rating ON user_stats(elo_rating);
CREATE INDEX idx_user_stats_rank_tier ON user_stats(rank_tier);
CREATE INDEX idx_user_stats_last_match_at ON user_stats(last_match_at);

-- Session management for authentication
CREATE TABLE sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    last_used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    ip_address INET,
    user_agent TEXT,
    is_revoked BOOLEAN DEFAULT false NOT NULL
);

-- Create indexes for sessions table
CREATE INDEX idx_sessions_token ON sessions(token);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX idx_sessions_is_revoked ON sessions(is_revoked);

-- Game events logging for analytics and anti-cheat
CREATE TABLE game_events (
    id SERIAL PRIMARY KEY,
    match_id INTEGER REFERENCES matches(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    event_type VARCHAR(50) NOT NULL,
    event_data JSONB,
    position_x REAL,
    position_y REAL,
    position_z REAL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    server_timestamp BIGINT, -- Unix timestamp from game server
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create indexes for game_events table
CREATE INDEX idx_game_events_match_id ON game_events(match_id);
CREATE INDEX idx_game_events_user_id ON game_events(user_id);
CREATE INDEX idx_game_events_event_type ON game_events(event_type);
CREATE INDEX idx_game_events_timestamp ON game_events(timestamp);
CREATE INDEX idx_game_events_server_timestamp ON game_events(server_timestamp);

-- Player achievements system
CREATE TABLE achievements (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    icon VARCHAR(100),
    category VARCHAR(50) NOT NULL,
    points INTEGER NOT NULL DEFAULT 0,
    requirement_type VARCHAR(50) NOT NULL, -- 'kills', 'matches', 'headshots', etc.
    requirement_value INTEGER NOT NULL,
    is_active BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- User achievements tracking
CREATE TABLE user_achievements (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_id INTEGER NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
    progress INTEGER NOT NULL DEFAULT 0,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(user_id, achievement_id)
);

-- Create indexes for achievements
CREATE INDEX idx_achievements_category ON achievements(category);
CREATE INDEX idx_achievements_is_active ON achievements(is_active);
CREATE INDEX idx_user_achievements_user_id ON user_achievements(user_id);
CREATE INDEX idx_user_achievements_completed_at ON user_achievements(completed_at);

-- Server status and health monitoring
CREATE TABLE server_status (
    id SERIAL PRIMARY KEY,
    server_id VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('online', 'offline', 'maintenance')),
    player_count INTEGER NOT NULL DEFAULT 0,
    max_players INTEGER NOT NULL DEFAULT 0,
    cpu_usage REAL,
    memory_usage REAL,
    last_heartbeat TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create indexes for server_status
CREATE INDEX idx_server_status_server_id ON server_status(server_id);
CREATE INDEX idx_server_status_status ON server_status(status);
CREATE INDEX idx_server_status_last_heartbeat ON server_status(last_heartbeat);

-- Leaderboards materialized view for performance
CREATE MATERIALIZED VIEW leaderboard_kills AS
SELECT 
    u.id,
    u.username,
    us.total_kills,
    us.total_deaths,
    CASE WHEN us.total_deaths > 0 THEN us.total_kills::real / us.total_deaths ELSE us.total_kills::real END as kd_ratio,
    us.total_matches,
    us.win_rate,
    us.elo_rating,
    ROW_NUMBER() OVER (ORDER BY us.total_kills DESC, us.kd_ratio DESC) as rank
FROM users u
JOIN user_stats us ON u.id = us.user_id
WHERE u.is_active = true AND us.total_matches >= 5
ORDER BY us.total_kills DESC, kd_ratio DESC
LIMIT 100;

-- Create index on materialized view
CREATE UNIQUE INDEX idx_leaderboard_kills_id ON leaderboard_kills(id);

-- Leaderboard for K/D ratio
CREATE MATERIALIZED VIEW leaderboard_kd AS
SELECT 
    u.id,
    u.username,
    us.total_kills,
    us.total_deaths,
    CASE WHEN us.total_deaths > 0 THEN us.total_kills::real / us.total_deaths ELSE us.total_kills::real END as kd_ratio,
    us.total_matches,
    us.win_rate,
    us.elo_rating,
    ROW_NUMBER() OVER (ORDER BY (us.total_kills::real / GREATEST(us.total_deaths, 1)) DESC, us.total_kills DESC) as rank
FROM users u
JOIN user_stats us ON u.id = us.user_id
WHERE u.is_active = true AND us.total_matches >= 10
ORDER BY kd_ratio DESC, us.total_kills DESC
LIMIT 100;

-- Create index on K/D leaderboard
CREATE UNIQUE INDEX idx_leaderboard_kd_id ON leaderboard_kd(id);

-- Functions for updating user stats
CREATE OR REPLACE FUNCTION update_user_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- Update user stats when a match is completed
    INSERT INTO user_stats (user_id, total_kills, total_deaths, total_matches, total_wins, 
                           total_headshots, total_damage, total_shots_fired, total_shots_hit,
                           total_distance_traveled, total_time_played, last_match_at)
    VALUES (NEW.user_id, NEW.kills, NEW.deaths, 1, 
            CASE WHEN NEW.placement = 1 THEN 1 ELSE 0 END,
            NEW.headshots, NEW.damage, NEW.shots_fired, NEW.shots_hit,
            NEW.distance_traveled, NEW.time_alive, NOW())
    ON CONFLICT (user_id) DO UPDATE SET
        total_kills = user_stats.total_kills + NEW.kills,
        total_deaths = user_stats.total_deaths + NEW.deaths,
        total_matches = user_stats.total_matches + 1,
        total_wins = user_stats.total_wins + CASE WHEN NEW.placement = 1 THEN 1 ELSE 0 END,
        total_headshots = user_stats.total_headshots + NEW.headshots,
        total_damage = user_stats.total_damage + NEW.damage,
        total_shots_fired = user_stats.total_shots_fired + NEW.shots_fired,
        total_shots_hit = user_stats.total_shots_hit + NEW.shots_hit,
        total_distance_traveled = user_stats.total_distance_traveled + NEW.distance_traveled,
        total_time_played = user_stats.total_time_played + NEW.time_alive,
        total_accuracy = CASE 
            WHEN (user_stats.total_shots_fired + NEW.shots_fired) > 0 
            THEN (user_stats.total_shots_hit + NEW.shots_hit)::real / (user_stats.total_shots_fired + NEW.shots_fired)
            ELSE 0 
        END,
        win_rate = (user_stats.total_wins + CASE WHEN NEW.placement = 1 THEN 1 ELSE 0 END)::real / (user_stats.total_matches + 1),
        best_kill_streak = GREATEST(user_stats.best_kill_streak, NEW.kills),
        best_match_kills = GREATEST(user_stats.best_match_kills, NEW.kills),
        last_match_at = NOW(),
        updated_at = NOW();

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update user stats
CREATE TRIGGER trigger_update_user_stats
    AFTER INSERT OR UPDATE ON user_matches
    FOR EACH ROW
    EXECUTE FUNCTION update_user_stats();

-- Function to refresh leaderboards
CREATE OR REPLACE FUNCTION refresh_leaderboards()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_kills;
    REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_kd;
END;
$$ LANGUAGE plpgsql;

-- Function to cleanup old sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM sessions WHERE expires_at < NOW() OR is_revoked = true;
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Function to cleanup old game events (keep last 30 days)
CREATE OR REPLACE FUNCTION cleanup_old_game_events()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM game_events WHERE created_at < NOW() - INTERVAL '30 days';
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Insert default achievements
INSERT INTO achievements (name, description, category, points, requirement_type, requirement_value) VALUES
('First Blood', 'Get your first kill', 'combat', 10, 'kills', 1),
('Killing Spree', 'Get 5 kills in a single match', 'combat', 25, 'match_kills', 5),
('Sharpshooter', 'Get 10 headshots', 'combat', 50, 'headshots', 10),
('Marksman', 'Achieve 75% accuracy in a match', 'combat', 30, 'match_accuracy', 75),
('Veteran', 'Play 50 matches', 'progression', 100, 'matches', 50),
('Unstoppable', 'Get 10 kills in a single match', 'combat', 75, 'match_kills', 10),
('Headhunter', 'Get 50 headshots', 'combat', 150, 'headshots', 50),
('Champion', 'Win 25 matches', 'progression', 200, 'wins', 25),
('Legendary', 'Get 1000 total kills', 'combat', 500, 'kills', 1000),
('Elite', 'Reach top 10 on leaderboard', 'competitive', 1000, 'leaderboard_rank', 10);

-- Insert admin user (password should be changed after deployment)
-- Default password is 'admin123' - CHANGE THIS IN PRODUCTION
INSERT INTO users (email, username, password_hash, is_admin, email_verified) VALUES
('admin@tacticalarena.com', 'admin', '$2b$10$rR4GQS9rR4GQS9rR4GQS9u.kH4GQS9rR4GQS9rR4GQS9rR4GQS9rR4', true, true);

-- Create database views for analytics
CREATE VIEW match_analytics AS
SELECT 
    DATE_TRUNC('day', started_at) as date,
    COUNT(*) as total_matches,
    COUNT(CASE WHEN ended_at IS NOT NULL THEN 1 END) as completed_matches,
    AVG(EXTRACT(EPOCH FROM (ended_at - started_at))) as avg_duration,
    AVG(final_player_count) as avg_players,
    COUNT(DISTINCT winner_id) as unique_winners
FROM matches
WHERE started_at >= NOW() - INTERVAL '30 days'
GROUP BY DATE_TRUNC('day', started_at)
ORDER BY date DESC;

CREATE VIEW user_activity AS
SELECT 
    u.id,
    u.username,
    u.created_at as joined_date,
    u.last_login,
    COUNT(um.id) as total_matches,
    MAX(um.joined_at) as last_match,
    AVG(um.kills) as avg_kills,
    AVG(um.deaths) as avg_deaths,
    AVG(um.accuracy) as avg_accuracy
FROM users u
LEFT JOIN user_matches um ON u.id = um.user_id
WHERE u.is_active = true
GROUP BY u.id, u.username, u.created_at, u.last_login
ORDER BY last_match DESC NULLS LAST;

-- Comments for documentation
COMMENT ON TABLE users IS 'User accounts and authentication data';
COMMENT ON TABLE matches IS 'Game match sessions and results';
COMMENT ON TABLE user_matches IS 'Individual player performance in each match';
COMMENT ON TABLE user_stats IS 'Aggregated player statistics';
COMMENT ON TABLE contact_messages IS 'Support and feedback messages from users';
COMMENT ON TABLE sessions IS 'User authentication sessions';
COMMENT ON TABLE game_events IS 'Detailed game event logging for analytics';
COMMENT ON TABLE achievements IS 'Available achievements and their requirements';
COMMENT ON TABLE user_achievements IS 'Player progress on achievements';

-- Final setup complete message
SELECT 'TacticalArena database schema initialized successfully!' as status;

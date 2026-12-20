CREATE TYPE role_enum AS ENUM ('admin', 'user');
CREATE TYPE progress_status_enum AS ENUM ('not_started', 'in_progress', 'completed');
CREATE TYPE step_type_enum AS ENUM ('post', 'test');
CREATE TYPE test_retake_policy_enum AS ENUM ('unlimited', 'cooldown', 'one_attempt');
CREATE TYPE test_attempt_status_enum AS ENUM ('in_progress', 'submitted');
CREATE TYPE course_status_enum AS ENUM ('draft', 'published');
CREATE TYPE course_access_mode_enum AS ENUM ('sequential', 'free');
CREATE TYPE post_visibility_enum AS ENUM ('standalone', 'series', 'course');
CREATE TYPE skill_tree_content_type_enum AS ENUM ('post', 'test');
CREATE TYPE competence_sector_enum AS ENUM ('info', 'communication', 'content', 'safety', 'problem_solving', 'ai');

-- UNITS AND USERS
CREATE TABLE units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(150) UNIQUE NOT NULL,
    bias_vector DOUBLE PRECISION[] NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT units_bias_vector_length CHECK (cardinality(bias_vector) = 24)
);
COMMENT ON COLUMN units.bias_vector IS '24 normalized weights ordered by skill parent position, then leaf position: INFO(3), COMM(6), CREATE(4), SAFETY(4), SOLVE(4), AI(3).';

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    role role_enum NOT NULL DEFAULT 'user',
    unit_id UUID REFERENCES units(id) ON DELETE SET NULL,
    year_of_study INT,
    avatar_url TEXT,
    description TEXT,

    -- 5 DigComp
    score_info_data INT NOT NULL DEFAULT 0,
    score_com_collab INT NOT NULL DEFAULT 0,
    score_content_creation INT NOT NULL DEFAULT 0,
    score_safety INT NOT NULL DEFAULT 0,
    score_problem_solving INT NOT NULL DEFAULT 0,
    score_ai INT NOT NULL DEFAULT 0,
    CONSTRAINT users_score_limits CHECK (
        score_info_data BETWEEN 0 AND 100 AND score_com_collab BETWEEN 0 AND 100 AND
        score_content_creation BETWEEN 0 AND 100 AND score_safety BETWEEN 0 AND 100 AND
        score_problem_solving BETWEEN 0 AND 100 AND score_ai BETWEEN 0 AND 100
    ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- SKILLS
CREATE TABLE skills (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    icon_url VARCHAR(255),
    sector competence_sector_enum,
    parent_id UUID REFERENCES skills(id) ON DELETE CASCADE,
    position INT NOT NULL DEFAULT 0
);

-- TAGS
CREATE TABLE tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) UNIQUE NOT NULL,
    slug VARCHAR(50) UNIQUE NOT NULL
);

-- COURSES + STEPS if you ask me step is bellow... bebcause i need refs
CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    image_url TEXT,
    level INT NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 8),
    access_mode course_access_mode_enum NOT NULL DEFAULT 'sequential',
    status course_status_enum NOT NULL DEFAULT 'draft',
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE course_skill_targets (
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    level INT NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 8),
    max_progress INT NOT NULL DEFAULT 100 CHECK (max_progress BETWEEN 0 AND 100),
    increase_amount INT NOT NULL DEFAULT 0 CHECK (increase_amount BETWEEN 0 AND 100),
    PRIMARY KEY (course_id, skill_id)
);

CREATE TABLE course_completion_awards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    awarded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, course_id)
);

CREATE TABLE user_course_skill_awards (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    awarded_amount DOUBLE PRECISION NOT NULL CHECK (awarded_amount > 0 AND awarded_amount <= 100),
    PRIMARY KEY (user_id, course_id, skill_id)
);

-- POSTS + SERIES
CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    content TEXT NOT NULL,
    image_url TEXT,
    level INT NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 8),
    author_id UUID REFERENCES users(id) ON DELETE SET NULL,
    visibility post_visibility_enum NOT NULL DEFAULT 'standalone',
    course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE post_tags (
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    tag_id UUID REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (post_id, tag_id)
);

CREATE TABLE post_skill_targets (
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    level INT NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 8),
    PRIMARY KEY (post_id, skill_id)
);

CREATE TABLE series (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    image_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Connect bla bla bla
CREATE TABLE series_posts (
    series_id UUID REFERENCES series(id) ON DELETE CASCADE,
    post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
    step_number INT NOT NULL,
    PRIMARY KEY (series_id, post_id),
    UNIQUE (series_id, step_number)
);

CREATE TABLE course_sections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    position INT NOT NULL DEFAULT 0,
    UNIQUE (course_id, position)
);

-- TESTS + QUESTIONS
CREATE TABLE tests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    passing_score INT DEFAULT 70,
    randomize_questions BOOLEAN NOT NULL DEFAULT FALSE,
    retake_policy test_retake_policy_enum NOT NULL DEFAULT 'unlimited',
    cooldown_minutes INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE course_tests (
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    test_id UUID REFERENCES tests(id) ON DELETE CASCADE,
    PRIMARY KEY (course_id, test_id)
);

CREATE TABLE course_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    section_id UUID REFERENCES course_sections(id) ON DELETE CASCADE,
    step_number INT NOT NULL,
    step_type step_type_enum NOT NULL,
    post_id UUID REFERENCES posts(id) ON DELETE SET NULL,
    test_id UUID REFERENCES tests(id) ON DELETE SET NULL,
    UNIQUE (course_id, step_number)
);

CREATE TABLE questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    test_id UUID NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    question_type VARCHAR(20) NOT NULL DEFAULT 'single_choice',
    position INT NOT NULL DEFAULT 0,
    points INT NOT NULL DEFAULT 1
);

CREATE TABLE options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    position INT NOT NULL DEFAULT 0
);

-- SKILL TREE!!!! TREE!!!! THEY'RE SPEAKING VIETNAMESE!!! AHHHHHHHHHHHHHHHHHHHH
CREATE TABLE skill_trees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT
);

CREATE TABLE skill_tree_nodes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    skill_tree_id UUID NOT NULL REFERENCES skill_trees(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    title VARCHAR(255),
    parent_node_id UUID REFERENCES skill_tree_nodes(id) ON DELETE CASCADE,
    position_x DOUBLE PRECISION NOT NULL DEFAULT 0,
    position_y DOUBLE PRECISION NOT NULL DEFAULT 0,
    target_course_id UUID REFERENCES courses(id) ON DELETE SET NULL,
    target_series_id UUID REFERENCES series(id) ON DELETE SET NULL,
    target_post_id UUID REFERENCES posts(id) ON DELETE SET NULL,
    UNIQUE (skill_tree_id, position_x, position_y)
);

CREATE TABLE skill_tree_skills (
    skill_tree_id UUID NOT NULL REFERENCES skill_trees(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    PRIMARY KEY (skill_tree_id, skill_id)
);

CREATE TABLE skill_tree_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    skill_tree_id UUID NOT NULL REFERENCES skill_trees(id) ON DELETE CASCADE,
    source_node_id UUID NOT NULL REFERENCES skill_tree_nodes(id) ON DELETE CASCADE,
    target_node_id UUID NOT NULL REFERENCES skill_tree_nodes(id) ON DELETE CASCADE,
    path_points JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (skill_tree_id, source_node_id, target_node_id)
);

CREATE TABLE skill_tree_node_contents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    node_id UUID NOT NULL REFERENCES skill_tree_nodes(id) ON DELETE CASCADE,
    content_type skill_tree_content_type_enum NOT NULL,
    content_id UUID NOT NULL,
    position INT NOT NULL DEFAULT 0,
    UNIQUE (node_id, content_type, content_id)
);

CREATE TABLE user_skill_tree_node_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    node_id UUID NOT NULL REFERENCES skill_tree_nodes(id) ON DELETE CASCADE,
    progress INT NOT NULL DEFAULT 0,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMPTZ,
    UNIQUE (user_id, node_id)
);

CREATE TABLE user_skill_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    progress DOUBLE PRECISION NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, skill_id),
    CONSTRAINT user_skill_progress_range CHECK (progress BETWEEN 0 AND 100)
);

-- UI CARDS... BASICALLY ADS, NO IDEA IF I WILL USE, BUT MADE JUST IN CASE :3
CREATE TABLE cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    image_url TEXT,
    target_lesson_id UUID REFERENCES posts(id) ON DELETE SET NULL,
    target_test_id UUID REFERENCES tests(id) ON DELETE SET NULL
);

-- Tracks progress for each step in a course
CREATE TABLE user_step_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_step_id UUID NOT NULL REFERENCES course_steps(id) ON DELETE CASCADE,
    status progress_status_enum NOT NULL DEFAULT 'not_started',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, course_step_id)
);

-- Tracks overall course progress (calculated percentage)
CREATE TABLE user_course_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    completion_percentage INT NOT NULL DEFAULT 0, -- 0 to 100%
    status progress_status_enum NOT NULL DEFAULT 'not_started',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, course_id)
);

CREATE TABLE test_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    test_id UUID NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
    attempt_number INT NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    submitted_at TIMESTAMPTZ,
    final_score NUMERIC(10,2),
    total_possible_score NUMERIC(10,2) NOT NULL DEFAULT 0,
    status test_attempt_status_enum NOT NULL DEFAULT 'in_progress',
    randomized_question_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    UNIQUE (user_id, test_id, attempt_number)
);

CREATE TABLE test_attempt_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES test_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    option_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    flagged BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (attempt_id, question_id)
);

CREATE TABLE skill_assessment_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_text TEXT NOT NULL,
    question_type VARCHAR(20) NOT NULL DEFAULT 'single_choice'
        CHECK (question_type = 'single_choice'),
    position INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE skill_assessment_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES skill_assessment_questions(id) ON DELETE CASCADE,
    option_text TEXT NOT NULL,
    score INT NOT NULL DEFAULT 0 CONSTRAINT skill_assessment_options_score_range CHECK (score BETWEEN 0 AND 100),
    position INT NOT NULL DEFAULT 0
);

CREATE TABLE skill_assessment_question_skills (
    question_id UUID NOT NULL REFERENCES skill_assessment_questions(id) ON DELETE CASCADE,
    skill_id UUID NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
    points INT NOT NULL DEFAULT 1 CHECK (points > 0),
    PRIMARY KEY (question_id, skill_id)
);

CREATE TABLE skill_assessment_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'in_progress'
        CHECK (status IN ('in_progress', 'submitted')),
    randomized_question_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    submitted_at TIMESTAMPTZ
);


CREATE TABLE skill_assessment_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES skill_assessment_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES skill_assessment_questions(id) ON DELETE CASCADE,
    option_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    answered_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (attempt_id, question_id)
);


CREATE INDEX skill_assessment_attempts_user_status_idx
    ON skill_assessment_attempts(user_id, status);
CREATE INDEX idx_course_steps_course ON course_steps(course_id);
CREATE INDEX idx_series_posts_series ON series_posts(series_id);
CREATE INDEX idx_skill_tree_nodes_tree ON skill_tree_nodes(skill_tree_id);
CREATE INDEX idx_user_step_progress_user ON user_step_progress(user_id);
CREATE INDEX idx_user_course_progress_user ON user_course_progress(user_id);
CREATE INDEX idx_questions_test_position ON questions(test_id, position);
CREATE INDEX idx_options_question_position ON options(question_id, position);
CREATE INDEX idx_test_attempts_user_test ON test_attempts(user_id, test_id);
CREATE INDEX idx_test_attempt_answers_attempt ON test_attempt_answers(attempt_id);
CREATE INDEX idx_skill_tree_connections_tree ON skill_tree_connections(skill_tree_id);
CREATE INDEX idx_skill_tree_node_contents_node ON skill_tree_node_contents(node_id);
CREATE INDEX idx_user_skill_node_progress_user ON user_skill_tree_node_progress(user_id);
CREATE INDEX idx_user_skill_progress_user ON user_skill_progress(user_id);
CREATE INDEX idx_users_unit_id ON users(unit_id);
CREATE INDEX idx_courses_level_status ON courses(level, status);
CREATE INDEX idx_posts_level ON posts(level);
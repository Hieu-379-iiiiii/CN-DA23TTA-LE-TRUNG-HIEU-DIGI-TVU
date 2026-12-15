CREATE EXTENSION IF NOT EXISTS pgcrypto;

TRUNCATE TABLE
    user_skill_progress,
    user_skill_tree_node_progress,
    skill_tree_node_contents,
    skill_tree_connections,
    skill_tree_skills,
    user_course_progress,
    user_step_progress,
    test_attempt_answers,
    test_attempts,
    course_tests,
    cards,
    skill_tree_nodes,
    skill_trees,
    course_steps,
    course_sections,
    courses,
    options,
    questions,
    tests,
    series_posts,
    series,
    post_tags,
    posts,
    tags,
    skills,
    users
RESTART IDENTITY CASCADE;

INSERT INTO users (id, email, password, name, role, major, year_of_study, avatar_url, description, score_info_data, score_com_collab, score_content_creation, score_safety, score_problem_solving) VALUES
('10000000-0000-4000-8000-000000000001', 'admin@gmail.com', crypt('Admin123!', gen_salt('bf', 12)), 'Quản trị viên', 'admin', 'Công nghệ thông tin', 4, 'https://i.pravatar.cc/300?img=12', 'Quản trị viên phụ trách vận hành và phát triển nền tảng DigiCompass.', 95, 90, 88, 92, 94),
('10000000-0000-4000-8000-000000000002', 'lannguyen@gmail.com', crypt('NguoiDung123!', gen_salt('bf', 12)), 'Nguyễn Thị Lan', 'user', 'Truyền thông số', 3, 'https://i.pravatar.cc/300?img=47', 'Sinh viên yêu thích truyền thông, thiết kế nội dung số và bảo vệ thông tin cá nhân.', 78, 82, 88, 74, 80),
('10000000-0000-4000-8000-000000000003', 'minhtran@gmail.com', crypt('NguoiDung123!', gen_salt('bf', 12)), 'Trần Văn Minh', 'user', 'Kỹ thuật phần mềm', 2, 'https://i.pravatar.cc/300?img=11', 'Sinh viên đam mê lập trình và muốn nâng cao năng lực giải quyết vấn đề trên môi trường số.', 70, 75, 68, 72, 86);

INSERT INTO skills (id, name, description, icon_url, parent_id) VALUES
('20000000-0000-4000-8000-000000000001', 'Năng lực số DigComp', 'Nhóm năng lực số cốt lõi giúp người học tự tin và an toàn trong môi trường số.', '/icons/digcomp.svg', NULL),
('20000000-0000-4000-8000-000000000002', 'Thông tin và dữ liệu', 'Tìm kiếm, đánh giá, quản lý và lưu trữ thông tin, dữ liệu số.', '/icons/thong-tin.svg', '20000000-0000-4000-8000-000000000001'),
('20000000-0000-4000-8000-000000000003', 'Giao tiếp và hợp tác', 'Trao đổi, chia sẻ và hợp tác hiệu quả bằng công nghệ số.', '/icons/hop-tac.svg', '20000000-0000-4000-8000-000000000001'),
('20000000-0000-4000-8000-000000000004', 'Tạo nội dung số', 'Tạo, chỉnh sửa và xuất bản nội dung số có trách nhiệm.', '/icons/noi-dung.svg', '20000000-0000-4000-8000-000000000001'),
('20000000-0000-4000-8000-000000000005', 'An toàn kỹ thuật số', 'Bảo vệ thiết bị, dữ liệu, cá nhân và sức khỏe khi sử dụng công nghệ.', '/icons/an-toan.svg', '20000000-0000-4000-8000-000000000001'),
('20000000-0000-4000-8000-000000000006', 'Giải quyết vấn đề', 'Nhận diện và giải quyết nhu cầu kỹ thuật số bằng tư duy sáng tạo.', '/icons/giai-quyet.svg', '20000000-0000-4000-8000-000000000001');

INSERT INTO tags (id, name, slug) VALUES
('30000000-0000-4000-8000-000000000001', 'Giao tiếp', 'giao-tiep'),
('30000000-0000-4000-8000-000000000002', 'An toàn', 'an-toan'),
('30000000-0000-4000-8000-000000000003', 'Bảo mật', 'bao-mat'),
('30000000-0000-4000-8000-000000000004', 'Dữ liệu', 'du-lieu');

INSERT INTO posts (id, title, slug, content, image_url, author_id, visibility) VALUES
('40000000-0000-4000-8000-000000000001', 'Tìm kiếm thông tin đáng tin cậy', 'tim-kiem-thong-tin-dang-tin-cay', 'Bài học hướng dẫn cách xác định nguồn tin đáng tin cậy, kiểm tra bằng chứng và tránh tin giả.', '/assets/post_placeholder.jpg', '10000000-0000-4000-8000-000000000001', 'series'),
('40000000-0000-4000-8000-000000000002', 'Quản lý dữ liệu cá nhân', 'quan-ly-du-lieu-ca-nhan', 'Tìm hiểu cách phân loại, sao lưu và kiểm soát dữ liệu cá nhân trên thiết bị số.', '/assets/post_placeholder.jpg', '10000000-0000-4000-8000-000000000002', 'standalone'),
('40000000-0000-4000-8000-000000000003', 'Làm việc nhóm trực tuyến', 'lam-viec-nhom-truc-tuyen', 'Các nguyên tắc giao tiếp, chia sẻ tài liệu và phân công công việc trong môi trường trực tuyến.', '/assets/post_placeholder.jpg', '10000000-0000-4000-8000-000000000001', 'series'),
('40000000-0000-4000-8000-000000000004', 'Tạo nội dung số có trách nhiệm', 'tao-noi-dung-so-co-trach-nhiem', 'Hướng dẫn thiết kế thông tin rõ ràng, trích dẫn nguồn và tôn trọng bản quyền.', '/assets/post_placeholder.jpg', '10000000-0000-4000-8000-000000000002', 'standalone'),
('40000000-0000-4000-8000-000000000005', 'Nhận diện lừa đảo trực tuyến', 'nhan-dien-lua-dao-truc-tuyen', 'Nhận biết email giả mạo, liên kết độc hại và các dấu hiệu lừa đảo phổ biến.', '/assets/post_placeholder.jpg', '10000000-0000-4000-8000-000000000001', 'series');

INSERT INTO post_tags (post_id, tag_id) VALUES
('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000004'),
('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000003'),
('40000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000001'),
('40000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000001'),
('40000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000002'),
('40000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000003');

INSERT INTO series (id, title, slug, description, image_url) VALUES
('50000000-0000-4000-8000-000000000001', 'Kỹ năng số cho sinh viên', 'ky-nang-so-cho-sinh-vien', 'Chuỗi bài học nền tảng về tìm kiếm thông tin, hợp tác và bảo vệ dữ liệu.', '/images/post_placeholder.jpg');

INSERT INTO series_posts (series_id, post_id, step_number) VALUES
('50000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', 1),
('50000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000003', 2),
('50000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000005', 3);

INSERT INTO courses (id, title, slug, description, image_url, access_mode, status, created_by) VALUES
('70000000-0000-4000-8000-000000000001', 'Hành trình năng lực số', 'hanh-trinh-nang-luc-so', 'Khóa học toàn diện giúp sinh viên phát triển năm nhóm năng lực số thiết yếu.', '/images/post_placeholder.jpg', 'sequential', 'published', '10000000-0000-4000-8000-000000000001');

INSERT INTO tests (id, title, passing_score) VALUES
('60000000-0000-4000-8000-000000000001', 'Kiểm tra năng lực xử lý thông tin', 70),
('60000000-0000-4000-8000-000000000002', 'Kiểm tra an toàn kỹ thuật số', 70);

INSERT INTO course_tests (course_id, test_id) VALUES
('70000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001'),
('70000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000002');

INSERT INTO course_steps (id, course_id, step_number, step_type, post_id, test_id) VALUES
('71000000-0000-4000-8000-000000000001', '70000000-0000-4000-8000-000000000001', 1, 'post', '40000000-0000-4000-8000-000000000001', NULL),
('71000000-0000-4000-8000-000000000003', '70000000-0000-4000-8000-000000000001', 2, 'test', NULL, '60000000-0000-4000-8000-000000000001'),
('71000000-0000-4000-8000-000000000004', '70000000-0000-4000-8000-000000000001', 3, 'post', '40000000-0000-4000-8000-000000000004', NULL),
('71000000-0000-4000-8000-000000000005', '70000000-0000-4000-8000-000000000001', 4, 'test', NULL, '60000000-0000-4000-8000-000000000002');

INSERT INTO questions (id, test_id, question_text) VALUES
('61000000-0000-4000-8000-000000000001', '60000000-0000-4000-8000-000000000001', 'Nguồn nào nên được ưu tiên khi tìm thông tin học thuật?'),
('61000000-0000-4000-8000-000000000002', '60000000-0000-4000-8000-000000000001', 'Khi dữ liệu có nhiều nguồn khác nhau, bạn nên làm gì?'),
('61000000-0000-4000-8000-000000000003', '60000000-0000-4000-8000-000000000002', 'Mật khẩu nào an toàn hơn?'),
('61000000-0000-4000-8000-000000000004', '60000000-0000-4000-8000-000000000002', 'Khi nhận được email yêu cầu bấm liên kết khẩn cấp, bạn nên làm gì?');

INSERT INTO options (id, question_id, option_text, is_correct) VALUES
('62000000-0000-4000-8000-000000000001', '61000000-0000-4000-8000-000000000001', 'Bài báo trên tạp chí chuyên ngành đã được phản biện', TRUE),
('62000000-0000-4000-8000-000000000002', '61000000-0000-4000-8000-000000000001', 'Bình luận chưa rõ nguồn trên mạng xã hội', FALSE),
('62000000-0000-4000-8000-000000000003', '61000000-0000-4000-8000-000000000001', 'Quảng cáo tự công bố của doanh nghiệp', FALSE),
('62000000-0000-4000-8000-000000000004', '61000000-0000-4000-8000-000000000002', 'Chọn nguồn có dẫn chứng và kiểm tra chéo', TRUE),
('62000000-0000-4000-8000-000000000005', '61000000-0000-4000-8000-000000000002', 'Chọn nội dung lan truyền nhanh nhất', FALSE),
('62000000-0000-4000-8000-000000000006', '61000000-0000-4000-8000-000000000002', 'Tin nguồn đầu tiên xuất hiện', FALSE),
('62000000-0000-4000-8000-000000000007', '61000000-0000-4000-8000-000000000003', 'Chuỗi dài, độc nhất và kết hợp nhiều loại ký tự', TRUE),
('62000000-0000-4000-8000-000000000008', '61000000-0000-4000-8000-000000000003', 'Tên riêng kết hợp năm sinh', FALSE),
('62000000-0000-4000-8000-000000000009', '61000000-0000-4000-8000-000000000003', 'Một mật khẩu giống nhau cho mọi tài khoản', FALSE),
('62000000-0000-4000-8000-000000000010', '61000000-0000-4000-8000-000000000004', 'Kiểm tra địa chỉ người gửi và liên hệ trực tiếp với tổ chức', TRUE),
('62000000-0000-4000-8000-000000000011', '61000000-0000-4000-8000-000000000004', 'Bấm liên kết ngay để tránh mất tài khoản', FALSE),
('62000000-0000-4000-8000-000000000012', '61000000-0000-4000-8000-000000000004', 'Chia sẻ email với nhiều người để kiểm tra', FALSE);

INSERT INTO skill_trees (id, title, description) VALUES
('80000000-0000-4000-8000-000000000001', 'Cây kỹ năng số', 'Lộ trình phát triển năm nhóm năng lực kỹ thuật số dành cho sinh viên.');

INSERT INTO skill_tree_nodes (id, skill_tree_id, skill_id, title, parent_node_id, position_x, position_y, target_course_id, target_series_id, target_post_id) VALUES
('81000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'Xử lý thông tin', NULL, 0, 0, '70000000-0000-4000-8000-000000000001', NULL, NULL),
('81000000-0000-4000-8000-000000000002', '80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', 'Hợp tác trực tuyến', '81000000-0000-4000-8000-000000000001', -160, 180, NULL, NULL, '40000000-0000-4000-8000-000000000003'),
('81000000-0000-4000-8000-000000000003', '80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', 'Tạo nội dung', '81000000-0000-4000-8000-000000000001', 160, 180, NULL, NULL, '40000000-0000-4000-8000-000000000004'),
('81000000-0000-4000-8000-000000000004', '80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000005', 'An toàn kỹ thuật số', '81000000-0000-4000-8000-000000000002', -240, 360, NULL, '50000000-0000-4000-8000-000000000001', NULL),
('81000000-0000-4000-8000-000000000005', '80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000006', 'Giải quyết vấn đề', '81000000-0000-4000-8000-000000000003', 240, 360, '70000000-0000-4000-8000-000000000001', NULL, NULL);

INSERT INTO skill_tree_skills (skill_tree_id, skill_id) VALUES
('80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002'),
('80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003'),
('80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004'),
('80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000005'),
('80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000006');

INSERT INTO skill_tree_connections (id, skill_tree_id, source_node_id, target_node_id, path_points) VALUES
('82000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000002', '[]'),
('82000000-0000-4000-8000-000000000002', '80000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000003', '[]'),
('82000000-0000-4000-8000-000000000003', '80000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000002', '81000000-0000-4000-8000-000000000004', '[]'),
('82000000-0000-4000-8000-000000000004', '80000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000003', '81000000-0000-4000-8000-000000000005', '[]');

INSERT INTO skill_tree_node_contents (node_id, content_type, content_id, position) VALUES
('81000000-0000-4000-8000-000000000001', 'post', '40000000-0000-4000-8000-000000000001', 0),
('81000000-0000-4000-8000-000000000001', 'test', '60000000-0000-4000-8000-000000000001', 1),
('81000000-0000-4000-8000-000000000002', 'post', '40000000-0000-4000-8000-000000000003', 0),
('81000000-0000-4000-8000-000000000003', 'post', '40000000-0000-4000-8000-000000000004', 0),
('81000000-0000-4000-8000-000000000004', 'post', '40000000-0000-4000-8000-000000000005', 0),
('81000000-0000-4000-8000-000000000004', 'test', '60000000-0000-4000-8000-000000000002', 1);

INSERT INTO user_step_progress (user_id, course_step_id, status) VALUES
('10000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000001', 'completed'),
('10000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000003', 'in_progress'),
('10000000-0000-4000-8000-000000000002', '71000000-0000-4000-8000-000000000004', 'not_started'),
('10000000-0000-4000-8000-000000000003', '71000000-0000-4000-8000-000000000001', 'completed'),
('10000000-0000-4000-8000-000000000003', '71000000-0000-4000-8000-000000000003', 'completed');

INSERT INTO user_course_progress (user_id, course_id, completion_percentage, status) VALUES
('10000000-0000-4000-8000-000000000002', '70000000-0000-4000-8000-000000000001', 25, 'in_progress'),
('10000000-0000-4000-8000-000000000003', '70000000-0000-4000-8000-000000000001', 50, 'in_progress');
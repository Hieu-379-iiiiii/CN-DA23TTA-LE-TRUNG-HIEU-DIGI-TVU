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
    users,
    skill_assessment_answers,
    skill_assessment_question_skills,
    skill_assessment_options,
    skill_assessment_questions,
    skill_assessment_attempts,
    units
RESTART IDENTITY CASCADE;

INSERT INTO units (id, code, name, bias_vector) VALUES
('90000000-0000-4000-8000-000000000001', 'health', 'Sức khỏe (Trường Y - Dược)', ARRAY[0.15,0.20,0.15, 0.15,0.15,0.15,0.15,0.15,0.15, 0.10,0.10,0.10,0.10, 0.50,0.50,0.90,0.55, 0.30,0.35,0.30,0.25, 0.35,0.40,0.50]::DOUBLE PRECISION[]),
('90000000-0000-4000-8000-000000000002', 'economics-law', 'Kinh tế & Luật (Trường Kinh tế, Luật)', ARRAY[0.50,0.75,0.40, 0.65,0.70,0.85,0.75,0.80,0.75, 0.30,0.35,0.55,0.30, 0.35,0.45,0.30,0.20, 0.50,0.75,0.80,0.60, 0.40,0.45,0.70]::DOUBLE PRECISION[]),
('90000000-0000-4000-8000-000000000003', 'education-practice', 'Sư phạm & Thực hành', ARRAY[0.50,0.60,0.40, 0.85,0.80,0.80,0.90,0.90,0.80, 0.80,0.75,0.85,0.40, 0.45,0.50,0.75,0.40, 0.55,0.65,0.80,0.60, 0.45,0.55,0.65]::DOUBLE PRECISION[]),
('90000000-0000-4000-8000-000000000004', 'engineering-technology', 'Kỹ thuật & Công nghệ', ARRAY[0.65,0.70,0.70, 0.45,0.50,0.35,0.45,0.45,0.40, 0.40,0.50,0.30,0.95, 0.75,0.70,0.40,0.50, 0.85,0.90,0.90,0.80, 0.75,0.65,0.90]::DOUBLE PRECISION[]),
('90000000-0000-4000-8000-000000000005', 'agriculture-fisheries', 'Nông nghiệp & Thủy sản', ARRAY[0.65,0.75,0.70, 0.55,0.55,0.60,0.65,0.70,0.55, 0.45,0.40,0.40,0.25, 0.50,0.55,0.60,0.85, 0.60,0.70,0.75,0.70, 0.40,0.45,0.60]::DOUBLE PRECISION[]),
('90000000-0000-4000-8000-000000000006', 'other', 'Trực thuộc / Chuyên môn khác', ARRAY[0.50,0.50,0.50, 0.50,0.50,0.50,0.50,0.50,0.50, 0.50,0.50,0.50,0.50, 0.50,0.50,0.50,0.50, 0.50,0.50,0.50,0.50, 0.50,0.50,0.50]::DOUBLE PRECISION[]);

INSERT INTO users (id, email, password, name, role, unit_id, year_of_study, avatar_url, description, score_info_data, score_com_collab, score_content_creation, score_safety, score_problem_solving, score_ai) VALUES
('10000000-0000-4000-8000-000000000001', 'admin@gmail.com', crypt('Admin123!', gen_salt('bf', 12)), 'Quản trị viên', 'admin', '90000000-0000-4000-8000-000000000004', 4, 'https://i.pravatar.cc/300?img=12', 'Quản trị viên phụ trách vận hành và phát triển nền tảng digi-tvu.', 95, 90, 88, 92, 94, 96),
('10000000-0000-4000-8000-000000000002', 'lannguyen@gmail.com', crypt('NguoiDung123!', gen_salt('bf', 12)), 'Nguyễn Thị Lan', 'user', '90000000-0000-4000-8000-000000000003', 3, 'https://i.pravatar.cc/300?img=47', 'Sinh viên yêu thích truyền thông, thiết kế nội dung số và bảo vệ thông tin cá nhân.', 78, 82, 88, 74, 80, 83),
('10000000-0000-4000-8000-000000000003', 'minhtran@gmail.com', crypt('NguoiDung123!', gen_salt('bf', 12)), 'Trần Văn Minh', 'user', '90000000-0000-4000-8000-000000000004', 2, 'https://i.pravatar.cc/300?img=11', 'Sinh viên đam mê lập trình và muốn nâng cao năng lực giải quyết vấn đề trên môi trường số.', 70, 75, 68, 72, 86, 89);

INSERT INTO skills (id, code, name, description, icon_url, sector, position, parent_id) VALUES
('20000000-0000-4000-8000-000000000001', 'DIGCOMP_AI', 'Năng lực số DigComp 3.0 + A.I.', 'Sáu lĩnh vực năng lực số cốt lõi, gồm năm lĩnh vực DigComp 3.0 và Trí tuệ nhân tạo.', '/icons/digcomp.svg', NULL, 0, NULL),
('20000000-0000-4000-8000-000000000002', 'INFO', 'Thông tin và dữ liệu', 'Tìm kiếm, đánh giá, quản lý và lưu trữ thông tin, dữ liệu số.', '/icons/thong-tin.svg', 'info', 1, '20000000-0000-4000-8000-000000000001'),
('20000000-0000-4000-8000-000000000003', 'COMM', 'Giao tiếp và hợp tác', 'Trao đổi, chia sẻ và hợp tác hiệu quả bằng công nghệ số.', '/icons/hop-tac.svg', 'communication', 2, '20000000-0000-4000-8000-000000000001'),
('20000000-0000-4000-8000-000000000004', 'CREATE', 'Tạo nội dung số', 'Tạo, chỉnh sửa và xuất bản nội dung số có trách nhiệm.', '/icons/noi-dung.svg', 'content', 3, '20000000-0000-4000-8000-000000000001'),
('20000000-0000-4000-8000-000000000005', 'SAFETY', 'An toàn kỹ thuật số', 'Bảo vệ thiết bị, dữ liệu, cá nhân và sức khỏe khi sử dụng công nghệ.', '/icons/an-toan.svg', 'safety', 4, '20000000-0000-4000-8000-000000000001'),
('20000000-0000-4000-8000-000000000006', 'SOLVE', 'Giải quyết vấn đề', 'Nhận diện và giải quyết nhu cầu kỹ thuật số bằng tư duy sáng tạo.', '/icons/giai-quyet.svg', 'problem_solving', 5, '20000000-0000-4000-8000-000000000001'),
('20000000-0000-4000-8000-000000000007', 'AI', 'Trí tuệ nhân tạo (A.I.)', 'Hiểu, sử dụng và đánh giá công cụ trí tuệ nhân tạo có trách nhiệm.', '/icons/ai.svg', 'ai', 6, '20000000-0000-4000-8000-000000000001'),
-- INFO
('20000000-0000-4000-8000-000000000008', 'INFO-1', 'Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số', 'Tìm kiếm thông tin bằng từ khóa và bộ lọc phù hợp, sau đó chọn công cụ và nguồn dữ liệu đáp ứng nhu cầu.', NULL, 'info', 1, '20000000-0000-4000-8000-000000000002'),
('20000000-0000-4000-8000-000000000009', 'INFO-2', 'Đánh giá dữ liệu, thông tin và nội dung số', 'Đánh giá độ tin cậy, tính chính xác và mức độ liên quan của thông tin bằng cách kiểm tra nguồn và đối chiếu bằng chứng.', NULL, 'info', 2, '20000000-0000-4000-8000-000000000002'),
('20000000-0000-4000-8000-000000000010', 'INFO-3', 'Quản lý dữ liệu, thông tin và nội dung số', 'Sắp xếp, lưu trữ, truy xuất và quản lý dữ liệu số để sử dụng an toàn, hiệu quả.', NULL, 'info', 3, '20000000-0000-4000-8000-000000000002'),
-- COMM
('20000000-0000-4000-8000-000000000011', 'COMM-1', 'Tương tác qua công nghệ số', 'Tương tác với người khác qua các nền tảng số bằng phương thức phù hợp với mục tiêu và bối cảnh.', NULL, 'communication', 1, '20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000012', 'COMM-2', 'Chia sẻ thông tin và nội dung qua công nghệ số', 'Chia sẻ dữ liệu và nội dung số, đồng thời ghi nhận nguồn và điều chỉnh quyền truy cập phù hợp.', NULL, 'communication', 2, '20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000013', 'COMM-3', 'Sử dụng công nghệ số để thực hiện trách nhiệm công dân', 'Sử dụng dịch vụ số để tham gia đời sống xã hội và thực hiện quyền, trách nhiệm công dân.', NULL, 'communication', 3, '20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000014', 'COMM-4', 'Hợp tác qua công nghệ số', 'Cùng tạo lập tài liệu, trao đổi ý tưởng và phối hợp công việc thông qua công cụ số.', NULL, 'communication', 4, '20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000015', 'COMM-5', 'Quy tắc ứng xử trên mạng', 'Giao tiếp tôn trọng, phù hợp và có trách nhiệm; nhận biết chuẩn mực ứng xử trong môi trường trực tuyến.', NULL, 'communication', 5, '20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000016', 'COMM-6', 'Quản lý danh tính số', 'Tạo lập và quản lý danh tính số, bảo vệ danh tiếng và dấu vết cá nhân trên các dịch vụ trực tuyến.', NULL, 'communication', 6, '20000000-0000-4000-8000-000000000003'),
-- CREATE
('20000000-0000-4000-8000-000000000017', 'CREATE-1', 'Phát triển nội dung số', 'Tạo và chỉnh sửa văn bản, hình ảnh, âm thanh, video hoặc các dạng nội dung số khác.', NULL, 'content', 1, '20000000-0000-4000-8000-000000000004'),
('20000000-0000-4000-8000-000000000018', 'CREATE-2', 'Tích hợp và tạo lập lại nội dung số', 'Kết hợp và điều chỉnh nội dung có sẵn để tạo sản phẩm mới, phù hợp với giấy phép và nguồn sử dụng.', NULL, 'content', 2, '20000000-0000-4000-8000-000000000004'),
('20000000-0000-4000-8000-000000000019', 'CREATE-3', 'Bản quyền và giấy phép sử dụng', 'Hiểu và tôn trọng bản quyền, giấy phép, quyền sở hữu trí tuệ khi sử dụng hoặc xuất bản nội dung số.', NULL, 'content', 3, '20000000-0000-4000-8000-000000000004'),
('20000000-0000-4000-8000-000000000020', 'CREATE-4', 'Lập trình', 'Phân tích vấn đề và xây dựng chuỗi chỉ dẫn để máy tính thực hiện nhiệm vụ hoặc giải quyết vấn đề.', NULL, 'content', 4, '20000000-0000-4000-8000-000000000004'),
-- SAFETY
('20000000-0000-4000-8000-000000000021', 'SAFETY-1', 'Bảo vệ thiết bị', 'Bảo vệ thiết bị và nội dung số trước rủi ro, đồng thời cập nhật và sử dụng biện pháp bảo mật phù hợp.', NULL, 'safety', 1, '20000000-0000-4000-8000-000000000005'),
('20000000-0000-4000-8000-000000000022', 'SAFETY-2', 'Bảo vệ dữ liệu cá nhân và quyền riêng tư', 'Bảo vệ dữ liệu cá nhân, quyền riêng tư và kiểm soát cách thông tin được thu thập, chia sẻ, sử dụng.', NULL, 'safety', 2, '20000000-0000-4000-8000-000000000005'),
('20000000-0000-4000-8000-000000000023', 'SAFETY-3', 'Bảo vệ sức khỏe và tinh thần', 'Sử dụng công nghệ số an toàn, cân bằng và lành mạnh; nhận biết ảnh hưởng tới sức khỏe thể chất và tinh thần.', NULL, 'safety', 3, '20000000-0000-4000-8000-000000000005'),
('20000000-0000-4000-8000-000000000024', 'SAFETY-4', 'Bảo vệ môi trường', 'Nhận biết tác động môi trường của thiết bị và dịch vụ số, lựa chọn cách sử dụng bền vững hơn.', NULL, 'safety', 4, '20000000-0000-4000-8000-000000000005'),
-- SOLVE
('20000000-0000-4000-8000-000000000025', 'SOLVE-1', 'Giải quyết vấn đề kỹ thuật', 'Nhận diện sự cố thiết bị hoặc phần mềm và áp dụng các bước xử lý phù hợp.', NULL, 'problem_solving', 1, '20000000-0000-4000-8000-000000000006'),
('20000000-0000-4000-8000-000000000026', 'SOLVE-2', 'Xác định nhu cầu và giải pháp công nghệ', 'Xác định nhu cầu, đánh giá công cụ số và lựa chọn giải pháp công nghệ phù hợp với hoàn cảnh.', NULL, 'problem_solving', 2, '20000000-0000-4000-8000-000000000006'),
('20000000-0000-4000-8000-000000000027', 'SOLVE-3', 'Sử dụng sáng tạo công nghệ số', 'Ứng dụng công nghệ số theo cách mới để tạo giá trị, cải tiến quy trình và giải quyết vấn đề.', NULL, 'problem_solving', 3, '20000000-0000-4000-8000-000000000006'),
('20000000-0000-4000-8000-000000000028', 'SOLVE-4', 'Xác định lỗ hổng năng lực số', 'Đánh giá năng lực số của bản thân, xác định điểm cần cải thiện và tìm cơ hội học tập phù hợp.', NULL, 'problem_solving', 4, '20000000-0000-4000-8000-000000000006'),
-- AI
('20000000-0000-4000-8000-000000000029', 'AI-1', 'Hiểu nguyên lý về A.I.', 'Nắm các khái niệm cơ bản về trí tuệ nhân tạo, dữ liệu, mô hình và cách hệ thống AI tạo kết quả.', NULL, 'ai', 1, '20000000-0000-4000-8000-000000000007'),
('20000000-0000-4000-8000-000000000030', 'AI-2', 'Đạo đức và trách nhiệm khi dùng A.I.', 'Nhận diện thiên lệch, quyền riêng tư, bản quyền và các rủi ro; sử dụng AI minh bạch, có trách nhiệm.', NULL, 'ai', 2, '20000000-0000-4000-8000-000000000007'),
('20000000-0000-4000-8000-000000000031', 'AI-3', 'Sử dụng và ra lệnh hiệu quả cho công cụ A.I.', 'Viết yêu cầu rõ ràng, kiểm tra đầu ra và lựa chọn công cụ AI phù hợp để hỗ trợ công việc.', NULL, 'ai', 3, '20000000-0000-4000-8000-000000000007');


INSERT INTO tags (id, name, slug) VALUES
('30000000-0000-4000-8000-000000000001', 'Giao tiếp', 'giao-tiep'),
('30000000-0000-4000-8000-000000000002', 'An toàn', 'an-toan'),
('30000000-0000-4000-8000-000000000003', 'Bảo mật', 'bao-mat'),
('30000000-0000-4000-8000-000000000004', 'Dữ liệu', 'du-lieu');

INSERT INTO posts (id, title, slug, content, image_url, level, author_id, visibility) VALUES
('40000000-0000-4000-8000-000000000001', 'Tìm kiếm thông tin đáng tin cậy', 'tim-kiem-thong-tin-dang-tin-cay', 'Bài học hướng dẫn cách xác định nguồn tin đáng tin cậy, kiểm tra bằng chứng và tránh tin giả.', '/assets/post_placeholder.jpg', 1, '10000000-0000-4000-8000-000000000001', 'series'),
('40000000-0000-4000-8000-000000000002', 'Quản lý dữ liệu cá nhân', 'quan-ly-du-lieu-ca-nhan', 'Tìm hiểu cách phân loại, sao lưu và kiểm soát dữ liệu cá nhân trên thiết bị số.', '/assets/post_placeholder.jpg', 3, '10000000-0000-4000-8000-000000000002', 'standalone'),
('40000000-0000-4000-8000-000000000003', 'Làm việc nhóm trực tuyến', 'lam-viec-nhom-truc-tuyen', 'Các nguyên tắc giao tiếp, chia sẻ tài liệu và phân công công việc trong môi trường trực tuyến.', '/assets/post_placeholder.jpg', 3, '10000000-0000-4000-8000-000000000001', 'series'),
('40000000-0000-4000-8000-000000000004', 'Tạo nội dung số có trách nhiệm', 'tao-noi-dung-so-co-trach-nhiem', 'Hướng dẫn thiết kế thông tin rõ ràng, trích dẫn nguồn và tôn trọng bản quyền.', '/assets/post_placeholder.jpg', 1, '10000000-0000-4000-8000-000000000002', 'standalone'),
('40000000-0000-4000-8000-000000000005', 'Nhận diện lừa đảo trực tuyến', 'nhan-dien-lua-dao-truc-tuyen', 'Nhận biết email giả mạo, liên kết độc hại và các dấu hiệu lừa đảo phổ biến.', '/assets/post_placeholder.jpg', 5, '10000000-0000-4000-8000-000000000001', 'series');

INSERT INTO post_skill_targets (post_id, skill_id, level) VALUES
('40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000008', 1),
('40000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000022', 3),
('40000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000014', 3),
('40000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000017', 1),
('40000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000022', 5);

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

INSERT INTO courses (id, title, slug, description, image_url, level, access_mode, status, created_by) VALUES
('70000000-0000-4000-8000-000000000001', 'Hành trình năng lực số', 'hanh-trinh-nang-luc-so', 'Khóa học toàn diện giúp sinh viên phát triển sáu lĩnh vực năng lực số thiết yếu.', '/images/post_placeholder.jpg', 3, 'sequential', 'published', '10000000-0000-4000-8000-000000000001');

INSERT INTO course_skill_targets (course_id, skill_id, level) VALUES
('70000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000008', 2),
('70000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000014', 3),
('70000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000017', 3),
('70000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000022', 4),
('70000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000026', 4),
('70000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000029', 5);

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
('80000000-0000-4000-8000-000000000001', 'Cây kỹ năng số', 'Lộ trình phát triển sáu lĩnh vực năng lực số, gồm DigComp 3.0 và A.I., dành cho sinh viên.');

INSERT INTO skill_tree_nodes (id, skill_tree_id, skill_id, title, parent_node_id, position_x, position_y, target_course_id, target_series_id, target_post_id) VALUES
('81000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000009', 'Đánh giá thông tin', NULL, 0, 0, '70000000-0000-4000-8000-000000000001', NULL, NULL),
('81000000-0000-4000-8000-000000000002', '80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000014', 'Hợp tác trực tuyến', '81000000-0000-4000-8000-000000000001', -160, 180, NULL, NULL, '40000000-0000-4000-8000-000000000003'),
('81000000-0000-4000-8000-000000000003', '80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000017', 'Tạo nội dung', '81000000-0000-4000-8000-000000000001', 160, 180, NULL, NULL, '40000000-0000-4000-8000-000000000004'),
('81000000-0000-4000-8000-000000000004', '80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000022', 'Bảo vệ dữ liệu cá nhân', '81000000-0000-4000-8000-000000000002', -240, 360, NULL, '50000000-0000-4000-8000-000000000001', NULL),
('81000000-0000-4000-8000-000000000005', '80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000026', 'Lựa chọn giải pháp công nghệ', '81000000-0000-4000-8000-000000000003', 240, 360, '70000000-0000-4000-8000-000000000001', NULL, NULL),
('81000000-0000-4000-8000-000000000006', '80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000029', 'Nguyên lý trí tuệ nhân tạo', '81000000-0000-4000-8000-000000000001', 0, 540, NULL, NULL, NULL);

INSERT INTO skill_tree_skills (skill_tree_id, skill_id) VALUES
('80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002'),
('80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003'),
('80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004'),
('80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000005'),
('80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000006'),
('80000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000007');

INSERT INTO skill_tree_connections (id, skill_tree_id, source_node_id, target_node_id, path_points) VALUES
('82000000-0000-4000-8000-000000000001', '80000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000002', '[]'),
('82000000-0000-4000-8000-000000000002', '80000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000003', '[]'),
('82000000-0000-4000-8000-000000000003', '80000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000002', '81000000-0000-4000-8000-000000000004', '[]'),
('82000000-0000-4000-8000-000000000005', '80000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000001', '81000000-0000-4000-8000-000000000006', '[]'),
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


-- 1. skill_assessment_questions
INSERT INTO public.skill_assessment_questions (id, question_text, question_type, "position", created_at, updated_at) VALUES
('1064c863-158c-46dc-99ea-4bb7314b67ae', 'Đang gấp làm slide cho buổi sáng mai mà không nhớ rõ một mốc số liệu, bước đầu tiên bạn thường làm là gì?', 'single_choice', 0, '2026-12-20 03:10:23.579+00', '2026-12-20 03:13:52.926+00'),
('2cb3583c-5e7c-4737-91e1-2351a9a22ecf', 'Một bài đăng kèm thông tin "gây sốc" đang được chia sẻ rầm rộ trong group lớp. Điều gì khiến bạn chững lại lâu nhất?', 'single_choice', 0, '2026-12-20 03:18:24.849+00', '2026-12-20 03:18:24.849+00'),
('3a4a395c-1e36-4406-83b6-a4e1531f79ed', 'Vừa làm xong bài tập nhóm, bạn mở hộp thoại Save as / Upload lên thư mục chung nhưng thấy hai file cũ có tên gần giống nhau (BaoCao_Nhom3_v2 và BaoCao_Nhom3_sua). Bạn sẽ làm gì tiếp theo?', 'single_choice', 0, '2026-12-20 03:20:47.215+00', '2026-12-20 03:21:48.825+00'),
('b8ac1d1e-264f-46e2-aaed-fdeb8966c338', 'Khi đọc bản nháp nhóm, bạn thấy một đoạn bị lạc đề nhưng không muốn làm bạn kia tự ái. Bạn thao tác thế nào?', 'single_choice', 0, '2026-12-20 03:26:06.141+00', '2026-12-20 03:30:35.664+00'),
('de754f69-86c6-40d0-b0b5-9e2e29237762', 'Khi đăng một bản tóm tắt tài liệu ôn tập lên nhóm, điều nào thường khiến bạn suy nghĩ trước khi bấm gửi?', 'single_choice', 0, '2026-12-20 03:29:07.607+00', '2026-12-20 03:30:53.854+00'),
('473a98f2-69d1-4147-893d-b9faa4a27d13', 'Trường mở đợt khảo sát chất lượng đào tạo hoặc cổng dịch vụ công có thay đổi thủ tục đăng ký giấy tờ. Phản xạ của bạn là:', 'single_choice', 0, '2026-12-20 03:33:10.932+00', '2026-12-20 03:33:10.932+00'),
('fb1912f5-e65b-45a9-9be7-e4dc32b94e5e', 'Còn 6 tiếng nữa là nộp bài nhóm, 3 người cùng sửa chung một file và bắt đầu đè lên nhau. Bạn thường làm gì?', 'single_choice', 0, '2026-12-20 03:35:08.235+00', '2026-12-20 03:35:08.235+00'),
('e64d5f57-40b1-42d7-9338-80311c4fa4e2', 'Một bài đăng tranh luận về điểm rèn luyện hoặc thực tập trên diễn đàn trường bắt đầu công kích cá nhân. Bạn ở vị trí nào?', 'single_choice', 0, '2026-12-20 03:37:24.985+00', '2026-12-20 03:37:24.985+00'),
('86fb58dd-7358-4109-9fb2-17ed7c70c861', 'Giả sử giảng viên hướng dẫn khóa luận hoặc nhà tuyển dụng thực tập gõ tên bạn lên mạng tối nay, bạn thấy sao?', 'single_choice', 0, '2026-12-20 03:39:23.326+00', '2026-12-20 03:39:23.326+00'),
('d1dc1326-0b13-4360-a06d-503f5a6ee053', 'Được giao làm poster hoặc slide giới thiệu dự án cuối kỳ, khoảnh khắc bắt tay vào làm của bạn thường là:', 'single_choice', 0, '2026-12-20 03:41:51.639+00', '2026-12-20 03:41:51.639+00'),
('2e41e81e-0466-4735-a05a-ed4742eefc7c', 'Bạn tìm được bộ tài liệu ôn tập từ 4 năm trước rất có tâm, nhưng luật/giáo trình đã đổi. Cách xử lý tự nhiên của bạn là:', 'single_choice', 0, '2026-12-20 03:43:49.774+00', '2026-12-20 03:43:49.774+00'),
('45cec748-097f-4bb5-82b9-f1f236deca13', 'Đang chèn nhạc nền, icon hoặc trích đoạn phim vào video dự thi, điều gì lướt qua đầu bạn?', 'single_choice', 0, '2026-12-20 03:45:30.818+00', '2026-12-20 03:45:30.818+00'),
('4e63e354-d7d8-4834-8f50-81785d8fe134', 'Bạn xuất được file Excel/CSV từ khảo sát nhưng có 80 dòng bị lệch định dạng (ví dụ cột ngày tháng lộn xộn, viết hoa/thường lung tung). Bạn xử lý thế nào?', 'single_choice', 0, '2026-12-20 03:50:35.39+00', '2026-12-20 03:50:35.39+00'),
('fd88c4cb-392a-43a9-af2a-53d7bdebb046', 'Điện thoại báo có phiên đăng nhập tài khoản email từ một tỉnh khác. Bạn bấm gì trước?', 'single_choice', 0, '2026-12-20 03:54:13.612+00', '2026-12-20 03:54:13.612+00'),
('8afe58f4-3014-43e5-b053-837a93c42f08', 'Cài một app ghi chú hoặc quét tài liệu mới thấy hỏi quyền truy cập danh bạ, vị trí, bộ nhớ. Phản xạ của bạn là:', 'single_choice', 0, '2026-12-20 03:56:10.795+00', '2026-12-20 03:56:10.795+00'),
('1a9031f3-5ca7-4c54-9fad-5609c2bff70d', 'Sau một ngày ngồi máy tính làm báo cáo và lướt mạng, bạn nhận ra mình quá tải khi nào?', 'single_choice', 0, '2026-12-20 03:58:08.579+00', '2026-12-20 03:58:08.579+00'),
('3c5b38e8-d012-4f6e-862a-50cdd1f23820', 'Khi nghe nói về "dấu chân carbon của công nghệ", hành động nào thực sự có trong tuần của bạn?', 'single_choice', 0, '2026-12-20 04:01:04.869+00', '2026-12-20 04:01:04.869+00'),
('ff7a8dc4-f545-47f8-80a7-7d997ca3f4fa', '5 phút trước hạn nộp bài, cổng LMS báo lỗi 500 và không tải file lên được. Bạn làm gì đầu tiên?', 'single_choice', 0, '2026-12-20 04:05:09.145+00', '2026-12-20 04:05:09.145+00'),
('c72b3b8d-c471-4c29-ac5e-02b4380fccb5', 'Cả nhóm cần vẽ sơ đồ quy trình cho báo cáo cuối kỳ nhưng chưa ai từng dùng công cụ phù hợp. Bạn ưu tiên tiêu chí nào đầu tiên?', 'single_choice', 0, '2026-12-20 04:08:10.814+00', '2026-12-20 04:08:10.814+00'),
('f0754e36-79f3-49a0-981f-7f4502a812bb', 'Nhìn lại các đồ án/bài tập đã làm, cách bạn dùng công nghệ gần nhất với:', 'single_choice', 0, '2026-12-20 04:10:12.656+00', '2026-12-20 04:10:12.656+00'),
('b7edee10-c146-4672-9a89-fb80bd3ec07d', 'Phát hiện mình yếu một kỹ năng số (ví dụ làm bảng Pivot, trích dẫn tự động, xử lý ảnh), bạn thường:', 'single_choice', 0, '2026-12-20 04:12:14.868+00', '2026-12-20 04:12:14.868+00'),
('df60008d-cfed-4b2a-8026-5d1aed93c6ae', 'Đọc một câu trả lời của AI mượt mà, đầy đủ luận điểm, phản xạ đầu tiên của bạn là:', 'single_choice', 0, '2026-12-20 04:14:48.176+00', '2026-12-20 04:14:48.176+00'),
('efde12f2-fdaf-461c-9918-45ae21d2eeed', 'Trong tuần qua, cách bạn dùng AI sát thực tế nhất là:', 'single_choice', 0, '2026-12-20 04:18:00.712+00', '2026-12-20 04:18:00.712+00'),
('ef61a14a-52f3-4969-9d8c-c92fcf0f1d93', 'Trước khi dán dữ liệu khảo sát, bệnh án, mã nguồn hoặc đề cương vào khung chat AI, điều gì làm bạn khựng lại?', 'single_choice', 0, '2026-12-20 04:20:41.33+00', '2026-12-20 04:20:41.33+00');

-- 2. skill_assessment_options: score is an absolute proficiency value out of 100, not normalized to each question's local maximum.
INSERT INTO public.skill_assessment_options (id, question_id, option_text, score, "position") VALUES
('9d141375-e70d-4ca5-87de-3ab916f971bb', '1064c863-158c-46dc-99ea-4bb7314b67ae', 'Mở kết quả đầu tiên hiện ra trên Google/TikTok, thấy hợp ý thì lấy luôn.', 20, 0),
('83a9e45a-0f03-4dc8-85c9-937f62ce83f7', '1064c863-158c-46dc-99ea-4bb7314b67ae', 'Đổi vài từ khóa hoặc nhảy sang trang quen thuộc (Wikipedia, báo lớn) nếu kết quả đầu chưa chắc.', 30, 1),
('15ecd4b8-9f97-46ce-b6aa-fee148072ad6', '1064c863-158c-46dc-99ea-4bb7314b67ae', 'Dùng từ khóa tiếng Anh/bộ lọc thời gian, mở song song vài nguồn học thuật hoặc báo cáo để đối chiếu.', 40, 2),
('c06e7a3f-c06d-4adc-92bd-4f2d7d0ecf45', '1064c863-158c-46dc-99ea-4bb7314b67ae', 'Lưu lại bộ từ khóa/đường dẫn chuẩn và chia sẻ cho nhóm để lần sau ai tra cũng ra đúng nguồn', 50, 3),
('eaa88d80-81d5-44c6-bf48-9758e59c00b7', '2cb3583c-5e7c-4737-91e1-2351a9a22ecf', 'Mấy bình luận tranh cãi bên dưới xem phe nào đông hơn.', 20, 0),
('0afd9bf6-c033-43d0-b0ca-0cbd53df5b20', '2cb3583c-5e7c-4737-91e1-2351a9a22ecf', 'Năm đăng bài và tên fanpage xem có phải "câu view" không.', 30, 1),
('f8efed39-d079-4292-acca-6c9d49a6a7b7', '2cb3583c-5e7c-4737-91e1-2351a9a22ecf', 'Xem còn nơi nào khác đăng tin tương tự không, các nhà báo lớn, chính thức củ nhà nước,...', 40, 2),
('1c1ae02e-d4d1-40fa-8e14-83cc3265edb8', '2cb3583c-5e7c-4737-91e1-2351a9a22ecf', 'Kiểm tra lại thông tin, xác định thời gian và chi tiết có đúng với thông tin hay không.', 50, 3),
('f29c6a3f-b0ad-4694-b74a-45d3c0ebeba7', '3a4a395c-1e36-4406-83b6-a4e1531f79ed', 'Lưu đè lên file thấy mới nhất hoặc đặt tên tạm BaoCao_moi rồi gửi luôn.', 10, 0),
('d941213c-b044-4ec0-8d26-9495ec12d47e', '3a4a395c-1e36-4406-83b6-a4e1531f79ed', 'Tải cả hai về máy xem lướt qua, rồi lưu bản nào có vẻ đủ ý nhất.', 20, 1),
('b6a0437a-3ac7-47e9-a30c-483591a466ef', '3a4a395c-1e36-4406-83b6-a4e1531f79ed', 'Mở lịch sử phiên bản hoặc so sánh mốc giờ/người sửa, đặt lại tên theo quy tắc ngày–phiên bản rồi mới tải lên.', 30, 2),
('26eba892-b6bf-4be6-b11c-c89bc4e6bf7b', '3a4a395c-1e36-4406-83b6-a4e1531f79ed', 'Gộp phần thay đổi vào bản chuẩn, cập nhật nhật ký phiên bản và nhắc cả nhóm theo đúng quy ước đặt tên đã thống nhất.', 40, 3),
('1f84f44e-6b96-417c-a7a8-f7b9a4e34ae3', 'b8ac1d1e-264f-46e2-aaed-fdeb8966c338', 'Gõ thẳng vào nhóm chat chung cho tiện, ai đọc thì đọc.', 10, 0),
('7945a4c6-2469-4adc-9d6e-bac67bb51c18', 'b8ac1d1e-264f-46e2-aaed-fdeb8966c338', 'Nhắn riêng hoặc gọi nhanh qua Zalo/Messenger để đỡ ngại.', 20, 1),
('18dd4c80-f2bb-45ec-8671-01002532b18c', 'b8ac1d1e-264f-46e2-aaed-fdeb8966c338', 'Cân nhắc giờ giấc, giọng văn và chọn kênh phù hợp (comment trên Docs thay vì nhắn dồn).', 30, 2),
('0fe69b0e-d5b2-4660-8038-833d2dcb0e2c', 'b8ac1d1e-264f-46e2-aaed-fdeb8966c338', 'Ngay từ buổi họp đầu, cả nhóm thống nhất kênh nào dùng cho chốt việc, góp ý.', 40, 3),
('6c807f7f-8243-46f3-a93e-b845464755ca', 'de754f69-86c6-40d0-b0b5-9e2e29237762', 'Trình bày có đẹp không, đăng lúc này có nhiều người thả tim không.', 10, 0),
('251af634-7831-4ab9-b6c1-6157c0f4ea7a', 'de754f69-86c6-40d0-b0b5-9e2e29237762', 'Đã ghi tên người soạn và chỉnh quyền xem chưa', 30, 1),
('c98b287d-07dd-4493-8d98-e5bf91a75e68', 'de754f69-86c6-40d0-b0b5-9e2e29237762', 'Người đọc ở lớp khác có hiểu nhầm tài liệu này là cho môn khác không.', 40, 2),
('b319ab29-7f1b-4383-a218-b4074d457e5f', 'de754f69-86c6-40d0-b0b5-9e2e29237762', 'Đóng gói kèm mục lục, nguồn gốc và đặt tên tài liệu để mọi người dễ hiểu.', 45, 3),
('b61dc153-3fd0-4a12-bbdd-c9dcf12eb03d', '473a98f2-69d1-4147-893d-b9faa4a27d13', 'Bỏ qua hoặc đợi bạn bè làm trước rồi hỏi ké.', 10, 0),
('4d563648-73ee-4961-aa7d-4d9381895e07', '473a98f2-69d1-4147-893d-b9faa4a27d13', 'Đọc hướng dẫn từng bước và tự hoàn thành trên cổng thông tin.', 20, 1),
('a4a2a1cc-4f90-4518-822c-3cf33d487184', '473a98f2-69d1-4147-893d-b9faa4a27d13', 'So sánh quy định mới với cũ, lưu lại minh chứng và gửi phản hồi nếu thấy biểu mẫu bất hợp lý.', 30, 2),
('b53421fa-f72e-4f06-bf50-82a7070ca287', '473a98f2-69d1-4147-893d-b9faa4a27d13', 'Viết lại các bước cho sinh viên khóa dưới.', 40, 3),
('5aff6839-8843-4fb5-862c-0a6fffba987f', 'fb1912f5-e65b-45a9-9be7-e4dc32b94e5e', 'Làm xong phần của mình, gửi lên rồi ngồi đợi trưởng nhóm ghép.', 20, 0),
('13f3630a-06c6-4150-8b16-ba220bc5aec0', 'fb1912f5-e65b-45a9-9be7-e4dc32b94e5e', 'Vào sửa trực tiếp chỗ trống và nhắn vài dòng nhắc.', 30, 1),
('c6c213ab-149f-41ea-8040-d41dc197e461', 'fb1912f5-e65b-45a9-9be7-e4dc32b94e5e', 'Khóa tạm vùng đang xung đột, rà lịch sử chỉnh sửa và chia lại đầu việc theo từng mục.', 40, 2),
('37e76456-1aca-4cd9-abee-eaba0582046b', 'fb1912f5-e65b-45a9-9be7-e4dc32b94e5e', 'Dựng quy trình làm việc, để nhóm không tự sửa các phần của người khác.', 50, 3),
('8e459b93-e0a0-49c5-9f67-528c5b17ab8b', 'e64d5f57-40b1-42d7-9338-80311c4fa4e2', 'Lướt qua hoặc thả reaction cho có, không muốn dính vào.', 20, 0),
('8eb850e0-e850-4f97-b6c2-a912da97f8b5', 'e64d5f57-40b1-42d7-9338-80311c4fa4e2', 'Giữ ngôn từ lịch sự, không chửi đổng dù bực.', 35, 1),
('fe774d33-d120-4af0-a3a3-7e031268a7e6', 'e64d5f57-40b1-42d7-9338-80311c4fa4e2', 'Chỉ ra chỗ đang tranh cãi nằm ở giả định nào, tách luận điểm khỏi người nói để hạ nhiệt.', 50, 2),
('b5b253d4-ef92-49ed-9c87-74c11b77b744', 'e64d5f57-40b1-42d7-9338-80311c4fa4e2', 'Tham gia tranh luận, sẽ cố kiềm chế bản thân nếu có thể.', 10, 3),
('ec519065-bea8-4756-9cc7-4d7aa2223942', '86fb58dd-7358-4109-9fb2-17ed7c70c861', 'Chưa bao giờ để ý mình hiện ra thế nào trên mạng.', 10, 0),
('a9ea4746-650c-485b-8662-3ce71eee6d1e', '86fb58dd-7358-4109-9fb2-17ed7c70c861', 'Hơi ngại vì còn vài status/ảnh cũ thời cấp 3 nghe hơi "trẻ trâu".', 25, 1),
('e61f4981-1470-41e7-aee2-05fa67cfc27a', '86fb58dd-7358-4109-9fb2-17ed7c70c861', 'Khá chủ động vì đã lọc quyền riêng tư, tách tài khoản cá nhân và hồ sơ học thuật/nghề nghiệp.', 50, 2),
('86b9e172-048b-407e-bbb8-36431ab11021', '86fb58dd-7358-4109-9fb2-17ed7c70c861', 'Có chân dung chuyên môn rõ ràng trên các nền tảng và có lịch sử hoạt động tốt trên mạng.', 45, 3),
('9d42f5f9-12cc-44e0-b848-22ec6b6ef260', 'd1dc1326-0b13-4360-a06d-503f5a6ee053', 'Chọn một template có sẵn, dùng A.I cho đẹp, sửa lại tí là xong.', 25, 0),
('369ce980-b479-4a76-b24f-5422465ec6c7', 'd1dc1326-0b13-4360-a06d-503f5a6ee053', 'Tự kẻ khung cơ bản bằng công cụ mình quen nhất.', 30, 1),
('fdd669a5-0d32-422a-b8aa-7cf19c6ef190', 'd1dc1326-0b13-4360-a06d-503f5a6ee053', 'Điều chỉnh kiểu chữ, bảng biểu,... theo cách người xem sẽ lướt trên màn hình.', 40, 2),
('cd5ea958-3e81-4002-9dda-36ce7b717902', '2e41e81e-0466-4735-a05a-ed4742eefc7c', 'Giữ nguyên vì thấy khung ý vẫn còn hợp.', 10, 0),
('e2d75ff3-e47e-4260-975a-fa6fb2bd78ab', '2e41e81e-0466-4735-a05a-ed4742eefc7c', 'Nhặt vài đoạn ưng ý ghép với ghi chú mới thành bản nháp.', 30, 1),
('1d7ccb30-ac85-4049-a1f6-b0269ca91c9b', '2e41e81e-0466-4735-a05a-ed4742eefc7c', 'Viết lại cấu trúc, cập nhật số liệu/quy định mới và gắn với bối cảnh hiện tại.', 40, 2),
('d1b0b3ae-3790-4ce8-8a80-88c606fd8441', '2e41e81e-0466-4735-a05a-ed4742eefc7c', 'Chuyển hóa thành bộ học liệu mở có phân mức cho nhiều nhóm học(cơ bản, nâng cao,..).', 50, 3),
('ad04bdc2-ef84-4183-afc6-7341b90e1f3d', '45cec748-097f-4bb5-82b9-f1f236deca13', 'Tải được về máy thì chắc dùng được.', 15, 0),
('77367e87-f23d-4b9e-830d-3c503b8e0d39', '45cec748-097f-4bb5-82b9-f1f236deca13', 'Liếc xem có chữ "free" hay cấm thương mại không.', 25, 1),
('739b9719-d2be-439c-8889-0eecd9b49adf', '45cec748-097f-4bb5-82b9-f1f236deca13', 'Kiểm tra đúng loại giấy phép (CC, bản quyền, phạm vi dùng) và ghi nguồn đúng chuẩn.', 40, 2),
('00b29eeb-abce-4786-8e09-6f605bae160e', '45cec748-097f-4bb5-82b9-f1f236deca13', 'Thiết lập danh mục kiểm tra giấy phép.', 50, 3),
('8f611f52-f085-47b7-9816-8ecc31850ba7', '4e63e354-d7d8-4834-8f50-81785d8fe134', 'Mở file ra sửa tay từng dòng cho chắc, sợ dùng công cụ làm hỏng số liệu.', 20, 0),
('52b13d1d-1e4b-47aa-8b81-5e6d412edb0a', '4e63e354-d7d8-4834-8f50-81785d8fe134', 'Dùng A.I, hoặc Find & Replace, Fill hoặc công thức cơ bản (TRIM, PROPER) rồi kéo xuống.', 30, 1),
('5f5c31ed-5dc9-4554-a6b0-caae3e80059d', '4e63e354-d7d8-4834-8f50-81785d8fe134', 'Chạy script nhỏ / macro có kiểm tra lại vài dòng mẫu sau khi chạy.', 40, 2),
('a8d8c591-65e2-4316-b0ed-45884a1d6ab9', '4e63e354-d7d8-4834-8f50-81785d8fe134', 'Nhờ bạn, hoặc tự viết đoạn xử lý sẵn và lưu lại để các khảo sát sau dùng tiếp.', 50, 3),
('eee7b208-c60e-42a9-9082-ca7f84db4a20', 'fd88c4cb-392a-43a9-af2a-53d7bdebb046', 'Đổi mật khẩu ngay rồi thôi.', 25, 0),
('0b1c1f69-e90b-4cd9-9519-4793d85df3d0', 'fd88c4cb-392a-43a9-af2a-53d7bdebb046', 'Bỏ qua thông báo vì nghĩ hệ thống gửi tin trễ.', 10, 1),
('8fa29721-8828-4d68-a954-7c4cd54cf4c7', 'fd88c4cb-392a-43a9-af2a-53d7bdebb046', 'Đăng xuất các thiết bị lạ, bật xác thực 2 lớp.', 30, 2),
('5df1ff17-545b-44d3-937c-cce9ce3a00fe', 'fd88c4cb-392a-43a9-af2a-53d7bdebb046', 'Chặn phiên truy cập, kiểm tra nhật ký bảo mật.', 50, 3),
('1586c82a-3717-49e0-8afb-ca273cc3f370', '8afe58f4-3014-43e5-b053-837a93c42f08', 'Bấm "Cho phép tất cả" để vào việc cho nhanh.', 20, 0),
('50f021ed-7747-4956-8252-22c2b192e2ea', '8afe58f4-3014-43e5-b053-837a93c42f08', 'Tắt bớt vài quyền nghe có vẻ không liên quan.', 30, 1),
('7463e6c8-f9da-434a-aed7-257703c14248', '8afe58f4-3014-43e5-b053-837a93c42f08', 'Đọc mục đích thu thập, dùng email phụ hoặc giới hạn quyền.', 40, 2),
('67e1e740-f454-45cd-a856-c217dfa25026', '8afe58f4-3014-43e5-b053-837a93c42f08', 'Đánh giá rủi ro rò rỉ từ đầu, và giới hạn quyền.', 45, 3),
('14c1af5e-c0c1-41a7-a586-d1a6440bf664', '1a9031f3-5ca7-4c54-9fad-5609c2bff70d', 'Tới lúc mắt rát, cổ cứng hoặc mất ngủ mới biết.', 10, 0),
('850215f7-0411-4622-a927-d219ab2cdd75', '1a9031f3-5ca7-4c54-9fad-5609c2bff70d', 'Có thói quen tự nhắc đứng dậy giãn cơ hoặc tắt thông báo lúc học.', 30, 1),
('801f6e77-08c3-407b-a7f3-bb2fd1766c4f', '1a9031f3-5ca7-4c54-9fad-5609c2bff70d', 'Xây lịch làm việc/họp trực tuyến có giới hạn giờ', 40, 2),
('623fb6f5-35a0-4865-9845-424b6d3a9684', '1a9031f3-5ca7-4c54-9fad-5609c2bff70d', 'Giữ nhịp nghỉ chủ động, hỏi thăm bạn bè khi thấy căng.', 50, 3),
('edcaa033-b332-47a8-bf27-d58c1d4ee81f', '3c5b38e8-d012-4f6e-862a-50cdd1f23820', 'Ít khi liên hệ việc dùng app/máy tính với môi trường.', 10, 0),
('7259c5e0-9400-49a1-84b4-df3e3a85590d', '3c5b38e8-d012-4f6e-862a-50cdd1f23820', 'Tắt máy khi nghỉ dài, hạn chế in giấy không cần thiết.', 30, 1),
('0ff8f5dd-14a3-4854-bf15-4941681eb83e', '3c5b38e8-d012-4f6e-862a-50cdd1f23820', 'Xóa file rác trên cloud, kéo dài tuổi thọ thiết bị và đem đồ cũ đi thu gom đúng chỗ.', 40, 2),
('d388a21a-cb30-46e9-af4b-b100f2ea3fd5', '3c5b38e8-d012-4f6e-862a-50cdd1f23820', 'Ước lượng chi phí tài nguyên tính toán (lưu trữ) và tối ưu để giảm lãng phí.', 50, 3),
('d135ed2f-73de-454e-a8c9-8528a8127155', 'ff7a8dc4-f545-47f8-80a7-7d997ca3f4fa', 'F5 liên tục hoặc nhắn cầu cứu bạn rành công nghệ nhất.', 20, 0),
('fea00e1e-003a-4e67-ae15-3b777611ae99', 'ff7a8dc4-f545-47f8-80a7-7d997ca3f4fa', 'Copy mã lỗi lên Google tìm cách sửa nhanh hoặc đổi trình duyệt.', 40, 1),
('8c860e86-4576-4fa8-9901-965ce1a779bd', 'ff7a8dc4-f545-47f8-80a7-7d997ca3f4fa', 'Chụp màn hình lỗi, thử đổi mạng/thiết bị, rồi gửi minh chứng cho giảng viên.', 50, 2),
('8d4ddd94-e0e0-4efa-bcc6-524b34aa6bd4', 'c72b3b8d-c471-4c29-ac5e-02b4380fccb5', '. Thấy bạn bè đang dùng app nào thì tải app đó cho đỡ phải học lại.', 20, 0),
('005d0dff-9669-4a84-930d-b541fbc365de', 'c72b3b8d-c471-4c29-ac5e-02b4380fccb5', 'Thử 1–2 công cụ miễn phí, chọn cái kéo thả nhanh và dễ nhìn nhất.', 30, 1),
('2cc8239e-860d-464d-9a76-7af385864be8', 'c72b3b8d-c471-4c29-ac5e-02b4380fccb5', 'So sánh khả năng xuất file chuẩn, giới hạn bản miễn phí, bảo mật dữ liệu và vẽ thử.', 50, 2),
('4fbd8c7b-ce68-47ab-9f7d-f3168f2bcca6', 'c72b3b8d-c471-4c29-ac5e-02b4380fccb5', 'Google để tìm công cụ có chức năng theo yêu cầu.', 35, 3),
('7404538b-acb4-4578-ad45-5be90b2e8574', 'f0754e36-79f3-49a0-981f-7f4502a812bb', 'Làm đúng đề bài và khung mẫu có sẵn.', 20, 0),
('21a38bd2-ad79-4a67-8a29-8fd2202a0e14', 'f0754e36-79f3-49a0-981f-7f4502a812bb', 'Chỉnh màu sắc, hiệu ứng cho hợp gu cá nhân.', 30, 1),
('a9fc083c-6d00-4b8b-918c-b04522b3fa66', 'f0754e36-79f3-49a0-981f-7f4502a812bb', 'Ghép nhiều công cụ/nguồn dữ liệu lại để rút ngắn thời gian làm.', 45, 2),
('b4c248f8-4d7b-4ee9-9c0f-1ce5d5babbd7', 'f0754e36-79f3-49a0-981f-7f4502a812bb', 'Tạo ra cách làm mới mà người khác có thể áp dụng.', 50, 3),
('1be15894-1cd6-44e1-b2f8-6c58f2627ce1', 'b7edee10-c146-4672-9a89-fb80bd3ec07d', 'Để đó, khi nào môn bắt buộc mới học.', 10, 0),
('88c4b933-8c99-4c15-9914-2f9d2ab25218', 'b7edee10-c146-4672-9a89-fb80bd3ec07d', 'Xem video chữa cháy đúng chỗ đang kẹt.', 20, 1),
('b4edb28d-6454-40e6-94e0-80a1fb93c0c5', 'b7edee10-c146-4672-9a89-fb80bd3ec07d', 'Đặt mục tiêu theo khung kỹ năng và luyện tập khi cần.', 40, 2),
('a7a53709-db52-403d-8327-dd1526a88983', 'b7edee10-c146-4672-9a89-fb80bd3ec07d', 'Lập lộ trình đánh giá bản thân và dành thời gian làm dự án riêng.', 50, 3),
('fb6b9438-1586-468c-9d89-1b0a659a4054', 'df60008d-cfed-4b2a-8026-5d1aed93c6ae', 'Chắc nó nắm đúng vấn đề rồi.', 10, 0),
('6e976de6-aa70-42df-af81-dd1a59eadb2e', 'df60008d-cfed-4b2a-8026-5d1aed93c6ae', 'Nghe hợp lý đấy, nhưng vẫn có thể bịa số liệu hoặc trích dẫn.', 30, 1),
('dc9ad600-440c-46ba-8a75-433ff94ed3c9', 'df60008d-cfed-4b2a-8026-5d1aed93c6ae', 'Đang dự đoán theo xác suất và ngữ cảnh—cần soi lại giả định.', 45, 2),
('76a5e224-597d-4912-8c2e-cde57dfdc840', 'df60008d-cfed-4b2a-8026-5d1aed93c6ae', 'Dùng nhiều mô hình A.I, và kiểm tra lại nguồn.', 40, 3),
('9af6fbb7-5fb0-4cf0-b4ff-ed1f7f17c98a', 'efde12f2-fdaf-461c-9918-45ae21d2eeed', 'Hỏi cho vui, giải trí hoặc tóm tắt nhanh một đoạn văn.', 30, 0),
('f76ffef7-6a66-4ba3-95ad-fb6bfcf3fffc', 'efde12f2-fdaf-461c-9918-45ae21d2eeed', 'Nhờ viết nháp, dịch, gợi ý ý tưởng và sửa lại câu lệnh cho sát ý hơn.', 35, 1),
('77b21205-2de8-468a-8901-3b78ded86b28', 'efde12f2-fdaf-461c-9918-45ae21d2eeed', ' Dùng nhiều lần chat, promt để ra sản phẩm hoàn chỉnh.', 45, 2),
('e1113640-5337-467c-ba2e-b9801c1e1aa4', 'efde12f2-fdaf-461c-9918-45ae21d2eeed', 'Gắn AI vào quy trình học hoặc sản phẩm nhóm.', 40, 3),
('3e00ff15-f124-4717-8c13-74b20f6b3282', 'efde12f2-fdaf-461c-9918-45ae21d2eeed', 'Tôi không sử dụng A.I', 5, 4),
('9f3a13a5-cc0d-4e37-8e0f-4d795288d8da', 'ef61a14a-52f3-4969-9d8c-c92fcf0f1d93', 'Gần như không khựng lại nếu là bản miễn phí.', 20, 0),
('4d033a89-2bb3-4eb2-bb54-8f93fcfa1c96', 'ef61a14a-52f3-4969-9d8c-c92fcf0f1d93', 'Chỉ tránh những thứ bị cấm rõ ràng trong quy chế.', 50, 1),
('f8866de0-5716-40e9-9fe7-452921d8465f', 'ef61a14a-52f3-4969-9d8c-c92fcf0f1d93', 'Che thông tin định danh/bảo mật.', 45, 2),
('7f584550-55f1-456c-8930-6a93f280e956', 'ef61a14a-52f3-4969-9d8c-c92fcf0f1d93', 'Hết token', 20, 3);

-- 3. skill_assessment_question_skills
INSERT INTO public.skill_assessment_question_skills (question_id, skill_id, points) VALUES
('1064c863-158c-46dc-99ea-4bb7314b67ae', '20000000-0000-4000-8000-000000000008', 1),
('2cb3583c-5e7c-4737-91e1-2351a9a22ecf', '20000000-0000-4000-8000-000000000009', 1),
('3a4a395c-1e36-4406-83b6-a4e1531f79ed', '20000000-0000-4000-8000-000000000010', 1),
('b8ac1d1e-264f-46e2-aaed-fdeb8966c338', '20000000-0000-4000-8000-000000000011', 1),
('de754f69-86c6-40d0-b0b5-9e2e29237762', '20000000-0000-4000-8000-000000000012', 1),
('473a98f2-69d1-4147-893d-b9faa4a27d13', '20000000-0000-4000-8000-000000000013', 1),
('fb1912f5-e65b-45a9-9be7-e4dc32b94e5e', '20000000-0000-4000-8000-000000000014', 1),
('e64d5f57-40b1-42d7-9338-80311c4fa4e2', '20000000-0000-4000-8000-000000000015', 1),
('86fb58dd-7358-4109-9fb2-17ed7c70c861', '20000000-0000-4000-8000-000000000016', 1),
('d1dc1326-0b13-4360-a06d-503f5a6ee053', '20000000-0000-4000-8000-000000000017', 1),
('2e41e81e-0466-4735-a05a-ed4742eefc7c', '20000000-0000-4000-8000-000000000018', 1),
('45cec748-097f-4bb5-82b9-f1f236deca13', '20000000-0000-4000-8000-000000000019', 1),
('4e63e354-d7d8-4834-8f50-81785d8fe134', '20000000-0000-4000-8000-000000000020', 1),
('fd88c4cb-392a-43a9-af2a-53d7bdebb046', '20000000-0000-4000-8000-000000000021', 1),
('8afe58f4-3014-43e5-b053-837a93c42f08', '20000000-0000-4000-8000-000000000022', 1),
('1a9031f3-5ca7-4c54-9fad-5609c2bff70d', '20000000-0000-4000-8000-000000000023', 1),
('3c5b38e8-d012-4f6e-862a-50cdd1f23820', '20000000-0000-4000-8000-000000000024', 1),
('ff7a8dc4-f545-47f8-80a7-7d997ca3f4fa', '20000000-0000-4000-8000-000000000025', 1),
('c72b3b8d-c471-4c29-ac5e-02b4380fccb5', '20000000-0000-4000-8000-000000000026', 1),
('f0754e36-79f3-49a0-981f-7f4502a812bb', '20000000-0000-4000-8000-000000000027', 1),
('b7edee10-c146-4672-9a89-fb80bd3ec07d', '20000000-0000-4000-8000-000000000028', 1),
('df60008d-cfed-4b2a-8026-5d1aed93c6ae', '20000000-0000-4000-8000-000000000029', 1),
('efde12f2-fdaf-461c-9918-45ae21d2eeed', '20000000-0000-4000-8000-000000000031', 1),
('ef61a14a-52f3-4969-9d8c-c92fcf0f1d93', '20000000-0000-4000-8000-000000000030', 1);
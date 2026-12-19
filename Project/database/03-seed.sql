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
    skill_assessment_options,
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
('20000000-0000-4000-8000-000000000008', 'INFO-1', 'Duyệt, tìm kiếm và lọc dữ liệu, thông tin và nội dung số', NULL, NULL, 'info', 1, '20000000-0000-4000-8000-000000000002'),
('20000000-0000-4000-8000-000000000009', 'INFO-2', 'Đánh giá dữ liệu, thông tin và nội dung số', NULL, NULL, 'info', 2, '20000000-0000-4000-8000-000000000002'),
('20000000-0000-4000-8000-000000000010', 'INFO-3', 'Quản lý dữ liệu, thông tin và nội dung số', NULL, NULL, 'info', 3, '20000000-0000-4000-8000-000000000002'),
('20000000-0000-4000-8000-000000000011', 'COMM-1', 'Tương tác qua công nghệ số', NULL, NULL, 'communication', 1, '20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000012', 'COMM-2', 'Chia sẻ thông tin và nội dung qua công nghệ số', NULL, NULL, 'communication', 2, '20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000013', 'COMM-3', 'Sử dụng công nghệ số để thực hiện trách nhiệm công dân', NULL, NULL, 'communication', 3, '20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000014', 'COMM-4', 'Hợp tác qua công nghệ số', NULL, NULL, 'communication', 4, '20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000015', 'COMM-5', 'Quy tắc ứng xử trên mạng', NULL, NULL, 'communication', 5, '20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000016', 'COMM-6', 'Quản lý danh tính số', NULL, NULL, 'communication', 6, '20000000-0000-4000-8000-000000000003'),
('20000000-0000-4000-8000-000000000017', 'CREATE-1', 'Phát triển nội dung số', NULL, NULL, 'content', 1, '20000000-0000-4000-8000-000000000004'),
('20000000-0000-4000-8000-000000000018', 'CREATE-2', 'Tích hợp và tạo lập lại nội dung số', NULL, NULL, 'content', 2, '20000000-0000-4000-8000-000000000004'),
('20000000-0000-4000-8000-000000000019', 'CREATE-3', 'Bản quyền và giấy phép sử dụng', NULL, NULL, 'content', 3, '20000000-0000-4000-8000-000000000004'),
('20000000-0000-4000-8000-000000000020', 'CREATE-4', 'Lập trình', NULL, NULL, 'content', 4, '20000000-0000-4000-8000-000000000004'),
('20000000-0000-4000-8000-000000000021', 'SAFETY-1', 'Bảo vệ thiết bị', NULL, NULL, 'safety', 1, '20000000-0000-4000-8000-000000000005'),
('20000000-0000-4000-8000-000000000022', 'SAFETY-2', 'Bảo vệ dữ liệu cá nhân và quyền riêng tư', NULL, NULL, 'safety', 2, '20000000-0000-4000-8000-000000000005'),
('20000000-0000-4000-8000-000000000023', 'SAFETY-3', 'Bảo vệ sức khỏe và tinh thần', NULL, NULL, 'safety', 3, '20000000-0000-4000-8000-000000000005'),
('20000000-0000-4000-8000-000000000024', 'SAFETY-4', 'Bảo vệ môi trường', NULL, NULL, 'safety', 4, '20000000-0000-4000-8000-000000000005'),
('20000000-0000-4000-8000-000000000025', 'SOLVE-1', 'Giải quyết vấn đề kỹ thuật', NULL, NULL, 'problem_solving', 1, '20000000-0000-4000-8000-000000000006'),
('20000000-0000-4000-8000-000000000026', 'SOLVE-2', 'Xác định nhu cầu và giải pháp công nghệ', NULL, NULL, 'problem_solving', 2, '20000000-0000-4000-8000-000000000006'),
('20000000-0000-4000-8000-000000000027', 'SOLVE-3', 'Sử dụng sáng tạo công nghệ số', NULL, NULL, 'problem_solving', 3, '20000000-0000-4000-8000-000000000006'),
('20000000-0000-4000-8000-000000000028', 'SOLVE-4', 'Xác định lỗ hổng năng lực số', NULL, NULL, 'problem_solving', 4, '20000000-0000-4000-8000-000000000006'),
('20000000-0000-4000-8000-000000000029', 'AI-1', 'Hiểu nguyên lý về A.I.', NULL, NULL, 'ai', 1, '20000000-0000-4000-8000-000000000007'),
('20000000-0000-4000-8000-000000000030', 'AI-2', 'Đạo đức và trách nhiệm khi dùng A.I.', NULL, NULL, 'ai', 2, '20000000-0000-4000-8000-000000000007'),
('20000000-0000-4000-8000-000000000031', 'AI-3', 'Sử dụng và ra lệnh hiệu quả cho công cụ A.I.', NULL, NULL, 'ai', 3, '20000000-0000-4000-8000-000000000007');

UPDATE skills SET description = CASE code
    WHEN 'INFO-1' THEN 'Tìm kiếm thông tin bằng từ khóa và bộ lọc phù hợp, sau đó chọn công cụ và nguồn dữ liệu đáp ứng nhu cầu.'
    WHEN 'INFO-2' THEN 'Đánh giá độ tin cậy, tính chính xác và mức độ liên quan của thông tin bằng cách kiểm tra nguồn và đối chiếu bằng chứng.'
    WHEN 'INFO-3' THEN 'Sắp xếp, lưu trữ, truy xuất và quản lý dữ liệu số để sử dụng an toàn, hiệu quả.'
    WHEN 'COMM-1' THEN 'Tương tác với người khác qua các nền tảng số bằng phương thức phù hợp với mục tiêu và bối cảnh.'
    WHEN 'COMM-2' THEN 'Chia sẻ dữ liệu và nội dung số, đồng thời ghi nhận nguồn và điều chỉnh quyền truy cập phù hợp.'
    WHEN 'COMM-3' THEN 'Sử dụng dịch vụ số để tham gia đời sống xã hội và thực hiện quyền, trách nhiệm công dân.'
    WHEN 'COMM-4' THEN 'Cùng tạo lập tài liệu, trao đổi ý tưởng và phối hợp công việc thông qua công cụ số.'
    WHEN 'COMM-5' THEN 'Giao tiếp tôn trọng, phù hợp và có trách nhiệm; nhận biết chuẩn mực ứng xử trong môi trường trực tuyến.'
    WHEN 'COMM-6' THEN 'Tạo lập và quản lý danh tính số, bảo vệ danh tiếng và dấu vết cá nhân trên các dịch vụ trực tuyến.'
    WHEN 'CREATE-1' THEN 'Tạo và chỉnh sửa văn bản, hình ảnh, âm thanh, video hoặc các dạng nội dung số khác.'
    WHEN 'CREATE-2' THEN 'Kết hợp và điều chỉnh nội dung có sẵn để tạo sản phẩm mới, phù hợp với giấy phép và nguồn sử dụng.'
    WHEN 'CREATE-3' THEN 'Hiểu và tôn trọng bản quyền, giấy phép, quyền sở hữu trí tuệ khi sử dụng hoặc xuất bản nội dung số.'
    WHEN 'CREATE-4' THEN 'Phân tích vấn đề và xây dựng chuỗi chỉ dẫn để máy tính thực hiện nhiệm vụ hoặc giải quyết vấn đề.'
    WHEN 'SAFETY-1' THEN 'Bảo vệ thiết bị và nội dung số trước rủi ro, đồng thời cập nhật và sử dụng biện pháp bảo mật phù hợp.'
    WHEN 'SAFETY-2' THEN 'Bảo vệ dữ liệu cá nhân, quyền riêng tư và kiểm soát cách thông tin được thu thập, chia sẻ, sử dụng.'
    WHEN 'SAFETY-3' THEN 'Sử dụng công nghệ số an toàn, cân bằng và lành mạnh; nhận biết ảnh hưởng tới sức khỏe thể chất và tinh thần.'
    WHEN 'SAFETY-4' THEN 'Nhận biết tác động môi trường của thiết bị và dịch vụ số, lựa chọn cách sử dụng bền vững hơn.'
    WHEN 'SOLVE-1' THEN 'Nhận diện sự cố thiết bị hoặc phần mềm và áp dụng các bước xử lý phù hợp.'
    WHEN 'SOLVE-2' THEN 'Xác định nhu cầu, đánh giá công cụ số và lựa chọn giải pháp công nghệ phù hợp với hoàn cảnh.'
    WHEN 'SOLVE-3' THEN 'Ứng dụng công nghệ số theo cách mới để tạo giá trị, cải tiến quy trình và giải quyết vấn đề.'
    WHEN 'SOLVE-4' THEN 'Đánh giá năng lực số của bản thân, xác định điểm cần cải thiện và tìm cơ hội học tập phù hợp.'
    WHEN 'AI-1' THEN 'Nắm các khái niệm cơ bản về trí tuệ nhân tạo, dữ liệu, mô hình và cách hệ thống AI tạo kết quả.'
    WHEN 'AI-2' THEN 'Nhận diện thiên lệch, quyền riêng tư, bản quyền và các rủi ro; sử dụng AI minh bạch, có trách nhiệm.'
    WHEN 'AI-3' THEN 'Viết yêu cầu rõ ràng, kiểm tra đầu ra và lựa chọn công cụ AI phù hợp để hỗ trợ công việc.'
    ELSE description
END
WHERE code LIKE 'INFO-%' OR code LIKE 'COMM-%' OR code LIKE 'CREATE-%'
   OR code LIKE 'SAFETY-%' OR code LIKE 'SOLVE-%' OR code LIKE 'AI-%';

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

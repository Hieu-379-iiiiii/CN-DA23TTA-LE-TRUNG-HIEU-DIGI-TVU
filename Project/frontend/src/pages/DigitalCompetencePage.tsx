import { useNavigate } from 'react-router-dom'
import Hexagon from '../components/Hexagon'
import './DigitalCompetencePage.css'

export default function DigitalCompetencePage() {
  const navigate = useNavigate()

  return (
    <div className="digital-competence-page">
      <button type="button" className="digital-competence-back" onClick={() => navigate(-1)}>
        ← Quay lại
      </button>

      {/* PHẦN MỞ ĐẦU (HERO) */}
      <section className="dc-hero">
        <h1>Khung Năng Lực Số</h1>
        <p className="dc-lead">
          Năng lực số là khả năng sử dụng công nghệ số một cách tự tin, an toàn, có trách nhiệm và
          hiệu quả để học tập, làm việc, giao tiếp và giải quyết vấn đề trong đời sống hiện đại.
        </p>
        <p className="dc-sub">
          Năng lực số của người học được cấu
          trúc thành <strong>6 miền năng lực</strong> với <strong>4 mức độ (8 bậc)</strong> phát
          triển từ cơ bản đến chuyên sâu.
        </p>
      </section>

      {/* PHẦN MÔ HÌNH LỤC GIÁC (HEXAGON) */}
      <section className="dc-section dc-hexagon-section">
        <div className="dc-section-header">
          <span className="dc-badge">MÔ HÌNH TRỰC QUAN</span>
          <h2>Sơ đồ 6 Miền Năng Lực Số</h2>
          <p>
            Mỗi cạnh của lục giác đại diện cho một nhóm kỹ năng cốt lõi mà người học cần rèn luyện
            song song để thích ứng với kỷ nguyên số và trí tuệ nhân tạo.
          </p>
        </div>

        <div className="dc-hexagon-wrapper">
          <Hexagon />
        </div>
      </section>

      {/* PHẦN CHI TIẾT 6 MIỀN NĂNG LỰC (KỸ NĂNG SỐ) */}
      <section className="dc-section">
        <div className="dc-section-header">
          <span className="dc-badge">CHI TIẾT KỸ NĂNG</span>
          <h2>6 Miền Năng Lực Số Cốt Lõi</h2>
          <p>
            Nội dung chi tiết các kỹ năng số tương ứng với từng màu sắc trên sơ đồ lục giác.
          </p>
        </div>

        <div className="dc-grid">
          {/* 1. INFO */}
          <article className="dc-domain-card domain-info">
            <div className="dc-card-top">
              <span className="dc-code">INFO</span>
              <span className="dc-domain-num">Miền 1</span>
            </div>
            <h3>Khai thác dữ liệu và thông tin</h3>
            <p>
              Khả năng tìm kiếm, chọn lọc, đánh giá độ tin cậy và quản lý hiệu quả các nguồn dữ
              liệu, thông tin trên môi trường mạng.
            </p>
            <ul>
              <li>Duyệt, tìm kiếm và lọc dữ liệu, nội dung số đúng mục đích.</li>
              <li>Đánh giá độ chính xác, kiểm chứng tin giả và nguồn trích dẫn.</li>
              <li>Lưu trữ, phân loại và quản lý tệp tin khoa học trên đám mây.</li>
            </ul>
          </article>

          {/* 2. COMM */}
          <article className="dc-domain-card domain-comm">
            <div className="dc-card-top">
              <span className="dc-code">COMM</span>
              <span className="dc-domain-num">Miền 2</span>
            </div>
            <h3>Giao tiếp và hợp tác</h3>
            <p>
              Tương tác văn minh, chia sẻ thông tin đúng cách và phối hợp làm việc nhóm hiệu quả
              thông qua các nền tảng công nghệ số.
            </p>
            <ul>
              <li>Giao tiếp phù hợp với từng kênh (email, diễn đàn, lớp học trực tuyến).</li>
              <li>Hợp tác làm việc nhóm trên tài liệu, bảng tính và công cụ dùng chung.</li>
              <li>Thực hành đạo đức mạng, quản lý danh tính số và quyền công dân số.</li>
            </ul>
          </article>

          {/* 3. CREATE */}
          <article className="dc-domain-card domain-create">
            <div className="dc-card-top">
              <span className="dc-code">CREATE</span>
              <span className="dc-domain-num">Miền 3</span>
            </div>
            <h3>Sáng tạo nội dung số</h3>
            <p>
              Xây dựng, chỉnh sửa và kết hợp các dạng nội dung đa phương tiện đồng thời tôn trọng
              luật bản quyền và sở hữu trí tuệ.
            </p>
            <ul>
              <li>Thiết kế văn bản, bài trình chiếu, hình ảnh, âm thanh và video số.</li>
              <li>Tích hợp, tái cấu trúc nội dung cũ để tạo ra sản phẩm mới sáng tạo.</li>
              <li>Hiểu về bản quyền, giấy phép mở và bước đầu tiếp cận lập trình.</li>
            </ul>
          </article>

          {/* 4. SAFETY */}
          <article className="dc-domain-card domain-safety">
            <div className="dc-card-top">
              <span className="dc-code">SAFETY</span>
              <span className="dc-domain-num">Miền 4</span>
            </div>
            <h3>An toàn trên không gian mạng</h3>
            <p>
              Bảo vệ thiết bị, dữ liệu cá nhân, sức khỏe thể chất – tinh thần và giảm thiểu tác động
              tiêu cực của công nghệ tới môi trường.
            </p>
            <ul>
              <li>Bảo mật tài khoản, nhận diện lừa đảo trực tuyến và mã độc.</li>
              <li>Bảo vệ dữ liệu cá nhân và quyền riêng tư khi sử dụng ứng dụng.</li>
              <li>Cân bằng thời gian sử dụng thiết bị, phòng chống bắt nạt mạng.</li>
            </ul>
          </article>

          {/* 5. SOLVE */}
          <article className="dc-domain-card domain-solve">
            <div className="dc-card-top">
              <span className="dc-code">SOLVE</span>
              <span className="dc-domain-num">Miền 5</span>
            </div>
            <h3>Giải quyết vấn đề</h3>
            <p>
              Chủ động xử lý các sự cố kỹ thuật, lựa chọn công cụ công nghệ phù hợp và không ngừng
              tự học để nâng cao năng lực bản thân.
            </p>
            <ul>
              <li>Nhận diện và tự khắc phục các lỗi phần mềm, kết nối phổ biến.</li>
              <li>Đánh giá nhu cầu để chọn đúng công cụ số cho từng nhiệm vụ.</li>
              <li>Xác định điểm thiếu hụt kỹ năng số của bản thân để bồi dưỡng.</li>
            </ul>
          </article>

          {/* 6. AI */}
          <article className="dc-domain-card domain-ai">
            <div className="dc-card-top">
              <span className="dc-code">AI</span>
              <span className="dc-domain-num">Miền 6</span>
            </div>
            <h3>Ứng dụng trí tuệ nhân tạo</h3>
            <p>
              Hiểu biết nền tảng về AI, biết cách khai thác AI hỗ trợ học tập và làm việc một cách
              minh bạch, có đạo đức và kiểm chứng.
            </p>
            <ul>
              <li>Hiểu nguyên lý cơ bản, lợi ích và giới hạn của các hệ thống AI.</li>
              <li>Viết câu lệnh (prompt) hiệu quả và kiểm chứng lại kết quả do AI tạo.</li>
              <li>Tuân thủ đạo đức, không gian lận học thuật khi sử dụng AI.</li>
            </ul>
          </article>
        </div>
      </section>

      {/* PHẦN BẢNG PHÂN BẬC NĂNG LỰC SỐ */}
      <section className="dc-section">
        <div className="dc-section-header">
          <span className="dc-badge">THANG ĐÁNH GIÁ</span>
          <h2>Bảng Các Bậc Năng Lực Số (Theo TT 02/2025)</h2>
          <p>
            Năng lực số được chia thành <strong>4 mức độ</strong> tương ứng với{' '}
            <strong>8 bậc</strong> năng lực, thể hiện mức độ tự chủ từ việc cần hướng dẫn đến sáng
            tạo và dẫn dắt người khác.
          </p>
        </div>

        <div className="dc-table-container">
          <table className="dc-table">
            <thead>
              <tr>
                <th>Mức độ</th>
                <th>Bậc</th>
                <th>Mức độ tự chủ</th>
                <th>Độ phức tạp nhiệm vụ</th>
                <th>Khả năng thực hiện &amp; Ứng dụng</th>
              </tr>
            </thead>
            <tbody>
              {/* CƠ BẢN */}
              <tr className="row-basic">
                <td rowSpan={2} className="level-cell level-basic">
                  <strong>Cơ bản</strong>
                </td>
                <td>
                  <span className="step-pill pill-basic">Bậc 1</span>
                </td>
                <td>Có hướng dẫn</td>
                <td>Nhiệm vụ đơn giản</td>
                <td>Nhận biết và thao tác được các công cụ số quen thuộc khi có người chỉ dẫn.</td>
              </tr>
              <tr className="row-basic">
                <td>
                  <span className="step-pill pill-basic">Bậc 2</span>
                </td>
                <td>Tự thực hiện khi cần hỗ trợ</td>
                <td>Nhiệm vụ đơn giản</td>
                <td>Tự thực hiện được các thao tác cơ bản trong tình huống học tập quen thuộc.</td>
              </tr>

              {/* TRUNG CẤP */}
              <tr className="row-intermediate">
                <td rowSpan={2} className="level-cell level-intermediate">
                  <strong>Trung cấp</strong>
                </td>
                <td>
                  <span className="step-pill pill-intermediate">Bậc 3</span>
                </td>
                <td>Tự chủ hoàn toàn</td>
                <td>Nhiệm vụ rõ ràng, thường nhật</td>
                <td>Tự lựa chọn công cụ và hoàn thành công việc số thông thường không cần nhắc.</td>
              </tr>
              <tr className="row-intermediate">
                <td>
                  <span className="step-pill pill-intermediate">Bậc 4</span>
                </td>
                <td>Độc lập theo nhu cầu cá nhân</td>
                <td>Nhiệm vụ đa dạng, không cố định</td>
                <td>Linh hoạt giải quyết các vấn đề phát sinh trong học tập và đời sống cá nhân.</td>
              </tr>

              {/* NÂNG CAO */}
              <tr className="row-advanced">
                <td rowSpan={2} className="level-cell level-advanced">
                  <strong>Nâng cao</strong>
                </td>
                <td>
                  <span className="step-pill pill-advanced">Bậc 5</span>
                </td>
                <td>Hướng dẫn người khác</td>
                <td>Nhiệm vụ và vấn đề đa dạng</td>
                <td>Vận dụng thành thạo và có khả năng hỗ trợ, chia sẻ kỹ năng cho bạn bè, nhóm.</td>
              </tr>
              <tr className="row-advanced">
                <td>
                  <span className="step-pill pill-advanced">Bậc 6</span>
                </td>
                <td>Điều chỉnh trong bối cảnh mới</td>
                <td>Nhiệm vụ phù hợp nhất với ngữ cảnh</td>
                <td>Đánh giá và kết hợp nhiều công cụ số để giải quyết bài toán thực tế phức tạp.</td>
              </tr>

              {/* CHUYÊN SÂU */}
              <tr className="row-expert">
                <td rowSpan={2} className="level-cell level-expert">
                  <strong>Chuyên sâu</strong>
                </td>
                <td>
                  <span className="step-pill pill-expert">Bậc 7</span>
                </td>
                <td>Tích hợp &amp; đóng góp chuyên môn</td>
                <td>Giải quyết vấn đề phức tạp</td>
                <td>Tạo ra giải pháp, quy trình số mới và cải tiến hiệu quả hoạt động chung.</td>
              </tr>
              <tr className="row-expert">
                <td>
                  <span className="step-pill pill-expert">Bậc 8</span>
                </td>
                <td>Dẫn dắt &amp; sáng tạo đổi mới</td>
                <td>Giải quyết vấn đề phức tạp, đa chiều</td>
                <td>Nghiên cứu, đề xuất ý tưởng đột phá và dẫn dắt chuyển đổi số trong cộng đồng.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
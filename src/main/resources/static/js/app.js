/**
 * InsightAI - Application Entry Point
 *
 * Điều phối:
 * - Dashboard
 * - AI Lab
 * - Reports
 * - SQL Inspector
 * - Settings
 *
 * Backend API và nghiệp vụ xử lý báo cáo được giữ nguyên.
 */

const App = (() => {

    const pageMap = {
        dashboard: "dashboardPage",
        "ai-lab": "aiLabPage",
        reports: "reportsPage",
        "sql-inspector": "sqlInspectorPage",
        settings: "settingsPage"
    };

    const MAX_PROMPT_LENGTH = 2000;

    let sqlReports = [];
    let sqlSelectionRequest = 0;

    // =====================================================
    // SHARED HELPERS
    // =====================================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function formatDate(value) {
        if (!value) return "--";

        let normalized = String(value).trim();

        if (!/[zZ]|[+-]\d{2}:\d{2}$/.test(normalized)) {
            normalized += "Z";
        }

        const date = new Date(normalized);

        if (Number.isNaN(date.getTime())) {
            return "--";
        }

        return new Intl.DateTimeFormat("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh",
            dateStyle: "short",
            timeStyle: "medium",
            hour12: false
        }).format(date);
    }

    function getStatusLabel(status) {
        const labels = {
            QUEUED: "Đang chờ",
            RUNNING: "Đang xử lý",
            COMPLETED: "Đã hoàn thành",
            FAILED: "Thất bại"
        };

        return labels[status] || status || "Không xác định";
    }

    function getStatusClass(status) {
        const classes = {
            QUEUED: "queued",
            RUNNING: "running",
            COMPLETED: "completed",
            FAILED: "failed"
        };

        return classes[status] || "unknown";
    }

    function showMessage(message, type = "info", elementId = "submitMessage") {
        const element = document.getElementById(elementId);

        if (!element) return;

        element.textContent = message;
        element.className = `message ${type}`;
    }

    function clearMessage(elementId = "submitMessage") {
        const element = document.getElementById(elementId);

        if (!element) return;

        element.textContent = "";
        element.className = "message";
    }

    // =====================================================
    // EXTENDED PAGE STYLES
    // =====================================================

    function injectPageStyles() {
        if (document.getElementById("insightExtendedStyles")) {
            return;
        }

        const style = document.createElement("style");
        style.id = "insightExtendedStyles";

        style.textContent = `
            .insight-page-grid {
                display: grid;
                grid-template-columns: minmax(0, 1.2fr) minmax(300px, .8fr);
                gap: 22px;
                align-items: stretch;
            }

            .insight-page-panel {
                min-width: 0;
                padding: 25px;
                background: var(--surface, #fff);
                border: 1px solid var(--border, #e9ebf2);
                border-radius: var(--radius-lg, 20px);
                box-shadow: var(--shadow-sm);
            }

            .insight-page-panel .panel-heading {
                margin-bottom: 22px;
            }

            .insight-field {
                display: flex;
                flex-direction: column;
                gap: 9px;
                margin-bottom: 19px;
            }

            .insight-field label {
                color: var(--text, #182230);
                font-size: 12px;
                font-weight: 700;
            }

            .insight-field textarea,
            .insight-field select,
            .insight-field input {
                width: 100%;
                color: var(--text, #182230);
                background: #fff;
                border: 1px solid var(--border, #e5e7eb);
                border-radius: 11px;
                font: inherit;
                font-size: 13px;
                transition: border-color .2s, box-shadow .2s;
            }

            .insight-field textarea {
                min-height: 170px;
                padding: 15px;
                line-height: 1.7;
                resize: vertical;
            }

            .insight-field select,
            .insight-field input {
                min-height: 46px;
                padding: 0 13px;
            }

            .insight-field textarea:focus,
            .insight-field select:focus,
            .insight-field input:focus {
                outline: none;
                border-color: var(--primary, #5965e9);
                box-shadow: 0 0 0 3px rgba(89, 101, 233, .12);
            }

            .insight-field-meta {
                display: flex;
                justify-content: space-between;
                gap: 12px;
                color: var(--muted, #8992a2);
                font-size: 10px;
            }

            .insight-submit {
                width: 100%;
                min-height: 48px;
                justify-content: center;
            }

            .insight-submit:disabled {
                opacity: .65;
                cursor: wait;
            }

            .insight-step-list {
                display: flex;
                flex-direction: column;
            }

            .insight-step {
                display: flex;
                align-items: center;
                gap: 14px;
                padding: 17px 0;
                border-bottom: 1px solid #edf0f5;
            }

            .insight-step:last-child {
                border-bottom: 0;
            }

            .insight-step-number {
                display: grid;
                place-items: center;
                flex: 0 0 42px;
                width: 42px;
                height: 42px;
                color: var(--primary, #5965e9);
                background: var(--primary-light, #eef0ff);
                border-radius: 13px;
                font-size: 12px;
                font-weight: 800;
            }

            .insight-step strong,
            .insight-step small {
                display: block;
            }

            .insight-step strong {
                color: var(--text, #182230);
                font-size: 12px;
                font-weight: 750;
            }

            .insight-step small {
                margin-top: 5px;
                color: var(--muted, #8992a2);
                font-size: 10px;
                line-height: 1.6;
            }

            .insight-note {
                margin-top: 16px;
                padding: 13px 15px;
                color: var(--muted, #8992a2);
                background: #f8f9fc;
                border-radius: 10px;
                font-size: 10px;
                line-height: 1.7;
            }

            .insight-examples {
                margin-top: 22px;
            }

            .insight-example-list {
                display: grid;
                grid-template-columns: repeat(3, minmax(0, 1fr));
                gap: 12px;
                margin-top: 15px;
            }

            .insight-example {
                min-height: 58px;
                padding: 13px 15px;
                color: var(--text-second, #596273);
                background: #fff;
                border: 1px solid var(--border, #e9ebf2);
                border-radius: 11px;
                font: inherit;
                font-size: 11px;
                font-weight: 650;
                text-align: left;
                cursor: pointer;
                transition: .2s ease;
            }

            .insight-example:hover {
                color: var(--primary, #5965e9);
                border-color: var(--primary, #5965e9);
                background: var(--primary-soft, #f5f6ff);
            }

            .insight-policy-list {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 14px;
                margin-top: 18px;
            }

            .insight-policy-item {
                padding: 18px;
                background: #fff;
                border: 1px solid var(--border, #e9ebf2);
                border-radius: 13px;
            }

            .insight-policy-item strong {
                display: block;
                color: var(--text, #182230);
                font-size: 12px;
            }

            .insight-policy-item p {
                margin-top: 7px;
                color: var(--muted, #8992a2);
                font-size: 10px;
                line-height: 1.7;
            }

            .insight-sql-layout {
                display: grid;
                grid-template-columns: minmax(270px, .75fr) minmax(0, 1.25fr);
                gap: 20px;
                align-items: start;
            }

            .insight-report-list {
                display: flex;
                flex-direction: column;
                gap: 9px;
                max-height: 590px;
                overflow-y: auto;
            }

            .insight-report-option {
                width: 100%;
                padding: 14px;
                color: var(--text, #182230);
                background: #fff;
                border: 1px solid var(--border, #e9ebf2);
                border-radius: 11px;
                text-align: left;
                cursor: pointer;
                transition: .2s ease;
            }

            .insight-report-option:hover,
            .insight-report-option.active {
                border-color: var(--primary, #5965e9);
                background: var(--primary-soft, #f5f6ff);
            }

            .insight-report-option strong {
                display: block;
                overflow: hidden;
                font-size: 11px;
                line-height: 1.6;
                text-overflow: ellipsis;
            }

            .insight-report-option small {
                display: block;
                margin-top: 7px;
                color: var(--muted, #8992a2);
                font-size: 10px;
            }

            .insight-sql-code {
                min-height: 220px;
                max-height: 430px;
                overflow: auto;
                padding: 19px;
                color: #dce7ff;
                background: #172033;
                border-radius: 12px;
                font-family: Consolas, "Courier New", monospace;
                font-size: 12px;
                line-height: 1.8;
                white-space: pre-wrap;
                overflow-wrap: anywhere;
            }

            .insight-empty {
                display: grid;
                place-items: center;
                min-height: 220px;
                padding: 25px;
                color: var(--muted, #8992a2);
                background: #f8f9fc;
                border: 1px dashed var(--border, #e5e7eb);
                border-radius: 12px;
                font-size: 12px;
                text-align: center;
            }

            .insight-info-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 15px;
                padding: 16px 0;
                border-bottom: 1px solid #edf0f5;
            }

            .insight-info-row:last-child {
                border-bottom: 0;
            }

            .insight-info-row strong {
                color: var(--text, #182230);
                font-size: 12px;
            }

            .insight-info-row span {
                color: var(--muted, #8992a2);
                font-size: 11px;
                text-align: right;
            }

            .insight-settings-grid {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 20px;
            }

            .insight-refresh-row {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 15px;
                margin-bottom: 18px;
            }

            .insight-refresh-row p {
                margin-top: 5px;
                color: var(--muted, #8992a2);
                font-size: 11px;
            }

            .insight-status {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                font-size: 10px;
                font-weight: 750;
            }

            .insight-status::before {
                width: 7px;
                height: 7px;
                content: "";
                background: #16b981;
                border-radius: 50%;
            }

            .insight-status.queued::before {
                background: #e5a42d;
            }

            .insight-status.running::before {
                background: #3b82f6;
            }

            .insight-status.failed::before {
                background: #e05252;
            }

            @media (max-width: 1050px) {
                .insight-page-grid,
                .insight-sql-layout {
                    grid-template-columns: 1fr;
                }

                .insight-example-list {
                    grid-template-columns: 1fr;
                }
            }

            @media (max-width: 700px) {
                .insight-page-panel {
                    padding: 18px;
                }

                .insight-settings-grid,
                .insight-policy-list {
                    grid-template-columns: 1fr;
                }

                .insight-refresh-row {
                    align-items: flex-start;
                    flex-direction: column;
                }

                .insight-info-row {
                    align-items: flex-start;
                    flex-direction: column;
                    gap: 6px;
                }

                .insight-info-row span {
                    text-align: left;
                }
            }
        `;

        document.head.appendChild(style);
    }

    // =====================================================
    // AI LAB PAGE
    // =====================================================

    function renderAiLabPage() {
        const page = document.getElementById("aiLabPage");

        if (!page || page.dataset.initialized === "true") return;

        page.innerHTML = `
            <div class="page-heading">
                <div>
                    <span class="eyebrow">
                        <span class="eyebrow-dot"></span>
                        AI ANALYTICS WORKSPACE
                    </span>

                    <h1>Phòng thí nghiệm AI</h1>

                    <p>
                        Đặt câu hỏi bằng ngôn ngữ tự nhiên để phân tích dữ liệu doanh nghiệp.
                    </p>
                </div>
            </div>

            <div class="insight-page-grid">

                <section class="insight-page-panel">

                    <div class="panel-heading">
                        <div>
                            <span class="eyebrow">AI REPORT GENERATOR</span>
                            <h2>Tạo báo cáo phân tích</h2>
                            <p>
                                Mô tả dữ liệu bạn muốn tìm hiểu. AI sẽ hỗ trợ tạo truy vấn SQL và báo cáo.
                            </p>
                        </div>

                        <div class="history-summary-icon">✧</div>
                    </div>

                    <form id="aiLabReportForm">

                        <div class="insight-field">
                            <label for="aiLabPrompt">Câu hỏi phân tích</label>

                            <textarea
                                id="aiLabPrompt"
                                placeholder="Ví dụ: Hãy thống kê tổng số lượng tồn kho của từng sản phẩm..."
                                required
                            ></textarea>

                            <div class="insight-field-meta">
                                <span id="aiLabPromptCounter">0/${MAX_PROMPT_LENGTH}</span>
                                <span>AI nội bộ · Ollama</span>
                            </div>
                        </div>

                        <div class="insight-field">
                            <label for="aiLabTemplate">Mẫu báo cáo</label>

                            <select id="aiLabTemplate" required>
                                <option value="inventory">Báo cáo tồn kho</option>
                                <option value="management">Báo cáo quản trị</option>
                            </select>
                        </div>

                        <button
                            type="submit"
                            class="button button-primary insight-submit"
                            id="aiLabSubmit"
                        >
                            <span>✧</span>
                            Phân tích bằng AI
                        </button>

                        <div class="message" id="aiLabMessage" aria-live="polite"></div>

                    </form>

                </section>

                <section class="insight-page-panel">

                    <div class="panel-heading">
                        <div>
                            <span class="eyebrow">QUY TRÌNH PHÂN TÍCH</span>
                            <h2>Cách hệ thống hoạt động</h2>
                            <p>Quy trình xử lý một yêu cầu phân tích.</p>
                        </div>
                    </div>

                    <div class="insight-step-list">

                        <div class="insight-step">
                            <div class="insight-step-number">01</div>
                            <div>
                                <strong>Tiếp nhận yêu cầu</strong>
                                <small>Người dùng nhập câu hỏi tự nhiên.</small>
                            </div>
                        </div>

                        <div class="insight-step">
                            <div class="insight-step-number">02</div>
                            <div>
                                <strong>AI sinh SQL</strong>
                                <small>Ollama hỗ trợ chuyển câu hỏi thành SQL.</small>
                            </div>
                        </div>

                        <div class="insight-step">
                            <div class="insight-step-number">03</div>
                            <div>
                                <strong>Kiểm tra và truy vấn</strong>
                                <small>Backend kiểm tra chính sách SQL trước khi thực thi.</small>
                            </div>
                        </div>

                        <div class="insight-step">
                            <div class="insight-step-number">04</div>
                            <div>
                                <strong>Tạo báo cáo</strong>
                                <small>Kết quả truy vấn được sử dụng để tạo báo cáo phân tích.</small>
                            </div>
                        </div>

                    </div>

                    <div class="insight-note">
                        <strong>Hàng đợi xử lý:</strong>
                        Yêu cầu được xử lý bất đồng bộ thông qua RabbitMQ.
                    </div>

                </section>

            </div>

            <section class="insight-page-panel insight-examples">

                <div class="panel-heading">
                    <div>
                        <span class="eyebrow">GỢI Ý PHÂN TÍCH</span>
                        <h2>Một số câu hỏi mẫu</h2>
                        <p>Chọn câu hỏi để đưa vào ô nhập liệu.</p>
                    </div>
                </div>

                <div class="insight-example-list">
                    <button type="button" class="insight-example"
                            data-prompt="Thống kê tồn kho theo sản phẩm">
                        Thống kê tồn kho theo sản phẩm
                    </button>

                    <button type="button" class="insight-example"
                            data-prompt="Thống kê số lượng sản phẩm theo từng kho">
                        Thống kê sản phẩm theo kho
                    </button>

                    <button type="button" class="insight-example"
                            data-prompt="Thống kê đơn hàng theo nhà cung cấp">
                        Thống kê đơn hàng theo nhà cung cấp
                    </button>
                </div>

            </section>
        `;

        page.dataset.initialized = "true";

        const textarea = document.getElementById("aiLabPrompt");
        const counter = document.getElementById("aiLabPromptCounter");

        // Preserve over-limit text so the counter and validation can report it.
        textarea.removeAttribute("maxlength");

        textarea.addEventListener("input", () => {
            const length = textarea.value.length;
            const overLimit = length > MAX_PROMPT_LENGTH;

            counter.textContent = overLimit
                ? `${length}/${MAX_PROMPT_LENGTH} · Vượt giới hạn 2.000 ký tự`
                : `${length}/${MAX_PROMPT_LENGTH}`;
            counter.style.color = overLimit ? "#dc2626" : "";

            if (overLimit) {
                showMessage(
                    "Câu hỏi không được vượt quá 2.000 ký tự.",
                    "error",
                    "aiLabMessage"
                );
            } else {
                clearMessage("aiLabMessage");
            }
        });

        page.querySelectorAll("[data-prompt]").forEach(button => {
            button.addEventListener("click", () => {
                textarea.value = button.dataset.prompt;
                textarea.dispatchEvent(new Event("input"));
                textarea.focus();
            });
        });

        document.getElementById("aiLabReportForm")
            .addEventListener("submit", handleAiLabSubmit);
    }

    async function handleAiLabSubmit(event) {
        event.preventDefault();

        const promptInput = document.getElementById("aiLabPrompt");
        const templateInput = document.getElementById("aiLabTemplate");
        const submitButton = document.getElementById("aiLabSubmit");

        const rawPrompt = promptInput.value;
        const prompt = rawPrompt.trim();
        const templateId = templateInput.value;

        clearMessage("aiLabMessage");

        if (rawPrompt.length > MAX_PROMPT_LENGTH) {
            showMessage(
                `Câu hỏi hiện có ${rawPrompt.length} ký tự. Giới hạn tối đa là 2.000 ký tự.`,
                "error",
                "aiLabMessage"
            );
            promptInput.focus();
            return;
        }

        if (!prompt) {
            showMessage(
                "Vui lòng nhập câu hỏi phân tích.",
                "error",
                "aiLabMessage"
            );
            promptInput.focus();
            return;
        }

        if (prompt.length > MAX_PROMPT_LENGTH) {
            showMessage(
                "Câu hỏi không được vượt quá 2000 ký tự.",
                "error",
                "aiLabMessage"
            );
            return;
        }

        try {
            submitButton.disabled = true;
            submitButton.textContent = "Đang gửi yêu cầu...";

            showMessage(
                "Đang gửi yêu cầu đến hệ thống...",
                "info",
                "aiLabMessage"
            );

            const report = await ReportAPI.createReport(
                prompt,
                templateId
            );

            showMessage(
                `Đã gửi yêu cầu thành công. Mã báo cáo: ${report.id}. Trạng thái: ${report.status}.`,
                "success",
                "aiLabMessage"
            );

            promptInput.value = "";
            promptInput.dispatchEvent(new Event("input"));

            await Promise.all([
                loadDashboardStatistics(),
                ReportsModule.loadRecentReports(),
                ReportsModule.loadHistory(),
                loadSqlReports()
            ]);

        } catch (error) {
            showMessage(
                `Không thể tạo báo cáo: ${error.message}`,
                "error",
                "aiLabMessage"
            );

        } finally {
            submitButton.disabled = false;
            submitButton.innerHTML = "<span>✧</span> Phân tích bằng AI";
        }
    }

    // =====================================================
    // SQL INSPECTOR PAGE
    // =====================================================

    function renderSqlInspectorPage() {
        const page = document.getElementById("sqlInspectorPage");

        if (!page || page.dataset.initialized === "true") return;

        page.innerHTML = `
            <div class="page-heading">
                <div>
                    <span class="eyebrow">
                        <span class="eyebrow-dot"></span>
                        SQL VALIDATION & INSPECTION
                    </span>

                    <h1>Trình kiểm tra SQL</h1>

                    <p>
                        Theo dõi câu lệnh SQL do AI sinh ra và chính sách kiểm tra truy vấn của hệ thống.
                    </p>
                </div>

                <button type="button"
                        class="button button-secondary"
                        id="refreshSqlReports">
                    <span class="button-icon">↻</span>
                    Làm mới
                </button>
            </div>

            <section class="insight-page-panel" style="margin-bottom:20px">

                <div class="panel-heading">
                    <div>
                        <span class="eyebrow">SQL SECURITY POLICY</span>
                        <h2>Chính sách truy vấn chỉ đọc</h2>
                        <p>SQL được kiểm tra ở Backend trước khi thực thi.</p>
                    </div>
                </div>

                <div class="insight-policy-list">

                    <div class="insight-policy-item">
                        <strong>✓ Chỉ cho phép SELECT</strong>
                        <p>Chỉ chấp nhận câu truy vấn bắt đầu bằng SELECT.</p>
                    </div>

                    <div class="insight-policy-item">
                        <strong>! Chặn lệnh thay đổi dữ liệu</strong>
                        <p>Không cho phép INSERT, UPDATE, DELETE, DROP, ALTER và các lệnh bị cấm.</p>
                    </div>

                    <div class="insight-policy-item">
                        <strong>DB Giới hạn bảng dữ liệu</strong>
                        <p>Chỉ cho phép truy vấn các bảng thuộc reporting schema theo chính sách Backend.</p>
                    </div>

                    <div class="insight-policy-item">
                        <strong>01 Không cho phép nhiều câu lệnh</strong>
                        <p>Từ chối SQL chứa nhiều câu lệnh hoặc cấu trúc không được phép.</p>
                    </div>

                </div>

                <div class="insight-note">
                    Đây là chính sách được thực thi ở Backend trong ReadOnlySqlPolicy,
                    không phải kiểm tra bảo mật chỉ bằng giao diện.
                </div>

            </section>

            <section class="insight-page-panel">

                <div class="panel-heading">
                    <div>
                        <span class="eyebrow">GENERATED SQL</span>
                        <h2>Các báo cáo đã tạo</h2>
                        <p>Chọn một báo cáo để xem câu SQL do AI sinh ra.</p>
                    </div>
                </div>

                <div class="insight-sql-layout">

                    <div>
                        <div class="insight-refresh-row">
                            <div>
                                <strong>Danh sách báo cáo</strong>
                                <p id="sqlReportCount">Đang tải dữ liệu...</p>
                            </div>
                        </div>

                        <div class="insight-report-list" id="sqlReportList">
                            <div class="insight-empty">Đang tải báo cáo...</div>
                        </div>
                    </div>

                    <div>
                        <div class="insight-refresh-row">
                            <div>
                                <strong id="sqlSelectedTitle">Câu lệnh SQL</strong>
                                <p id="sqlSelectedMeta">Chưa chọn báo cáo</p>
                            </div>

                            <button type="button"
                                    class="button button-secondary"
                                    id="copySqlButton"
                                    disabled>
                                Sao chép SQL
                            </button>
                        </div>

                        <pre class="insight-sql-code" id="generatedSqlCode">-- Chọn một báo cáo ở danh sách bên trái để xem SQL.</pre>

                        <div class="insight-note" id="sqlInspectorMessage">
                            SQL được lấy từ dữ liệu báo cáo trong Backend.
                        </div>
                    </div>

                </div>

            </section>
        `;

        page.dataset.initialized = "true";

        document.getElementById("refreshSqlReports")
            .addEventListener("click", loadSqlReports);

        document.getElementById("copySqlButton")
            .addEventListener("click", copyGeneratedSql);

        document.getElementById("sqlReportList")
            .addEventListener("click", event => {
                const button = event.target.closest("[data-report-id]");

                if (!button) return;

                selectSqlReport(button.dataset.reportId);
            });
    }

    async function loadSqlReports() {
        const list = document.getElementById("sqlReportList");
        const count = document.getElementById("sqlReportCount");

        if (!list || !count) return;

        list.innerHTML = '<div class="insight-empty">Đang tải báo cáo...</div>';

        try {
            const response = await ReportAPI.getReports({
                page: 0,
                size: 50
            });

            sqlReports = response.content || [];

            count.textContent = `${sqlReports.length} báo cáo được tải`;

            if (sqlReports.length === 0) {
                list.innerHTML =
                    '<div class="insight-empty">Chưa có báo cáo nào trong hệ thống.</div>';
                return;
            }

            list.innerHTML = sqlReports.map(report => `
                <button type="button"
                        class="insight-report-option"
                        data-report-id="${escapeHTML(report.id)}">

                    <strong>${escapeHTML(report.prompt || "Báo cáo không có nội dung")}</strong>

                    <small>
                        ${escapeHTML(getStatusLabel(report.status))}
                        · ${escapeHTML(formatDate(report.createdAt))}
                    </small>

                </button>
            `).join("");

        } catch (error) {
            count.textContent = "Không tải được dữ liệu";

            list.innerHTML = `
                <div class="insight-empty">
                    Không thể tải danh sách báo cáo: ${escapeHTML(error.message)}
                </div>
            `;
        }
    }

    async function selectSqlReport(reportId) {
        const code = document.getElementById("generatedSqlCode");
        const title = document.getElementById("sqlSelectedTitle");
        const meta = document.getElementById("sqlSelectedMeta");
        const copyButton = document.getElementById("copySqlButton");
        const message = document.getElementById("sqlInspectorMessage");

        if (!code || !title || !meta) return;

        document.querySelectorAll(".insight-report-option")
            .forEach(button => {
                button.classList.toggle(
                    "active",
                    button.dataset.reportId === reportId
                );
            });

        const summary = sqlReports.find(item => item.id === reportId);
        const requestId = ++sqlSelectionRequest;

        title.textContent = "Đang tải chi tiết...";
        meta.textContent = reportId;
        code.textContent = "-- Đang tải câu lệnh SQL...";
        copyButton.disabled = true;

        try {
            const report = await ReportAPI.getReportById(reportId);
            if (requestId !== sqlSelectionRequest) return;

            title.textContent = "Câu lệnh SQL";
            meta.textContent =
                `${getStatusLabel(report.status)} · ${formatDate(report.createdAt)}`;

            if (report.generatedSql) {
                code.textContent = report.generatedSql;
                copyButton.disabled = false;
                message.textContent =
                    "SQL được lấy trực tiếp từ chi tiết báo cáo trong Backend.";
            } else {
                code.textContent =
                    "-- Báo cáo này chưa có câu lệnh SQL được lưu.";
                message.textContent =
                    "Có thể báo cáo chưa được xử lý hoặc quá trình sinh SQL chưa hoàn tất.";
            }

            if (summary && report.status === "FAILED") {
                message.textContent =
                    `Báo cáo thất bại: ${report.errorMessage || "Không có thông tin lỗi."}`;
            }

        } catch (error) {
            if (requestId !== sqlSelectionRequest) return;
            title.textContent = "Không thể tải SQL";
            code.textContent = `-- ${error.message}`;
            message.textContent = "Không thể tải chi tiết báo cáo.";
        }
    }

    async function copyGeneratedSql() {
        const code = document.getElementById("generatedSqlCode");

        if (!code || !code.textContent.trim()) return;

        try {
            await navigator.clipboard.writeText(code.textContent);

            const message = document.getElementById("sqlInspectorMessage");
            message.textContent = "Đã sao chép câu lệnh SQL.";

        } catch (error) {
            const message = document.getElementById("sqlInspectorMessage");
            message.textContent =
                "Trình duyệt không cho phép sao chép tự động. Hãy chọn và sao chép SQL thủ công.";
        }
    }

    // =====================================================
    // SETTINGS PAGE
    // =====================================================

    function renderSettingsPage() {
        const page = document.getElementById("settingsPage");

        if (!page || page.dataset.initialized === "true") return;

        page.innerHTML = `
            <div class="page-heading">
                <div>
                    <span class="eyebrow">
                        <span class="eyebrow-dot"></span>
                        SYSTEM INFORMATION
                    </span>

                    <h1>Cài đặt</h1>

                    <p>
                        Thông tin công nghệ và cấu hình triển khai của nền tảng InsightAI.
                    </p>
                </div>
            </div>

            <div class="insight-settings-grid">

                <section class="insight-page-panel">
                    <div class="panel-heading">
                        <div>
                            <span class="eyebrow">APPLICATION</span>
                            <h2>Thông tin ứng dụng</h2>
                            <p>Thông tin tổng quan về hệ thống hiện tại.</p>
                        </div>
                    </div>

                    <div class="insight-info-row">
                        <strong>Tên ứng dụng</strong>
                        <span>InsightAI - AI Business Intelligence Platform</span>
                    </div>

                    <div class="insight-info-row">
                        <strong>Java Runtime</strong>
                        <span>Java 17</span>
                    </div>

                    <div class="insight-info-row">
                        <strong>Backend Framework</strong>
                        <span>Spring Boot 4.1.3</span>
                    </div>

                    <div class="insight-info-row">
                        <strong>Database</strong>
                        <span>Microsoft SQL Server 2022</span>
                    </div>
                </section>

                <section class="insight-page-panel">
                    <div class="panel-heading">
                        <div>
                            <span class="eyebrow">INFRASTRUCTURE</span>
                            <h2>Các thành phần tích hợp</h2>
                            <p>Những công nghệ tham gia vào quy trình xử lý.</p>
                        </div>
                    </div>

                    <div class="insight-info-row">
                        <strong>RabbitMQ</strong>
                        <span>Message Broker - xử lý tác vụ bất đồng bộ</span>
                    </div>

                    <div class="insight-info-row">
                        <strong>Ollama</strong>
                        <span>Runtime chạy mô hình ngôn ngữ nội bộ</span>
                    </div>

                    <div class="insight-info-row">
                        <strong>Qwen 2.5 3B</strong>
                        <span>Mô hình ngôn ngữ sử dụng cho tác vụ AI</span>
                    </div>

                    <div class="insight-info-row">
                        <strong>Docker Compose</strong>
                        <span>Quản lý các dịch vụ trong môi trường triển khai</span>
                    </div>
                </section>

            </div>

            <section class="insight-page-panel" style="margin-top:20px">

                <div class="panel-heading">
                    <div>
                        <span class="eyebrow">DEVELOPER INFORMATION</span>
                        <h2>Tài liệu API</h2>
                        <p>Xem danh sách REST API được cung cấp bởi Backend.</p>
                    </div>
                </div>

                <a href="/swagger-ui/index.html"
                   target="_blank"
                   rel="noopener noreferrer"
                   class="button button-primary"
                   style="display:inline-flex;text-decoration:none">
                    Mở Swagger UI
                </a>

            </section>
        `;

        page.dataset.initialized = "true";
    }

    // =====================================================
    // NAVIGATION
    // =====================================================

    function navigateTo(page) {
        const targetPage = pageMap[page];

        if (!targetPage) return;

        Object.values(pageMap).forEach(pageId => {
            document.getElementById(pageId)
                ?.classList.add("hidden");
        });

        document.getElementById(targetPage)
            ?.classList.remove("hidden");

        document.querySelectorAll(".nav-link")
            .forEach(link => {
                link.classList.toggle(
                    "active",
                    link.dataset.page === page
                );
            });

        const breadcrumb =
            document.querySelector(".breadcrumb strong");

        if (breadcrumb) {
            const labels = {
                dashboard: "Tổng quan",
                "ai-lab": "Phòng thí nghiệm AI",
                reports: "Lịch sử báo cáo",
                "sql-inspector": "Trình kiểm tra SQL",
                settings: "Cài đặt"
            };

            breadcrumb.textContent = labels[page];
        }

        if (page === "reports") {
            ReportsModule.loadHistory();
        }

        if (page === "sql-inspector") {
            loadSqlReports();
        }

        closeMobileMenu();
    }

    function initializeNavigation() {
        document.querySelectorAll("[data-page]")
            .forEach(link => {
                link.addEventListener("click", event => {
                    event.preventDefault();

                    const page = link.dataset.page;

                    navigateTo(page);

                    if (window.location.hash !== `#${page}`) {
                        history.replaceState(
                            null,
                            "",
                            `#${page}`
                        );
                    }
                });
            });

        const initialPage =
            window.location.hash.replace("#", "");

        navigateTo(
            pageMap[initialPage]
                ? initialPage
                : "dashboard"
        );
    }

    // =====================================================
    // DASHBOARD PROMPT COUNTER
    // =====================================================

    function initializePromptCounter() {
        const textarea =
            document.getElementById("reportPrompt");

        const counter =
            document.getElementById("promptCounter");

        if (!textarea || !counter) return;

        // Do not let the browser silently truncate input at 2,000 characters.
        // Keep the full value so the user can see the real count and warning.
        textarea.removeAttribute("maxlength");

        function updateCounter() {
            const length = textarea.value.length;
            const overLimit = length > MAX_PROMPT_LENGTH;

            counter.textContent = overLimit
                ? `${length}/${MAX_PROMPT_LENGTH} · Vượt giới hạn 2.000 ký tự`
                : `${length}/${MAX_PROMPT_LENGTH}`;
            counter.style.color = overLimit ? "#dc2626" : "";

            if (overLimit) {
                showMessage(
                    "Câu hỏi không được vượt quá 2.000 ký tự.",
                    "error"
                );
            } else {
                clearMessage();
            }
        }

        textarea.addEventListener("input", updateCounter);

        updateCounter();
    }

    // =====================================================
    // DASHBOARD CREATE REPORT
    // =====================================================

    async function handleCreateReport(event) {
        event.preventDefault();

        const form = event.currentTarget;

        const promptInput =
            document.getElementById("reportPrompt");

        const templateSelect =
            document.getElementById("templateSelect");

        const submitButton =
            document.getElementById("submitReport");

        const rawPrompt = promptInput.value;
        const prompt = rawPrompt.trim();
        const templateId = templateSelect.value;

        clearMessage();

        if (rawPrompt.length > MAX_PROMPT_LENGTH) {
            showMessage(
                `Câu hỏi hiện có ${rawPrompt.length} ký tự. Giới hạn tối đa là 2.000 ký tự.`,
                "error"
            );
            promptInput.focus();
            return;
        }

        if (!prompt) {
            showMessage(
                "Vui lòng nhập câu hỏi cho AI.",
                "error"
            );

            promptInput.focus();
            return;
        }

        if (prompt.length > MAX_PROMPT_LENGTH) {
            showMessage(
                "Câu hỏi không được vượt quá 2000 ký tự.",
                "error"
            );
            return;
        }

        try {
            submitButton.disabled = true;
            submitButton.textContent = "Đang gửi yêu cầu...";

            showMessage(
                "Đang gửi yêu cầu đến hệ thống...",
                "info"
            );

            const report = await ReportAPI.createReport(
                prompt,
                templateId
            );

            showMessage(
                `Đã gửi yêu cầu thành công. Mã báo cáo: ${report.id}. Trạng thái: ${report.status}.`,
                "success"
            );

            form.reset();

            document.getElementById("promptCounter")
                .textContent = `0/${MAX_PROMPT_LENGTH}`;

            await Promise.all([
                loadDashboardStatistics(),
                ReportsModule.loadRecentReports(),
                ReportsModule.loadHistory()
            ]);

        } catch (error) {
            showMessage(
                `Không thể tạo báo cáo: ${error.message}`,
                "error"
            );

        } finally {
            submitButton.disabled = false;

            submitButton.innerHTML = `
                <span>✧</span>
                Tạo báo cáo bằng AI
            `;
        }
    }

    function initializeReportForm() {
        const form =
            document.getElementById("reportForm");

        if (!form) return;

        form.addEventListener(
            "submit",
            handleCreateReport
        );
    }

    // =====================================================
    // MOBILE MENU
    // =====================================================

    function initializeMobileMenu() {
        const toggle =
            document.getElementById("menuToggle");

        const sidebar =
            document.getElementById("sidebar");

        if (!toggle || !sidebar) return;

        toggle.addEventListener("click", () => {
            sidebar.classList.toggle("open");
        });
    }

    function closeMobileMenu() {
        document.getElementById("sidebar")
            ?.classList.remove("open");
    }

    // =====================================================
    // INITIALIZE APPLICATION
    // =====================================================

    async function initialize() {
        console.log("InsightAI đang khởi tạo...");

        injectPageStyles();

        renderAiLabPage();
        renderSqlInspectorPage();
        renderSettingsPage();

        initializeNavigation();
        initializePromptCounter();
        initializeReportForm();
        initializeMobileMenu();

        ReportsModule.initialize();

        initializeDashboard();

        await ReportsModule.loadRecentReports();

        console.log("InsightAI đã sẵn sàng.");
    }

    return {
        initialize,
        navigateTo
    };

})();

document.addEventListener(
    "DOMContentLoaded",
    App.initialize
);

/**
 * InsightAI - Reports Management
 * Search, filter, pagination, detail and retry.
 */

const ReportsModule = (() => {
    const PAGE_SIZE = 10;

    let allReports = [];
    let filteredReports = [];
    let currentPage = 1;
    let pageSize = PAGE_SIZE;
    let currentReportId = null;

    const STATUS = {
        COMPLETED: {
            label: "Đã hoàn thành",
            className: "status-completed"
        },
        QUEUED: {
            label: "Đang chờ",
            className: "status-queued"
        },
        RUNNING: {
            label: "Đang xử lý",
            className: "status-running"
        },
        FAILED: {
            label: "Thất bại",
            className: "status-failed"
        }
    };

    // =====================================================
    // 1. COMMON HELPERS
    // =====================================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    /**
     * Backend stores LocalDateTime in UTC without a timezone suffix.
     * Interpret the received value as UTC, then display it in Vietnam time.
     */
    function formatDate(value) {
        if (!value) return "--";

        let normalizedValue = String(value).trim();

        // SQL Server / Java LocalDateTime may return fractional seconds.
        // Normalize to ISO format and explicitly mark the value as UTC.
        if (!/[zZ]|[+-]\d{2}:\d{2}$/.test(normalizedValue)) {
            normalizedValue += "Z";
        }

        const date = new Date(normalizedValue);

        if (Number.isNaN(date.getTime())) {
            return "--";
        }

        return new Intl.DateTimeFormat("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour12: false
        }).format(date);
    }

    function statusBadge(status) {
        const item = STATUS[status] || {
            label: status || "Không xác định",
            className: ""
        };

        return `<span class="status-badge ${item.className}">
            ${escapeHTML(item.label)}
        </span>`;
    }

    function renderEmpty(body, message, columns = 5) {
        body.innerHTML = `
            <tr>
                <td colspan="${columns}" class="table-empty">
                    ${escapeHTML(message)}
                </td>
            </tr>
        `;
    }

    function normalizeRows(value) {
        if (Array.isArray(value)) return value;
        if (!value) return [];

        if (typeof value === "string") {
            try {
                const parsed = JSON.parse(value);
                return Array.isArray(parsed) ? parsed : [];
            } catch {
                return [];
            }
        }

        return [];
    }

    function formatCell(value) {
        if (value === null || value === undefined) return "--";

        if (typeof value === "object") {
            return JSON.stringify(value);
        }

        return String(value);
    }

    // =====================================================
    // 2. DASHBOARD: RECENT REPORTS
    // =====================================================

    async function loadRecentReports() {
        const body = document.getElementById("recentReportsBody");

        if (!body) return null;

        // Event delegation: the recent-report rows are recreated whenever
        // the dashboard refreshes, so bind through the tbody itself.
        body.onclick = event => {
            const detailButton = event.target.closest("[data-report-detail]");

            if (!detailButton || !body.contains(detailButton)) return;

            openReportDetail(detailButton.dataset.reportDetail);
        };

        try {
            const response = await ReportAPI.getReports({
                page: 0,
                size: 10
            });

            const reports = response.content || [];

            if (!reports.length) {
                renderEmpty(body, "Chưa có báo cáo nào.");
            } else {
                body.innerHTML = reports.map(report => `
                    <tr>
                        <td>
                            <div class="report-prompt"
                                 title="${escapeHTML(report.prompt)}">
                                ${escapeHTML(report.prompt)}
                            </div>
                        </td>

                        <td>
                            ${escapeHTML(report.templateId || "--")}
                        </td>

                        <td>
                            ${statusBadge(report.status)}
                        </td>

                        <td>
                            ${escapeHTML(formatDate(report.createdAt))}
                        </td>

                        <td>
                            <button type="button"
                                    class="table-action"
                                    data-report-detail="${escapeHTML(report.id)}">
                                Chi tiết →
                            </button>
                        </td>
                    </tr>
                `).join("");
            }

            const count = document.getElementById("reportCount");

            if (count) {
                count.textContent =
                    `Hiển thị ${reports.length} / ${response.totalElements ?? 0} báo cáo`;
            }

            return response;

        } catch (error) {
            console.error("Load recent reports failed:", error);

            renderEmpty(
                body,
                "Không thể tải lịch sử báo cáo."
            );

            return null;
        }
    }

    // =====================================================
    // 3. REPORT HISTORY LAYOUT
    // =====================================================

    function renderHistoryLayout() {
        const page = document.getElementById("reportsPage");

        if (!page) return;

        page.classList.remove("placeholder-page");

        page.innerHTML = `
            <div class="page-heading">
                <div>
                    <span class="eyebrow">QUẢN LÝ DỮ LIỆU</span>

                    <h1>Lịch sử báo cáo</h1>

                    <p>
                        Theo dõi, tìm kiếm và quản lý các báo cáo
                        được tạo bởi AI.
                    </p>
                </div>

                <button class="button button-secondary"
                        id="refreshReports">
                    ↻ Làm mới
                </button>
            </div>

            <section class="panel reports-summary">
                <span class="eyebrow">TỔNG QUAN</span>

                <h2 id="historyTotal">-- báo cáo</h2>

                <p id="historyDescription">
                    Dữ liệu được tải từ Backend.
                </p>
            </section>

            <section class="panel history-filter">
                <div class="panel-heading">
                    <div>
                        <span class="eyebrow">BỘ LỌC DỮ LIỆU</span>

                        <h2>Tìm kiếm báo cáo</h2>

                        <p>
                            Thu hẹp danh sách theo nội dung và trạng thái.
                        </p>
                    </div>
                </div>

                <div class="history-filter-grid">
                    <div>
                        <label for="historyKeyword">
                            Từ khóa tìm kiếm
                        </label>

                        <input id="historyKeyword"
                               type="search"
                               placeholder="Nhập nội dung câu hỏi...">
                    </div>

                    <div>
                        <label for="historyStatus">
                            Trạng thái
                        </label>

                        <select id="historyStatus">
                            <option value="">Tất cả trạng thái</option>
                            <option value="QUEUED">Đang chờ</option>
                            <option value="RUNNING">Đang xử lý</option>
                            <option value="COMPLETED">Đã hoàn thành</option>
                            <option value="FAILED">Thất bại</option>
                        </select>
                    </div>

                    <div>
                        <label for="historyPageSize">
                            Số dòng mỗi trang
                        </label>

                        <select id="historyPageSize">
                            <option value="5">5 báo cáo</option>
                            <option value="10" selected>10 báo cáo</option>
                            <option value="20">20 báo cáo</option>
                            <option value="50">50 báo cáo</option>
                        </select>
                    </div>
                </div>
            </section>

            <section class="panel history-table-panel">
                <div class="panel-heading">
                    <div>
                        <span class="eyebrow">DỮ LIỆU HỆ THỐNG</span>

                        <h2>Danh sách báo cáo</h2>

                        <p id="historyResultCount">
                            Đang tải dữ liệu...
                        </p>
                    </div>
                </div>

                <div class="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>NỘI DUNG YÊU CẦU</th>
                                <th>MẪU BÁO CÁO</th>
                                <th>TRẠNG THÁI</th>
                                <th>THỜI GIAN TẠO</th>
                                <th>THAO TÁC</th>
                            </tr>
                        </thead>

                        <tbody id="historyReportsBody">
                            <tr>
                                <td colspan="5" class="table-empty">
                                    Đang tải dữ liệu...
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div class="history-pagination">
                    <span id="historyPageInfo">Trang 1</span>

                    <div>
                        <button class="button button-secondary"
                                id="historyPrevious">
                            ← Trước
                        </button>

                        <button class="button button-secondary"
                                id="historyNext">
                            Sau →
                        </button>
                    </div>
                </div>
            </section>

            <div id="reportDetailOverlay"
                 class="report-detail-overlay hidden">

                <div class="report-detail-modal"
                     role="dialog"
                     aria-modal="true"
                     aria-labelledby="detailTitle">

                    <div class="report-detail-header">
                        <div>
                            <span class="eyebrow">REPORT DETAIL</span>

                            <h2 id="detailTitle">
                                Chi tiết báo cáo
                            </h2>
                        </div>

                        <button type="button"
                                class="button button-secondary"
                                id="closeReportDetail">
                            Đóng ✕
                        </button>
                    </div>

                    <div id="reportDetailContent">
                        Đang tải chi tiết...
                    </div>
                </div>
            </div>
        `;

        // Keep the detail modal outside reportsPage so it can also be opened
        // from Dashboard while reportsPage is hidden.
        const detailOverlay = page.querySelector("#reportDetailOverlay");
        if (detailOverlay && detailOverlay.parentElement !== document.body) {
            document.body.appendChild(detailOverlay);
        }

        bindHistoryEvents();
    }

    // =====================================================
    // 4. HISTORY EVENTS
    // =====================================================

    function bindHistoryEvents() {
        document.getElementById("refreshReports")
            ?.addEventListener("click", loadHistory);

        document.getElementById("historyKeyword")
            ?.addEventListener("input", () => {
                currentPage = 1;
                applyFilters();
            });

        document.getElementById("historyStatus")
            ?.addEventListener("change", () => {
                currentPage = 1;
                applyFilters();
            });

        document.getElementById("historyPageSize")
            ?.addEventListener("change", event => {
                pageSize = Number(event.target.value) || PAGE_SIZE;
                currentPage = 1;
                renderHistoryTable();
            });

        document.getElementById("historyPrevious")
            ?.addEventListener("click", () => {
                if (currentPage > 1) {
                    currentPage--;
                    renderHistoryTable();
                }
            });

        document.getElementById("historyNext")
            ?.addEventListener("click", () => {
                const totalPages =
                    Math.ceil(filteredReports.length / pageSize);

                if (currentPage < totalPages) {
                    currentPage++;
                    renderHistoryTable();
                }
            });

        document.getElementById("historyReportsBody")
            ?.addEventListener("click", event => {
                const button = event.target.closest(
                    "[data-report-detail]"
                );

                if (button) {
                    openReportDetail(button.dataset.reportDetail);
                }
            });

        document.getElementById("closeReportDetail")
            ?.addEventListener("click", closeReportDetail);

        document.getElementById("reportDetailOverlay")
            ?.addEventListener("click", event => {
                if (event.target.id === "reportDetailOverlay") {
                    closeReportDetail();
                }
            });

        document.getElementById("reportDetailContent")
            ?.addEventListener("click", event => {
                const retryButton = event.target.closest(
                    "[data-retry-report]"
                );

                if (retryButton) {
                    retryReport(retryButton.dataset.retryReport);
                }
            });
    }

    // =====================================================
    // 5. LOAD REPORT HISTORY
    // =====================================================

    async function loadHistory() {
        const body = document.getElementById("historyReportsBody");

        if (!body) return;

        renderEmpty(body, "Đang tải dữ liệu...");

        try {
            const first = await ReportAPI.getReports({
                page: 0,
                size: 100
            });

            allReports = [...(first.content || [])];

            const totalPages = Number(first.totalPages || 1);

            for (let page = 1; page < totalPages; page++) {
                const response = await ReportAPI.getReports({
                    page,
                    size: 100
                });

                allReports.push(...(response.content || []));
            }

            const total = Number(
                first.totalElements ?? allReports.length
            );

            document.getElementById("historyTotal").textContent =
                `${total.toLocaleString("vi-VN")} báo cáo`;

            document.getElementById("historyDescription").textContent =
                "Danh sách báo cáo được tải trực tiếp từ hệ thống.";

            applyFilters();

        } catch (error) {
            console.error("Load report history failed:", error);

            renderEmpty(
                body,
                `Không thể tải dữ liệu: ${error.message}`
            );
        }
    }

    // =====================================================
    // 6. SEARCH AND FILTER
    // =====================================================

    function applyFilters() {
        const keyword = (
            document.getElementById("historyKeyword")?.value || ""
        ).trim().toLocaleLowerCase("vi");

        const status =
            document.getElementById("historyStatus")?.value || "";

        filteredReports = allReports.filter(report => {
            const matchesKeyword =
                !keyword ||
                String(report.prompt || "")
                    .toLocaleLowerCase("vi")
                    .includes(keyword) ||
                String(report.templateId || "")
                    .toLocaleLowerCase("vi")
                    .includes(keyword);

            const matchesStatus =
                !status || report.status === status;

            return matchesKeyword && matchesStatus;
        });

        currentPage = 1;
        renderHistoryTable();
    }

    // =====================================================
    // 7. RENDER HISTORY TABLE
    // =====================================================

    function renderHistoryTable() {
        const body = document.getElementById("historyReportsBody");

        if (!body) return;

        const total = filteredReports.length;

        const totalPages = Math.max(
            1,
            Math.ceil(total / pageSize)
        );

        if (currentPage > totalPages) {
            currentPage = totalPages;
        }

        const start = (currentPage - 1) * pageSize;

        const rows = filteredReports.slice(
            start,
            start + pageSize
        );

        document.getElementById("historyResultCount").textContent =
            `Tìm thấy ${total.toLocaleString("vi-VN")} báo cáo`;

        document.getElementById("historyPageInfo").textContent =
            `Trang ${currentPage} / ${totalPages}`;

        document.getElementById("historyPrevious").disabled =
            currentPage <= 1;

        document.getElementById("historyNext").disabled =
            currentPage >= totalPages || total === 0;

        if (!rows.length) {
            renderEmpty(
                body,
                "Không tìm thấy báo cáo phù hợp."
            );
            return;
        }

        body.innerHTML = rows.map(report => `
            <tr>
                <td>
                    <div class="report-prompt"
                         title="${escapeHTML(report.prompt)}">
                        ${escapeHTML(report.prompt)}
                    </div>
                </td>

                <td>
                    ${escapeHTML(report.templateId || "--")}
                </td>

                <td>
                    ${statusBadge(report.status)}
                </td>

                <td>
                    ${escapeHTML(formatDate(report.createdAt))}
                </td>

                <td>
                    <button type="button"
                            class="table-action"
                            data-report-detail="${escapeHTML(report.id)}">
                        Chi tiết
                    </button>
                </td>
            </tr>
        `).join("");
    }

    // =====================================================
    // 8. DATA VISUALIZATION
    // =====================================================

    /**
     * Build a chart only from numeric values returned by the SQL query.
     * The first non-numeric column is used as the category label.
     */
    function buildChartConfig(rows) {
        if (!rows.length) return null;

        const columns = Object.keys(rows[0]);
        const numericColumns = columns.filter(column =>
            rows.some(row =>
                row[column] !== null &&
                row[column] !== "" &&
                Number.isFinite(Number(row[column]))
            ) &&
            rows.some(row =>
                row[column] !== null &&
                row[column] !== "" &&
                typeof row[column] !== "boolean"
            )
        );

        if (!numericColumns.length) return null;

        const labelColumn =
            columns.find(column => !numericColumns.includes(column)) || null;
        const valueColumn = numericColumns[0];

        const points = rows.slice(0, 10).map((row, index) => {
            const rawValue = row[valueColumn];
            const value = rawValue === null || rawValue === ""
                ? NaN
                : Number(rawValue);

            return {
                label: labelColumn
                    ? String(row[labelColumn] ?? `Dòng ${index + 1}`)
                    : `Dòng ${index + 1}`,
                value
            };
        }).filter(point => Number.isFinite(point.value));

        if (!points.length) return null;

        return {
            labelColumn,
            valueColumn,
            points
        };
    }

    function renderResultChart(rows) {
        const config = buildChartConfig(rows);

        if (!config) {
            return `
                <div class="detail-chart-empty" style="padding:16px; color:#64748b; background:#f8fafc; border-radius:12px;">
                    Chưa thể tạo biểu đồ: kết quả truy vấn không có cột số phù hợp.
                </div>
            `;
        }

        return `
            <div class="detail-chart-container" style="width:100%; min-width:0;">
                <div class="detail-chart-caption">
                    <span>
                        Giá trị: <strong>${escapeHTML(config.valueColumn)}</strong>
                    </span>
                    <span>
                        Nhóm: <strong>${escapeHTML(config.labelColumn || "Thứ tự dòng")}</strong>
                    </span>
                </div>
                <canvas
                    class="detail-result-chart"
                    id="reportResultChart"
                    role="img"
                    aria-label="Biểu đồ cột ${escapeHTML(config.valueColumn)} theo ${escapeHTML(config.labelColumn || "thứ tự dòng")}"
                    data-chart='${escapeHTML(JSON.stringify(config))}'
                    style="display:block; width:100%; height:300px;">
                </canvas>
                <p class="detail-chart-note">
                    Biểu đồ sử dụng tối đa 10 dòng đầu tiên trong kết quả SQL.
                </p>
            </div>
        `;
    }

    function drawResultChart() {
        const canvas = document.getElementById("reportResultChart");
        if (!canvas) return;

        let config;

        try {
            config = JSON.parse(canvas.dataset.chart || "{}");
        } catch {
            return;
        }

        const context = canvas.getContext("2d");
        if (!context || !config.points?.length) return;

        const width = Math.max(320, canvas.clientWidth || 640);
        const height = 300;
        const ratio = window.devicePixelRatio || 1;

        canvas.width = width * ratio;
        canvas.height = height * ratio;
        canvas.style.height = `${height}px`;
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, width, height);

        const padding = { top: 22, right: 18, bottom: 76, left: 58 };
        const chartWidth = width - padding.left - padding.right;
        const chartHeight = height - padding.top - padding.bottom;
        const values = config.points.map(point => point.value);
        const minValue = Math.min(0, ...values);
        const maxValue = Math.max(0, ...values);
        const range = maxValue - minValue || 1;
        const slotWidth = chartWidth / config.points.length;
        const barWidth = Math.min(54, slotWidth * 0.58);
        const yFor = value =>
            padding.top + ((maxValue - value) / range) * chartHeight;
        const zeroY = yFor(0);

        context.font = "12px Arial, sans-serif";
        context.textAlign = "right";
        context.textBaseline = "middle";
        context.fillStyle = "#64748b";
        context.strokeStyle = "#e2e8f0";
        context.lineWidth = 1;

        for (let tick = 0; tick <= 4; tick++) {
            const value = maxValue - (range * tick / 4);
            const y = padding.top + chartHeight * tick / 4;

            context.beginPath();
            context.moveTo(padding.left, y);
            context.lineTo(width - padding.right, y);
            context.stroke();
            context.fillText(
                new Intl.NumberFormat("vi-VN", {
                    maximumFractionDigits: 2
                }).format(value),
                padding.left - 9,
                y
            );
        }

        config.points.forEach((point, index) => {
            const centerX = padding.left + slotWidth * (index + 0.5);
            const valueY = yFor(point.value);
            const barTop = Math.min(valueY, zeroY);
            const barHeight = Math.max(2, Math.abs(zeroY - valueY));
            const x = centerX - barWidth / 2;

            context.fillStyle = "#4f46e5";
            context.beginPath();
            context.roundRect(x, barTop, barWidth, barHeight, 5);
            context.fill();

            context.fillStyle = "#334155";
            context.textAlign = "center";
            context.textBaseline = point.value >= 0 ? "bottom" : "top";
            context.fillText(
                new Intl.NumberFormat("vi-VN", {
                    maximumFractionDigits: 2
                }).format(point.value),
                centerX,
                point.value >= 0 ? barTop - 5 : barTop + barHeight + 5
            );

            context.save();
            context.translate(centerX, height - padding.bottom + 12);
            context.rotate(-Math.PI / 5);
            context.textAlign = "right";
            context.textBaseline = "middle";
            context.fillStyle = "#64748b";
            const label = point.label.length > 22
                ? `${point.label.slice(0, 19)}...`
                : point.label;
            context.fillText(label, 0, 0);
            context.restore();
        });
    }

    // =====================================================
    // 9. REPORT DETAIL
    // =====================================================

    async function openReportDetail(id) {
        const overlay = document.getElementById(
            "reportDetailOverlay"
        );

        const content = document.getElementById(
            "reportDetailContent"
        );

        if (!overlay || !content) return;

        currentReportId = id;

        overlay.classList.remove("hidden");

        content.innerHTML = `
            <p>Đang tải chi tiết báo cáo...</p>
        `;

        try {
            const report = await ReportAPI.getReportById(id);

            if (currentReportId !== id) return;

            const rows = normalizeRows(report.rows);

            const columns = rows.length
                ? Object.keys(rows[0])
                : [];

            const resultTable = rows.length && columns.length
                ? `
                    <div class="table-wrapper detail-result-table">
                        <table>
                            <thead>
                                <tr>
                                    ${columns.map(col =>
                                        `<th>${escapeHTML(col)}</th>`
                                    ).join("")}
                                </tr>
                            </thead>

                            <tbody>
                                ${rows.map(row => `
                                    <tr>
                                        ${columns.map(col =>
                                            `<td>${escapeHTML(formatCell(row[col]))}</td>`
                                        ).join("")}
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    </div>
                `
                : `
                    <p class="detail-muted">
                        Không có dữ liệu bảng.
                    </p>
                `;

            content.innerHTML = `
                <div class="detail-meta">
                    <div>
                        <strong>Mã báo cáo</strong>
                        <span>${escapeHTML(report.id)}</span>
                    </div>

                    <div>
                        <strong>Trạng thái</strong>
                        <span>${statusBadge(report.status)}</span>
                    </div>

                    <div>
                        <strong>Mẫu báo cáo</strong>
                        <span>${escapeHTML(report.templateId || "--")}</span>
                    </div>

                    <div>
                        <strong>Thời gian tạo</strong>
                        <span>${escapeHTML(formatDate(report.createdAt))}</span>
                    </div>
                </div>

                <section class="detail-section">
                    <h3>Nội dung yêu cầu</h3>
                    <p>${escapeHTML(report.prompt)}</p>
                </section>

                ${report.errorMessage ? `
                    <section class="detail-section detail-error">
                        <h3>Thông tin lỗi</h3>
                        <p>${escapeHTML(report.errorMessage)}</p>
                    </section>
                ` : ""}

                <section class="detail-section">
                    <h3>SQL do AI tạo</h3>

                    <pre class="detail-code">${escapeHTML(
                        report.generatedSql || "Chưa có câu SQL."
                    )}</pre>
                </section>

                <section class="detail-section" id="reportChartSection">
                    <h3>Biểu đồ dữ liệu</h3>
                    <p class="detail-muted" style="margin:6px 0 14px;">
                        Trực quan hóa dữ liệu lấy trực tiếp từ kết quả truy vấn SQL.
                    </p>
                    ${renderResultChart(rows)}
                </section>

                <section class="detail-section">
                    <h3>
                        Kết quả truy vấn (${rows.length} dòng được trả về)
                    </h3>

                    ${resultTable}
                </section>

                <section class="detail-section">
                    <h3>Báo cáo phân tích AI</h3>

                    <div class="detail-report">${escapeHTML(
                        report.report || "Chưa có nội dung báo cáo."
                    )}</div>
                </section>

                ${report.status === "FAILED" ? `
                    <div class="detail-actions">
                        <button class="button button-primary"
                                type="button"
                                data-retry-report="${escapeHTML(report.id)}">
                            ↻ Thử lại báo cáo
                        </button>
                    </div>
                ` : ""}
            `;

            // Wait until the modal content has been laid out so the canvas
            // receives its actual width before drawing.
            requestAnimationFrame(() => {
                drawResultChart();
            });

        } catch (error) {
            content.innerHTML = `
                <p class="detail-error">
                    Không thể tải chi tiết báo cáo:
                    ${escapeHTML(error.message)}
                </p>
            `;
        }
    }

    // =====================================================
    // 9. CLOSE DETAIL
    // =====================================================

    function closeReportDetail() {
        const overlay = document.getElementById(
            "reportDetailOverlay"
        );

        if (overlay) {
            overlay.classList.add("hidden");
        }

        currentReportId = null;
    }

    // =====================================================
    // 10. RETRY FAILED REPORT
    // =====================================================

    async function retryReport(id) {
        const button = document.querySelector(
            "[data-retry-report]"
        );

        if (button) {
            button.disabled = true;
            button.textContent = "Đang gửi lại...";
        }

        try {
            await ReportAPI.retryReport(id);

            alert(
                "Đã gửi yêu cầu thử lại. Báo cáo đang được đưa vào hàng đợi."
            );

            closeReportDetail();

            await Promise.all([
                loadHistory(),
                loadRecentReports(),
                loadDashboardStatistics()
            ]);

        } catch (error) {
            alert(
                `Không thể thử lại báo cáo: ${error.message}`
            );

            if (button) {
                button.disabled = false;
                button.textContent = "↻ Thử lại báo cáo";
            }
        }
    }

    // =====================================================
    // 11. INITIALIZE
    // =====================================================

    function initialize() {
        renderHistoryLayout();

        window.addEventListener("resize", () => {
            if (document.getElementById("reportResultChart")) {
                drawResultChart();
            }
        });
    }

    return {
        initialize,
        loadHistory,
        loadRecentReports,
        openReportDetail
    };
})();

// Global entry point used by the dashboard table.
window.openReportDetail = id =>
    ReportsModule.openReportDetail(id);
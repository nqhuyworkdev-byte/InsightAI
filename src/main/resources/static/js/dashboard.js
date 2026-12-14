/**
 * InsightAI - Dashboard Module
 *
 * Chức năng:
 * - Lấy thống kê báo cáo từ Backend.
 * - Hiển thị tổng số báo cáo.
 * - Hiển thị số báo cáo hoàn thành.
 * - Hiển thị số báo cáo đang xử lý.
 * - Hiển thị số báo cáo thất bại.
 * - Cập nhật trạng thái kết nối Backend.
 */

/* ==============================================
   CẬP NHẬT DOM
============================================== */

function updateElement(id, value) {

    const element = document.getElementById(id);

    if (element) {

        element.textContent = value;

    }

}

/* ==============================================
   TRẠNG THÁI BACKEND
============================================== */

function updateBackendStatus(online, message = null) {

    const status = document.getElementById("backendStatus");

    if (!status) return;

    status.classList.toggle("offline", !online);

    const indicator = status.querySelector(".status-indicator");

    if (indicator) {

        indicator.style.backgroundColor = online
            ? ""
            : "#d85c67";

    }

    const label = status.querySelector("span:last-child");

    if (label) {

        label.textContent = message || (
            online
                ? "Backend đã kết nối"
                : "Backend ngoại tuyến"
        );

    }

}

/* ==============================================
   HIỂN THỊ THỐNG KÊ
============================================== */

function renderDashboardStatistics(statistics) {

    if (!statistics) {

        throw new Error("Không nhận được dữ liệu thống kê.");

    }

    const total = Number(statistics.total ?? 0);

    const queued = Number(statistics.queued ?? 0);

    const running = Number(statistics.running ?? 0);

    const completed = Number(statistics.completed ?? 0);

    const failed = Number(statistics.failed ?? 0);

    updateElement(
        "totalReports",
        total.toLocaleString("vi-VN")
    );

    updateElement(
        "completedReports",
        completed.toLocaleString("vi-VN")
    );

    updateElement(
        "processingReports",
        (queued + running).toLocaleString("vi-VN")
    );

    updateElement(
        "failedReports",
        failed.toLocaleString("vi-VN")
    );

}

/* ==============================================
   TẢI THỐNG KÊ TỪ API
============================================== */

async function loadDashboardStatistics() {

    const button = document.getElementById("refreshDashboard");

    try {

        if (button) {

            button.disabled = true;

        }

        /*
         * API hiện tại:
         * GET /api/reports/statistics
         */
        const statistics = await ReportAPI.getStatistics();

        renderDashboardStatistics(statistics);

        updateBackendStatus(true);

        return statistics;

    } catch (error) {

        console.error(
            "Không thể tải thống kê Dashboard:",
            error
        );

        [
            "totalReports",
            "completedReports",
            "processingReports",
            "failedReports"
        ].forEach(id => {

            updateElement(id, "--");

        });

        updateBackendStatus(false);

        return null;

    } finally {

        if (button) {

            button.disabled = false;

        }

    }

}

/* ==============================================
   LÀM MỚI DASHBOARD
============================================== */

async function refreshDashboard() {

    await Promise.all([

        loadDashboardStatistics(),

        ReportsModule.loadRecentReports()

    ]);

}

/* ==============================================
   KHỞI TẠO DASHBOARD
============================================== */

function initializeDashboard() {

    document
        .getElementById("refreshDashboard")
        ?.addEventListener("click", refreshDashboard);

    loadDashboardStatistics();

}
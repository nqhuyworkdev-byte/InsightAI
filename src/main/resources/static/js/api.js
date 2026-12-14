/**
 * AI Business Intelligence Platform
 * API Client
 *
 * Responsible for communicating with Spring Boot REST API.
 */

const API_BASE_URL = "/api";

/**
 * Common HTTP request handler.
 */
async function apiRequest(endpoint, options = {}) {
    const config = {
        method: options.method || "GET",
        headers: {
            Accept: "application/json",
            ...(options.body
                ? { "Content-Type": "application/json" }
                : {}),
            ...options.headers
        },
        ...options
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

        if (!response.ok) {
            let message = `HTTP ${response.status}: ${response.statusText}`;

            try {
                const errorData = await response.json();

                message =
                    errorData.message ||
                    errorData.error ||
                    message;
            } catch {
                // Response does not contain JSON.
            }

            throw new Error(message);
        }

        if (response.status === 204) {
            return null;
        }

        return await response.json();

    } catch (error) {
        console.error(`[API ERROR] ${endpoint}`, error);
        throw error;
    }
}

/**
 * Report API.
 */
const ReportAPI = {

    /**
     * Get report statistics.
     * GET /api/reports/statistics
     */
    getStatistics() {
        return apiRequest("/reports/statistics");
    },

    /**
     * Get paginated report history.
     * GET /api/reports
     */
    getReports({
        page = 0,
        size = 10,
        status = null,
        keyword = null
    } = {}) {
        const params = new URLSearchParams();

        params.set("page", page);
        params.set("size", size);

        if (status) {
            params.set("status", status);
        }

        if (keyword) {
            params.set("keyword", keyword);
        }

        return apiRequest(`/reports?${params.toString()}`);
    },

    /**
     * Get report detail.
     * GET /api/reports/{id}
     */
    getReportById(id) {
        return apiRequest(`/reports/${encodeURIComponent(id)}`);
    },

    /**
     * Submit a new AI report.
     * POST /api/reports
     */
    createReport(prompt, templateId) {
        return apiRequest("/reports", {
            method: "POST",
            body: JSON.stringify({
                prompt,
                templateId
            })
        });
    },

    /**
     * Retry a failed report.
     * POST /api/reports/{id}/retry
     */
    retryReport(id) {
        return apiRequest(`/reports/${encodeURIComponent(id)}/retry`, {
            method: "POST"
        });
    },

    /**
     * Get available report templates.
     * GET /api/reports/templates
     */
    getTemplates() {
        return apiRequest("/reports/templates");
    }
};

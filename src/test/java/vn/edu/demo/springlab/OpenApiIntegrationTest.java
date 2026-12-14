package vn.edu.demo.springlab;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.setup.MockMvcBuilders.webAppContextSetup;

@SpringBootTest
class OpenApiIntegrationTest {
    @Autowired
    private WebApplicationContext context;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = webAppContextSetup(context).build();
    }

    @Test
    void shouldExposeOpenApiSpecification() throws Exception {
        String apiDocs = mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        assertTrue(apiDocs.contains("\"title\":\"Student REST API\""));
        assertTrue(apiDocs.contains("\"/api/students\""));
        assertTrue(apiDocs.contains("\"/api/reports\""));
    }

    @Test
    void shouldListAvailableReportTemplates() throws Exception {
        mockMvc.perform(get("/api/reports/templates"))
                .andExpect(status().isOk())
                .andExpect(content().json("[\"inventory\",\"management\"]"));
    }
}

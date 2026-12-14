package vn.edu.demo.springlab.config;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.jdbc.DataSourceBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;

@Configuration
public class ReportDataSourceConfig {

    // Datasource chính: sử dụng tài khoản springlab_app
    @Bean("dataSource")
    @Primary
    public DataSource dataSource(
            @Value("${spring.datasource.url}") String url,
            @Value("${spring.datasource.username}") String username,
            @Value("${spring.datasource.password}") String password,
            @Value("${spring.datasource.driver-class-name}") String driverClassName) {

        return DataSourceBuilder.create()
                .url(url)
                .username(username)
                .password(password)
                .driverClassName(driverClassName)
                .build();
    }

    // JdbcTemplate chính: phục vụ StudentRepository và các repository mặc định
    @Bean("jdbcTemplate")
    @Primary
    public JdbcTemplate jdbcTemplate(
            @Qualifier("dataSource") DataSource dataSource) {

        return new JdbcTemplate(dataSource);
    }

    // Datasource riêng cho chức năng báo cáo: sử dụng springlab_reader
    @Bean("reportDataSource")
    public DataSource reportDataSource(
            @Value("${app.report-datasource.url}") String url,
            @Value("${app.report-datasource.username}") String username,
            @Value("${app.report-datasource.password}") String password,
            @Value("${app.report-datasource.driver-class-name}") String driverClassName) {

        return DataSourceBuilder.create()
                .url(url)
                .username(username)
                .password(password)
                .driverClassName(driverClassName)
                .build();
    }

    // JdbcTemplate riêng cho truy vấn báo cáo
    @Bean("reportJdbcTemplate")
    public JdbcTemplate reportJdbcTemplate(
            @Qualifier("reportDataSource") DataSource dataSource) {

        return new JdbcTemplate(dataSource);
    }
}

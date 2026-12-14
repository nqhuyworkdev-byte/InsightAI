package vn.edu.demo.springlab.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;
import vn.edu.demo.springlab.domain.Student;

import java.sql.Statement;
import java.util.List;
import java.util.Optional;

@Repository
public class JdbcStudentRepository implements StudentRepository {
    private final JdbcTemplate jdbcTemplate;

    public JdbcStudentRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public Student insert(String name, String email) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbcTemplate.update(connection -> {
            var statement = connection.prepareStatement(
                    "INSERT INTO students (name, email) VALUES (?, ?)",
                    Statement.RETURN_GENERATED_KEYS);
            statement.setString(1, name);
            statement.setString(2, email);
            return statement;
        }, keyHolder);
        Number id = keyHolder.getKey();
        if (id == null) {
            throw new IllegalStateException("Database did not return the generated student ID");
        }
        return new Student(id.longValue(), name, email);
    }

    @Override
    public Optional<Student> findById(long id) {
        return jdbcTemplate.query(
                        "SELECT id, name, email FROM students WHERE id = ?",
                        (resultSet, rowNum) -> new Student(
                                resultSet.getLong("id"),
                                resultSet.getString("name"),
                                resultSet.getString("email")),
                        id)
                .stream()
                .findFirst();
    }

    @Override
    public List<Student> findAll() {
        return jdbcTemplate.query(
                "SELECT id, name, email FROM students ORDER BY id",
                (resultSet, rowNum) -> new Student(
                        resultSet.getLong("id"),
                        resultSet.getString("name"),
                        resultSet.getString("email")));
    }

    @Override
    public boolean deleteById(long id) {
        return jdbcTemplate.update("DELETE FROM students WHERE id = ?", id) > 0;
    }
}

package vn.edu.demo.springlab.repository;

import vn.edu.demo.springlab.domain.Student;
import java.util.List;
import java.util.Optional;

public interface StudentRepository {
    Student insert(String name, String email);
    Optional<Student> findById(long id);
    List<Student> findAll();
    boolean deleteById(long id);
}

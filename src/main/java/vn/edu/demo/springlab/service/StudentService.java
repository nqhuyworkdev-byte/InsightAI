package vn.edu.demo.springlab.service;

import vn.edu.demo.springlab.domain.Student;
import java.util.List;

public interface StudentService {
    Student create(String name, String email);
    Student getById(long id);
    List<Student> getAll();
    void delete(long id);
}

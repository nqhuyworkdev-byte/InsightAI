package vn.edu.demo.springlab.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import vn.edu.demo.springlab.domain.Student;
import vn.edu.demo.springlab.dto.CreateStudentRequest;
import vn.edu.demo.springlab.service.StudentService;
import java.net.URI;
import java.util.List;

// Controller REST 

// End point : /api/students
// Resource đang tương tác là gì? students [Table] => Student [Entity]
// Methods: GET, POST, PUT, DELETE
@RestController
@RequestMapping("/api/students")
@Tag(name = "Students", description = "Quan ly thong tin sinh vien")
public class StudentController {
    private final StudentService service;

    public StudentController(StudentService service) {
        this.service = service;
    }

    @GetMapping
    public List<Student> list() {
        return service.getAll();
    }

    @GetMapping("/{id}")
    public Student get(@PathVariable long id) {
        return service.getById(id);
    }

    @PostMapping
    public ResponseEntity<Student> create(@RequestBody CreateStudentRequest request) {
        Student created = service.create(request.name(), request.email());
        return ResponseEntity
                .created(URI.create("/api/students/" + created.id()))
                .body(created);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}

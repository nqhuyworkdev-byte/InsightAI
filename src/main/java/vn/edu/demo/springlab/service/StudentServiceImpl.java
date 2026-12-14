package vn.edu.demo.springlab.service;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;
import vn.edu.demo.springlab.domain.Student;
import vn.edu.demo.springlab.exception.StudentNotFoundException;
import vn.edu.demo.springlab.notification.NotificationSender;
import vn.edu.demo.springlab.repository.StudentRepository;
import java.util.List;

@Service
public class StudentServiceImpl implements StudentService {
    private final StudentRepository repository;
    private final NotificationSender notificationSender;

    // Chỉ có một constructor -> Spring tự inject, không cần @Autowired.
    public StudentServiceImpl(
            StudentRepository repository,
            @Qualifier("emailSender") NotificationSender notificationSender) {
        this.repository = repository;
        this.notificationSender = notificationSender;
    }

    @Override
    public Student create(String name, String email) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Tên sinh viên không được rỗng");
        }
        if (email == null || !email.contains("@")) {
            throw new IllegalArgumentException("Email không hợp lệ");
        }
        Student saved = repository.insert(name.strip(), email.strip());
        notificationSender.send(saved.email(), "Tạo hồ sơ sinh viên thành công");
        return saved;
    }

    @Override
    public Student getById(long id) {
        return repository.findById(id)
                .orElseThrow(() -> new StudentNotFoundException(id));
    }

    @Override
    public List<Student> getAll() {
        return repository.findAll();
    }

    @Override
    public void delete(long id) {
        if (!repository.deleteById(id)) {
            throw new StudentNotFoundException(id);
        }
    }
}

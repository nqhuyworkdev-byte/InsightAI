package vn.edu.demo.springlab.exception;

public class StudentNotFoundException extends RuntimeException {
    public StudentNotFoundException(long id) {
        super("Không tìm thấy sinh viên có id=" + id);
    }
}

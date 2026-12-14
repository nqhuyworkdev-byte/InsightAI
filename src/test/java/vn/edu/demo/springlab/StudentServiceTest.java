package vn.edu.demo.springlab;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.aop.support.AopUtils;
import vn.edu.demo.springlab.domain.Student;
import vn.edu.demo.springlab.scope.RequestToken;
import vn.edu.demo.springlab.service.StudentService;
import java.time.Clock;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class StudentServiceTest {
    @Autowired StudentService service;
    @Autowired ApplicationContext context;

    @Test
    void shouldCreateFindAndDeleteStudent() {
        Student created = service.create("Lan", "lan@example.com");
        assertNotNull(created.id());
        assertEquals("Lan", service.getById(created.id()).name());
        service.delete(created.id());
        assertThrows(RuntimeException.class,
                () -> service.getById(created.id()));
    }

    @Test
    void shouldRespectSingletonAndPrototypeScopes() {
        assertSame(context.getBean(Clock.class), context.getBean(Clock.class));
        assertNotSame(context.getBean(RequestToken.class),
                      context.getBean(RequestToken.class));
    }

    @Test
    void shouldUseSpringAopProxyForStudentService() {
        assertTrue(AopUtils.isAopProxy(service));
    }

    @Test
    void shouldRejectEmptyName() {
        assertThrows(IllegalArgumentException.class,
                () -> service.create("  ", "x@example.com"));
    }
}

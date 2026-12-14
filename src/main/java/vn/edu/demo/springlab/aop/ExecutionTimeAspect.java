package vn.edu.demo.springlab.aop;

import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.AfterThrowing;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.annotation.Before;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

@Aspect
@Component
public class ExecutionTimeAspect {
    private static final Logger log =
            LoggerFactory.getLogger(ExecutionTimeAspect.class);

    // Áp dụng cho public method thuộc các class trong package service.
    @Before("execution(public * vn.edu.demo.springlab.service.*.*(..))")
    public void beforeServiceCall() {
        log.info("[AOP BEFORE] Sắp gọi service");
    }

    @Around("execution(public * vn.edu.demo.springlab.service.*.*(..))")
    public Object measure(ProceedingJoinPoint joinPoint) throws Throwable {
        long start = System.nanoTime();
        try {
            return joinPoint.proceed();
        } finally {
            double millis = (System.nanoTime() - start) / 1_000_000.0;
            log.info("[AOP AROUND] {} chạy trong {} ms",
                    joinPoint.getSignature().toShortString(), millis);
        }
    }

    @AfterThrowing(
            pointcut = "execution(public * vn.edu.demo.springlab.service.*.*(..))",
            throwing = "error")
    public void onError(Throwable error) {
        log.warn("[AOP ERROR] {}: {}",
                error.getClass().getSimpleName(), error.getMessage());
    }
}

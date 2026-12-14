package vn.edu.demo.springlab.legacy;

import org.springframework.context.support.ClassPathXmlApplicationContext;

public class LegacyXmlDemo {
    public static void main(String[] args) {
        try (var context =
                new ClassPathXmlApplicationContext("legacy-beans.xml")) {
            GreetingFormatter greeting =
                    context.getBean("friendlyGreeting", GreetingFormatter.class);
            System.out.println(greeting.greet("Spring"));
        }
    }
}

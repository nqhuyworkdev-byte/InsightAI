package vn.edu.demo.springlab.legacy;

public class GreetingFormatter {
    private String prefix;

    public GreetingFormatter() { }
    public void setPrefix(String prefix) { this.prefix = prefix; }
    public String greet(String name) { return prefix + ", " + name + "!"; }
}

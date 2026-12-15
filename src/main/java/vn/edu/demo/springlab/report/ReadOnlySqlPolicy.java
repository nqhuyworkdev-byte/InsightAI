package vn.edu.demo.springlab.report;

import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class ReadOnlySqlPolicy {

    private static final Set<String> ALLOWED_TABLES = Set.of(
            "students",
            "suppliers",
            "warehouses",
            "products",
            "inventory",
            "purchase_orders",
            "purchase_order_items"
    );

    private static final Set<String> SQL_KEYWORDS = Set.of(
            "on", "where", "inner", "left", "right", "full", "outer",
            "cross", "join", "group", "order", "having", "union",
            "except", "intersect", "offset", "fetch", "for", "option",
            "with", "as"
    );

    private static final Pattern FORBIDDEN = Pattern.compile(
            "\\b(insert|update|delete|merge|drop|alter|create|exec(?:ute)?|truncate|grant|revoke|deny|into|openrowset|opendatasource|bulk|backup|restore|waitfor|use|dbcc)\\b",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern TABLE_REFERENCE = Pattern.compile(
            "\\b(?:from|join)\\s+((?:\\[[^]]+]|[\\w]+)(?:\\.(?:\\[[^]]+]|[\\w]+)){0,2})"
                    + "(?:\\s+(?:as\\s+)?(\\[[^]]+]|[\\w]+))?",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern QUALIFIED_IDENTIFIER = Pattern.compile(
            "(?<![\\w\\]])(?:\\[([\\w]+)]|([\\w]+))\\s*\\.\\s*(?:\\[([\\w]+)]|([\\w]+))",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern SELECT_STATEMENT =
            Pattern.compile("^SELECT\\b", Pattern.CASE_INSENSITIVE);

    private static final Pattern COMMA_JOIN = Pattern.compile(
            "\\bfrom\\s+[\\w.\\[\\]]+(?:\\s+(?:as\\s+)?\\w+)?\\s*,",
            Pattern.CASE_INSENSITIVE
    );

    public String validate(String candidate) {
        if (candidate == null || candidate.isBlank()) {
            throw new IllegalArgumentException("AI returned an empty SQL query.");
        }

        String sql = candidate.strip();

        if (sql.startsWith("```")) {
            sql = sql.replaceFirst("(?i)^```(?:sql)?\\s*", "")
                    .replaceFirst("\\s*```$", "")
                    .strip();
        }

        sql = sql.replaceFirst(";\\s*$", "").strip();

        if (!SELECT_STATEMENT.matcher(sql).find()) {
            throw new IllegalArgumentException(
                    "Only one SELECT statement is permitted.");
        }

        // Reject unterminated SQL string literals.
        if (!hasValidStringLiterals(sql)) {
            throw new IllegalArgumentException(
                    "The generated SQL contains an unterminated string literal.");
        }

        // Remove string literals before checking prohibited SQL constructs.
        String inspectedSql = removeStringLiterals(sql);

        if (inspectedSql.contains(";")
                || inspectedSql.contains("--")
                || inspectedSql.contains("/*")
                || inspectedSql.contains("*/")
                || inspectedSql.contains("#")
                || FORBIDDEN.matcher(inspectedSql).find()
                || COMMA_JOIN.matcher(inspectedSql).find()) {
            throw new IllegalArgumentException(
                    "The generated SQL contains a prohibited construct.");
        }

        Set<String> knownQualifiers = new HashSet<>();
        Matcher tables = TABLE_REFERENCE.matcher(inspectedSql);
        int tableCount = 0;

        while (tables.find()) {
            tableCount++;

            String tableReference = normalizeIdentifier(tables.group(1));
            String[] parts = tableReference.split("\\.");
            String tableName = parts[parts.length - 1];

            if ((parts.length > 1
                    && (parts.length != 2 || !"dbo".equals(parts[0])))
                    || !ALLOWED_TABLES.contains(tableName)) {
                throw new IllegalArgumentException(
                        "The generated SQL references a table outside the reporting schema: "
                                + tableReference);
            }

            knownQualifiers.add(tableName);

            String alias = tables.group(2);
            if (alias != null) {
                String normalizedAlias = normalizeIdentifier(alias);
                if (!SQL_KEYWORDS.contains(normalizedAlias)) {
                    knownQualifiers.add(normalizedAlias);
                }
            }
        }

        if (tableCount == 0) {
            throw new IllegalArgumentException(
                    "The generated SQL must query an approved reporting table.");
        }

        knownQualifiers.add("dbo");

        Matcher qualifiedIdentifiers =
                QUALIFIED_IDENTIFIER.matcher(inspectedSql);

        while (qualifiedIdentifiers.find()) {
            String qualifier = qualifiedIdentifiers.group(1) != null
                    ? qualifiedIdentifiers.group(1)
                    : qualifiedIdentifiers.group(2);

            String normalizedQualifier = normalizeIdentifier(qualifier);

            if (!knownQualifiers.contains(normalizedQualifier)) {
                throw new IllegalArgumentException(
                        "SQL alias or table qualifier '" + qualifier
                                + "' is not declared in FROM or JOIN.");
            }
        }

        return sql;
    }

    /**
     * Checks whether all SQL string literals are properly terminated.
     * SQL escapes a single quote inside a string by doubling it ('').
     */
    private boolean hasValidStringLiterals(String sql) {
        boolean insideString = false;

        for (int i = 0; i < sql.length(); i++) {
            if (sql.charAt(i) == '\'') {
                if (insideString
                        && i + 1 < sql.length()
                        && sql.charAt(i + 1) == '\'') {
                    // Skip the escaped quote.
                    i++;
                } else {
                    insideString = !insideString;
                }
            }
        }

        return !insideString;
    }

    private String removeStringLiterals(String sql) {
        return sql.replaceAll("'(?:''|[^'])*'", "''");
    }

    private String normalizeIdentifier(String identifier) {
        return identifier.replace("[", "")
                .replace("]", "")
                .toLowerCase(Locale.ROOT);
    }
}

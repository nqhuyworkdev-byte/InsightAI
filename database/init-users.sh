#!/bin/sh
set -eu

sqlcmd=/opt/mssql-tools/bin/sqlcmd
attempt=0

until "$sqlcmd" -S sqlserver -U sa -P "$MSSQL_SA_PASSWORD" -C -b -Q "SELECT 1" >/dev/null 2>&1; do
    attempt=$((attempt + 1))
    if [ "$attempt" -ge 60 ]; then
        echo "SQL Server did not become ready within five minutes" >&2
        exit 1
    fi
    sleep 5
done

"$sqlcmd" -S sqlserver -U sa -P "$MSSQL_SA_PASSWORD" -C -b -i /database/bootstrap.sql
"$sqlcmd" -S sqlserver -U sa -P "$MSSQL_SA_PASSWORD" -C -b -d SpringLab -i /sql/schema.sql
"$sqlcmd" -S sqlserver -U sa -P "$MSSQL_SA_PASSWORD" -C -b -d SpringLab -i /sql/sample-data.sql

escape_sed_replacement() {
    printf '%s' "$1" | sed -e "s/'/''/g" -e 's/[\\&|]/\\&/g'
}

app_password=$(escape_sed_replacement "$APP_DB_PASSWORD")
report_password=$(escape_sed_replacement "$REPORT_DB_PASSWORD")
sed \
    -e "s|__APP_DB_PASSWORD__|$app_password|g" \
    -e "s|__REPORT_DB_PASSWORD__|$report_password|g" \
    /database/users.sql > /tmp/users.sql

"$sqlcmd" -S sqlserver -U sa -P "$MSSQL_SA_PASSWORD" -C -b -d master -i /tmp/users.sql

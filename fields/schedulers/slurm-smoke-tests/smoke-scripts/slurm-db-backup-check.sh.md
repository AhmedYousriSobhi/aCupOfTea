# slurm-db-backup-check.sh

<div class="code-file">

Code file from the repository  ·  [View on GitHub](https://github.com/AhmedYousriSobhi/aCupOfTea/blob/main/fields/schedulers/slurm-smoke-tests/smoke-scripts/slurm-db-backup-check.sh)  ·  [Raw file](https://raw.githubusercontent.com/AhmedYousriSobhi/aCupOfTea/main/fields/schedulers/slurm-smoke-tests/smoke-scripts/slurm-db-backup-check.sh)

</div>

```bash
#!/usr/bin/env bash
# slurm-db-backup-check.sh [DBNAME] - dump the accounting database, restore the dump into a scratch
# database, and compare row counts of the job and association tables. Run as a database admin.
# For a real upgrade, stop slurmdbd first (the Slurm upgrade guide takes the dump while it is stopped).
# stop with an error if a variable is used before it is set
set -u
# database to check: the first argument, else slurm_acct_db
DB=${1:-slurm_acct_db}
# name of the throwaway database the dump will be restored into
SCRATCH=${DB}_restorecheck
# temporary file that holds the dump
DUMP=$(mktemp /tmp/${DB}.XXXXXX.sql)
# on exit, even after a failure: delete the dump and drop the scratch database
trap 'rm -f "$DUMP"; mariadb -e "DROP DATABASE IF EXISTS \`$SCRATCH\`" 2>/dev/null' EXIT

# 1. dump the live database (--single-transaction: a consistent copy without locking it)
mysqldump --single-transaction --routines "$DB" > "$DUMP" || { echo "FAIL dump"; exit 1; }
# size of the dump, as a sanity check
echo "dump: $(wc -c < "$DUMP") bytes"
# 2. start from an empty scratch database
mariadb -e "DROP DATABASE IF EXISTS \`$SCRATCH\`; CREATE DATABASE \`$SCRATCH\`" || exit 1
# 3. restore the dump into it
mariadb "$SCRATCH" < "$DUMP" || { echo "FAIL restore"; exit 1; }

# exit status; 1 if any table differs
rc=0
# 4. for each job table and association table...
for t in $(mariadb -N -e "SELECT table_name FROM information_schema.tables WHERE table_schema='$DB' AND (table_name LIKE '%\_job\_table' OR table_name LIKE '%\_assoc\_table')"); do
# ...count rows in the live database...
    live=$(mariadb -N "$DB" -e "SELECT COUNT(*) FROM \`$t\`")
# ...and in the restored copy
    back=$(mariadb -N "$SCRATCH" -e "SELECT COUNT(*) FROM \`$t\`")
# they must be equal
    if [ "$live" = "$back" ]; then printf 'PASS  %-24s live=%s restored=%s\n' "$t" "$live" "$back"
    else printf 'FAIL  %-24s live=%s restored=%s\n' "$t" "$live" "$back"; rc=1; fi
done
# final verdict
[ $rc -eq 0 ] && echo "BACKUP RESTORES" || echo "BACKUP DOES NOT MATCH"
exit $rc
```

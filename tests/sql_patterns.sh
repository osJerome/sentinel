#!/usr/bin/env bash
# Row 14 must match these unsafe lines and must not match the safe ones.
set -u
pat=$(awk -F'\t' '$1==14{print $2}' "$(dirname "$0")/../plugins/sentinel/skills/security-assurance/patterns.tsv")
bad=(
'db.query("select * from u where id=" + req.params.id)'
'db.query(`select * from u where id=${id}`)'
'await prisma.$queryRawUnsafe(sql)'
'knex.raw("select " + col)'
'cursor.execute("select * from u where id=" + uid)'
'cursor.execute("select * from u where id=%s" % uid)'
'cursor.execute("select * from u where id={}".format(uid))'
'cursor.execute(f"select * from u where id={uid}")'
'conn.execute(text(f"select * from u where id={uid}"))'
'q = "SELECT * FROM u WHERE name=" + name'
)
good=(
'db.query("select * from u where id = $1", [id])'
'cursor.execute("select * from u where id=%s", (uid,))'
'conn.execute(text("select * from u where id=:id"), {"id": uid})'
'const x = items.filter(a => a.id)'
)
fail=0
for l in "${bad[@]}";  do printf '%s\n' "$l" | grep -Eq -e "$pat" || { echo "MISSED: $l"; fail=1; }; done
for l in "${good[@]}"; do printf '%s\n' "$l" | grep -Eq -e "$pat" && { echo "FALSE HIT: $l"; fail=1; }; done
[ $fail = 0 ] && echo "row 14: ok"; exit $fail

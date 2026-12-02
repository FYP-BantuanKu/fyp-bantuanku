#!/usr/bin/env bash

set -euo pipefail

CONTAINER="supabase_db_fyp-bantuanku"
TEST_USER="00000000-0000-4000-8000-000000000001"

run_sql() {
    docker exec "$CONTAINER" \
        psql -U postgres -d postgres \
        -v ON_ERROR_STOP=1 -Atc "$1"
}

RESULT_DIR=$(mktemp -d)

# Remove synthetic test records
cleanup() {
    run_sql "
        delete from public.eligibility_explanation_requests
        where user_id::text like '00000000-0000-4000-8000-%';
    " > /dev/null

    rm -rf "$RESULT_DIR"
}

trap cleanup EXIT

# Require an empty local quota table
INITIAL_COUNT=$(run_sql "
    select count(*)
    from public.eligibility_explanation_requests;
")

if [ "$INITIAL_COUNT" -ne 0 ]; then
    echo "FAIL: Local quota table must be empty"
    trap - EXIT
    rm -rf "$RESULT_DIR"
    exit 1
fi

run_test() {
    local test_name="$1"
    local expected_allowed="$2"
    local expected_reason="$3"
    local request_count="$4"
    local mode="$5"

    local pids=()

    for ((i=1; i<=request_count; i++)); do
        if [ "$mode" = "same_user" ]; then
            user_id="$TEST_USER"
        else
            user_id=$(printf \
                "00000000-0000-4000-8000-%012d" "$i")
        fi

        run_sql "
            select allowed, coalesce(reason, '')
            from public.consume_eligibility_explanation_quota(
                '$user_id'::uuid
            );
        " > "$RESULT_DIR/$i.txt" &

        pids+=("$!")
    done

    for pid in "${pids[@]}"; do
        wait "$pid"
    done

    allowed=$(grep -h '^t|' "$RESULT_DIR"/*.txt | wc -l | tr -d ' ')
    denied=$(grep -h '^f|' "$RESULT_DIR"/*.txt | wc -l | tr -d ' ')
    correct_reason=$(grep -h "^f|${expected_reason}$" \
        "$RESULT_DIR"/*.txt | wc -l | tr -d ' ')

    stored=$(run_sql "
        select count(*)
        from public.eligibility_explanation_requests;
    ")

    expected_denied=$((request_count - expected_allowed))

    echo "$test_name"
    echo "  Requests: $request_count"
    echo "  Allowed: $allowed"
    echo "  Denied: $denied"
    echo "  Stored reservations: $stored"

    if [ "$allowed" -ne "$expected_allowed" ] ||
       [ "$denied" -ne "$expected_denied" ] ||
       [ "$correct_reason" -ne "$expected_denied" ] ||
       [ "$stored" -ne "$expected_allowed" ]; then
        echo "FAIL: $test_name"
        exit 1
    fi

    echo "PASS: $test_name"

    run_sql "
        delete from public.eligibility_explanation_requests
        where user_id::text like '00000000-0000-4000-8000-%';
    " > /dev/null

    rm -f "$RESULT_DIR"/*.txt
}

# Test concurrent applicant requests
run_test \
    "Concurrent applicant quota" \
    5 \
    "user_minute_limit" \
    20 \
    "same_user"

# Test concurrent global requests
run_test \
    "Concurrent global quota" \
    12 \
    "global_minute_limit" \
    30 \
    "different_users"

echo "ALL CONCURRENCY TESTS PASSED"

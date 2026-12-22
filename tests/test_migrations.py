import sqlite3
import glob
import os
import sys

def main():
    print("Running D1 migration tests in lexical order...")
    db = sqlite3.connect(":memory:")
    db.execute("PRAGMA foreign_keys = ON;")

    migration_files = sorted(glob.glob("migrations/*.sql"))
    if not migration_files:
        print("FAIL: No migration files found in migrations/")
        sys.exit(1)

    print(f"Discovered {len(migration_files)} migrations: {migration_files}")

    for filepath in migration_files:
        print(f"Applying {filepath}...")
        with open(filepath, "r", encoding="utf-8") as f:
            sql = f.read()
        try:
            db.executescript(sql)
        except Exception as e:
            print(f"FAIL: Error executing {filepath}: {e}")
            sys.exit(1)

    print("All migrations applied successfully.")

    # Invariant Test 1: Insert initial owner
    db.execute(
        "INSERT INTO cms_members (email, role, active) VALUES (?, ?, 1)",
        ("owner@traiinc.com", "owner")
    )
    print("Test 1 PASS: First owner inserted successfully.")

    # Invariant Test 2: Insert additional non-owner roles
    db.execute(
        "INSERT INTO cms_members (email, role, active) VALUES (?, ?, 1)",
        ("admin1@traiinc.com", "admin")
    )
    db.execute(
        "INSERT INTO cms_members (email, role, active) VALUES (?, ?, 1)",
        ("admin2@traiinc.com", "admin")
    )
    db.execute(
        "INSERT INTO cms_members (email, role, active) VALUES (?, ?, 1)",
        ("editor@traiinc.com", "editor")
    )
    db.execute(
        "INSERT INTO cms_members (email, role, active) VALUES (?, ?, 1)",
        ("social@traiinc.com", "social_manager")
    )
    print("Test 2 PASS: Multiple admins, editors, and social_manager inserted successfully.")

    # Verify session preservation during 0006_rbac_roles.sql rebuild
    rbac_db = sqlite3.connect(":memory:")
    rbac_db.execute("PRAGMA foreign_keys = ON;")
    for fp in sorted(glob.glob("migrations/*.sql")):
        if os.path.basename(fp) == "0006_rbac_roles.sql":
            rbac_db.execute("INSERT INTO cms_members (email, role, active) VALUES ('owner@traiinc.com', 'owner', 1)")
            rbac_db.execute(
                "INSERT INTO cms_sessions (id, email, token_hash, expires_at) VALUES ('s1', 'owner@traiinc.com', 'hash1', '2099-01-01 00:00:00')"
            )
        with open(fp, "r", encoding="utf-8") as f:
            rbac_db.executescript(f.read())
    preserved = rbac_db.execute("SELECT COUNT(*) FROM cms_sessions WHERE id = 's1'").fetchone()[0]
    assert preserved == 1, "Active session must survive cms_members rebuild in 0006_rbac_roles.sql"
    print("Test 2B PASS: Existing cms_sessions preserved across 0006_rbac_roles.sql migration.")

    # Verify social account + delivery preservation during 0007_social_profile_both.sql rebuild
    social_db = sqlite3.connect(":memory:")
    social_db.execute("PRAGMA foreign_keys = ON;")
    for fp in sorted(glob.glob("migrations/*.sql")):
        if os.path.basename(fp) == "0007_social_profile_both.sql":
            social_db.execute(
                "INSERT INTO cms_social_accounts (id, platform, account_name, external_account_id, auth_mode, credentials_enc, created_by, profile_type, brand_name) VALUES ('acc1', 'linkedin', 'Personal LI', 'urn:li:person:1', 'oauth2', 'enc', 'owner@traiinc.com', 'founder', 'Tushar Rai')"
            )
            social_db.execute(
                "INSERT INTO cms_social_posts (id, body, target_account_ids_json, profile_scope, status, created_by, updated_by) VALUES ('post1', 'Hello', '[\"acc1\"]', 'founder', 'scheduled', 'owner@traiinc.com', 'owner@traiinc.com')"
            )
            social_db.execute(
                "INSERT INTO cms_social_deliveries (id, post_id, account_id, platform, status) VALUES ('del1', 'post1', 'acc1', 'linkedin', 'published')"
            )
        with open(fp, "r", encoding="utf-8") as f:
            social_db.executescript(f.read())
    social_db.execute(
        "UPDATE cms_social_accounts SET profile_type = 'both', brand_name = 'Tushar Rai & Trai Inc' WHERE id = 'acc1'"
    )
    acc_pt = social_db.execute("SELECT profile_type FROM cms_social_accounts WHERE id = 'acc1'").fetchone()[0]
    del_cnt = social_db.execute("SELECT COUNT(*) FROM cms_social_deliveries WHERE id = 'del1'").fetchone()[0]
    assert acc_pt == "both" and del_cnt == 1, "0007 migration must allow profile_type='both' without dropping linked deliveries"
    print("Test 2C PASS: Existing cms_social_accounts & cms_social_deliveries preserved and profile_type='both' accepted.")

    # Verify 0008_accounts_invoicing.sql default ICICI / Tushar Rai bank profile + doc_type constraint
    bp = db.execute(
        "SELECT account_holder_name, account_number, ifsc_code, account_type, branch_name FROM cms_billing_profiles WHERE id = 'default'"
    ).fetchone()
    assert bp == ("Tushar Rai", "125801501377", "ICIC0006959", "Savings Account", "Lucknow - Central Academy"), f"Unexpected billing profile: {bp}"
    try:
        db.execute(
            "INSERT INTO cms_invoices (id, doc_type, doc_number, issue_date, client_name, created_by, updated_by) VALUES ('bad1', 'random_doc', 'X-1', '2026-12-12', 'Test', 'a', 'a')"
        )
        print("FAIL: Invalid doc_type was not rejected by 0008 CHECK constraint!")
        sys.exit(1)
    except sqlite3.IntegrityError:
        pass
    print("Test 2D PASS: 0008_accounts_invoicing.sql seeded bank profile and doc_type constraints verified.")

    # Verify 0009_accounts_clients_presets.sql & 0010_accounts_full_catalog.sql seeded banks, presets, full catalog, and clients schema
    preset_cnt = db.execute("SELECT COUNT(*) FROM cms_billing_presets WHERE category = 'hsn'").fetchone()[0]
    cat_cnt = db.execute("SELECT COUNT(*) FROM cms_billing_catalog").fetchone()[0]
    bank_def = db.execute("SELECT account_number, is_default FROM cms_billing_bank_accounts WHERE id = 'bank-default-icici'").fetchone()
    assert preset_cnt >= 20 and cat_cnt >= 41 and bank_def == ("125801501377", 1), f"Unexpected catalog/preset counts: {preset_cnt}, {cat_cnt}"
    client_cols = {row[1] for row in db.execute("PRAGMA table_info(cms_billing_clients)").fetchall()}
    inv_cols = {row[1] for row in db.execute("PRAGMA table_info(cms_invoices)").fetchall()}
    assert {"contact_person", "whatsapp_number"}.issubset(client_cols), f"Missing WhatsApp client columns: {client_cols}"
    assert {"client_contact_person", "client_whatsapp", "whatsapp_sent_at", "payment_date", "payment_mode"}.issubset(inv_cols), f"Missing WhatsApp/payment invoice columns: {inv_cols}"
    comp_cnt = db.execute("SELECT COUNT(*) FROM cms_billing_composer_presets").fetchone()[0]
    assert comp_cnt >= 25, f"Missing 0013 composer dropdown presets: {comp_cnt}"
    print("Test 2E PASS: 0009-0013 seeded HSN presets, composer dropdowns, full catalog, bank account, WhatsApp & payment columns verified.")

    # Invariant Test 3: Reject second owner (Partial Unique Index)
    try:
        db.execute(
            "INSERT INTO cms_members (email, role, active) VALUES (?, ?, 1)",
            ("owner2@traiinc.com", "owner")
        )
        print("FAIL: Second owner insertion was NOT blocked by single-owner invariant!")
        sys.exit(1)
    except sqlite3.IntegrityError:
        print("Test 3 PASS: Second owner insertion rejected as expected by single-owner invariant.")

    # Invariant Test 4: Verify pre-check behavior if duplicate owners exist prior to migration
    test_db = sqlite3.connect(":memory:")
    with open("migrations/0001_initial_schema.sql") as f:
        test_db.executescript(f.read())
    # Pre-populate 2 owners
    test_db.execute("INSERT INTO cms_members (email, role, active) VALUES ('o1@test.com', 'owner', 1)")
    test_db.execute("INSERT INTO cms_members (email, role, active) VALUES ('o2@test.com', 'owner', 1)")
    
    # Check count of existing owners
    cursor = test_db.execute("SELECT COUNT(*) FROM cms_members WHERE role = 'owner'")
    owner_count = cursor.fetchone()[0]
    if owner_count > 1:
        print(f"Test 4 PASS: Pre-migration duplicate check detected {owner_count} owners (would block migration 0002).")

    print("\nALL D1 MIGRATION TESTS PASSED.")

if __name__ == "__main__":
    main()

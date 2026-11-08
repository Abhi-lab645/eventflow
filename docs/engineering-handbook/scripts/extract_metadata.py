import os
import re
import json

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
HANDBOOK_DATA = os.path.join(REPO_ROOT, "docs/engineering-handbook/data")
os.makedirs(HANDBOOK_DATA, exist_ok=True)

# 1. API INVENTORY EXTRACTION
print("Extracting API endpoints across all modules...")
routes = []

modules_dir = os.path.join(REPO_ROOT, "apps/api/src/modules")
for root, dirs, files in os.walk(modules_dir):
    for file in sorted(files):
        if file.endswith(".routes.ts") or file.endswith(".router.ts"):
            file_path = os.path.join(root, file)
            rel_path = os.path.relpath(file_path, REPO_ROOT)
            module_name = os.path.basename(root)
            with open(file_path, "r", encoding="utf-8") as f:
                content = f.read()

            # Multiline regex for router.method( ... 'endpoint' ...
            # Handles whitespace and newlines between method( and the quote
            pattern = re.compile(
                r'(\w+)\.(get|post|put|delete|patch)\s*\(\s*[\'"`]([^\'"`]+)[\'"`]',
                re.DOTALL
            )
            
            for m in pattern.finditer(content):
                router_var = m.group(1)
                method = m.group(2).upper()
                endpoint = m.group(3)
                
                # Filter to router objects
                if any(k in router_var.lower() for k in ["router", "routes", "app"]):
                    # Find line number
                    line_no = content[:m.start()].count("\n") + 1
                    
                    # Context for auth and rbac
                    end_pos = min(len(content), m.end() + 500)
                    snippet = content[m.start():end_pos]
                    
                    is_authenticated = any(k in snippet for k in [
                        "IdentityResolver", "requireAuth", "authenticateSession", "SessionPrincipal", "requireUser"
                    ])
                    is_public = "public" in rel_path.lower() or "/public" in endpoint or endpoint == "/health"
                    
                    routes.append({
                        "id": f"API-{len(routes)+1:03d}",
                        "method": method,
                        "path": endpoint,
                        "router": router_var,
                        "module": module_name,
                        "sourceFile": rel_path,
                        "line": line_no,
                        "authenticated": is_authenticated and not is_public,
                        "description": f"Handler for {method} {endpoint} within {module_name}"
                    })

print(f"Total API endpoints found: {len(routes)}")
by_module = {}
for r in routes:
    m = r['module']
    by_module[m] = by_module.get(m, 0) + 1
for m, count in sorted(by_module.items()):
    print(f"  {m}: {count} endpoints")

with open(os.path.join(HANDBOOK_DATA, "api-inventory.json"), "w", encoding="utf-8") as f:
    json.dump(routes, f, indent=2)

# 2. TEST INVENTORY EXTRACTION
print("\nExtracting test inventory...")
test_suites = []
total_test_count = 0

for root, dirs, files in os.walk(REPO_ROOT):
    if any(ignore in root for ignore in ["node_modules", ".next", "dist", "build", ".git", "graphify-out"]):
        continue
    for file in sorted(files):
        if file.endswith(".test.ts") or file.endswith(".test.tsx") or file.endswith(".spec.ts"):
            file_path = os.path.join(root, file)
            rel_path = os.path.relpath(file_path, REPO_ROOT)
            with open(file_path, "r", encoding="utf-8") as f:
                content = f.read()
            
            describes = re.findall(r'describe\s*\(\s*[\'"`]([^\'"`]+)[\'"`]', content)
            tests = re.findall(r'(?:test|it)\s*\(\s*[\'"`]([^\'"`]+)[\'"`]', content)
            
            package_name = "root"
            if "apps/api" in rel_path: package_name = "@eventflow/api"
            elif "apps/web" in rel_path: package_name = "@eventflow/web"
            elif "packages/db" in rel_path: package_name = "@eventflow/db"
            elif "packages/shared" in rel_path: package_name = "@eventflow/shared"
            
            test_suites.append({
                "file": rel_path,
                "package": package_name,
                "describes": describes,
                "testCount": len(tests),
                "tests": tests
            })
            total_test_count += len(tests)

print(f"Total test suites: {len(test_suites)}, Total tests: {total_test_count}")
with open(os.path.join(HANDBOOK_DATA, "test-inventory.json"), "w", encoding="utf-8") as f:
    json.dump({
        "summary": {
            "totalSuites": len(test_suites),
            "totalTests": total_test_count
        },
        "suites": test_suites
    }, f, indent=2)

# 3. SCHEMA INVENTORY
schema_src = os.path.join(REPO_ROOT, "graphify-out/schema-index.json")
if os.path.exists(schema_src):
    with open(schema_src, "r", encoding="utf-8") as f:
        schema_data = json.load(f)
    print(f"\nSchema index: {len(schema_data.get('models', []))} models, {len(schema_data.get('enums', []))} enums")
    with open(os.path.join(HANDBOOK_DATA, "schema-inventory.json"), "w", encoding="utf-8") as f:
        json.dump(schema_data, f, indent=2)

# 4. RLS POLICIES EXTRACTION FROM MIGRATIONS
print("\nExtracting RLS policies from SQL migrations...")
rls_policies = []
migrations_dir = os.path.join(REPO_ROOT, "packages/db/prisma/migrations")
for root, dirs, files in os.walk(migrations_dir):
    for file in sorted(files):
        if file.endswith(".sql"):
            file_path = os.path.join(root, file)
            rel_path = os.path.relpath(file_path, REPO_ROOT)
            migration_name = os.path.basename(root)
            with open(file_path, "r", encoding="utf-8") as f:
                sql_content = f.read()
            
            # Find CREATE POLICY statements
            policy_matches = re.finditer(
                r'CREATE\s+POLICY\s+["\']?([^"\'\s]+)["\']?\s+ON\s+["\']?([^"\'\s]+)["\']?\s+(?:AS\s+\w+\s+)?FOR\s+(\w+)\s+(?:TO\s+([^;\n]+)\s+)?USING\s*\(([^;]+)\)(?:\s+WITH\s+CHECK\s*\(([^;]+)\))?',
                sql_content,
                re.IGNORECASE
            )
            for pm in policy_matches:
                policy_name = pm.group(1)
                table_name = pm.group(2)
                command = pm.group(3).upper()
                roles = pm.group(4).strip() if pm.group(4) else "PUBLIC"
                using_expr = pm.group(5).strip() if pm.group(5) else ""
                check_expr = pm.group(6).strip() if pm.group(6) else ""
                
                rls_policies.append({
                    "migration": migration_name,
                    "policyName": policy_name,
                    "tableName": table_name,
                    "command": command,
                    "roles": roles,
                    "usingExpression": using_expr[:100],
                    "checkExpression": check_expr[:100] if check_expr else None,
                    "sourceFile": rel_path
                })

print(f"Total RLS policies extracted from migrations: {len(rls_policies)}")
with open(os.path.join(HANDBOOK_DATA, "rls-policy-matrix.json"), "w", encoding="utf-8") as f:
    json.dump(rls_policies, f, indent=2)

print("\nAll metadata successfully written to data/!")

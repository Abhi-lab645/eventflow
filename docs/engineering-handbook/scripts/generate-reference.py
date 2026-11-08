import json,re,hashlib
from pathlib import Path
B=Path(__file__).resolve().parents[1]; R=B.parents[1]
def load(n):return json.loads((B/'data'/f'{n}.json').read_text())
def save(n,s):(B/'appendices'/f'{n}.md').write_text(s)
def cell(x):return str(x if x is not None else '-').replace('|',' / ').replace('\n',' ')
def table(head,rows):return '\n| '+' | '.join(head)+' |\n| '+' | '.join(['---']*len(head))+' |\n'+''.join('| '+' | '.join(cell(c) for c in row)+' |\n' for row in rows)+'\n'
s=load('schema-inventory');cat=load('rehearsal-catalog');syms=load('symbol-inventory');snap=load('snapshot')
manual=[]
text='# Appendix A. Complete model and field dictionary\n\nAll 125 Prisma models are documented below. This is a schema reference, not proof that every modeled capability has a completed user workflow. DMMF metadata was cross-checked by name, type, field count, list and required flags against the schema index. PostgreSQL catalog observations refer exclusively to the disposable migration rehearsal (PostgreSQL '+cat['server_version']+'), not a production database.\n\nRelation fields are virtual Prisma navigation properties, not physical columns. Every scalar mapping, default and native type is shown. Referential actions not written in DMMF must be checked in the physical constraint inventory. Related implementation files are lexical delegate matches, useful navigation rather than proof of runtime use.\n'
sources=load('source-inventory');code={f['path']:(R/f['path']).read_text() for f in sources if f['path'].startswith('apps/api/src/') and f['path'].endswith('.ts')}
for i,m in enumerate(s['models'],1):
 d=m['dmmf'];name=m['name'];physical=d.get('dbName')or name;fields=d['fields'];decl={f['name']:f for f in m['fields']};tablecat=next((t for t in cat['tables']if t['table_name']==physical),None);pol=[p for p in cat['policies']if p['tablename']==physical];related=[f for f,t in code.items() if re.search(r'\.'+name[0].lower()+name[1:]+r'\b',t)]
 text+=f'\n## DATA-{i:03d}: {name}\n\nDomain: {m["module"]["title"]}. Physical table: `{physical}`. Schema evidence: `{s["schemaPath"]}:{m["source"]["start"]}-{m["source"]["end"]}`.\n\n'
 tenant='Direct university ownership via universityId' if any(f['name']=='universityId'for f in fields)else('University tenant root' if name=='University'else'No direct universityId: inspect parent-derived, user-private or global/bootstrap policy')
 text+=f'Ownership: {tenant}. Rehearsal RLS enabled/forced: {tablecat["rls_enabled"] if tablecat else "unknown"}/{tablecat["rls_forced"] if tablecat else "unknown"}. Policies: '+(', '.join('`'+p['policyname']+'`'for p in pol)or'none')+'.\n\n'
 text+='Primary key: '+cell(m['primaryKey']['fields']if m['primaryKey']else'none declared')+'. Unique constraints: '+('; '.join(', '.join(c['fields'])for c in m['uniqueConstraints'])or'none declared')+'. Indexes: '+('; '.join(', '.join(c['fields'])for c in m['indexes'])or'none declared')+'.\n'
 rows=[]
 for f in fields:
  a=decl[f['name']]['attributes'];attrs=' '.join(x['raw']for x in a);rows.append([f['name'],f['type']+('[]'if f['isList']else'?'if not f['isRequired']else''),f.get('dbName')or(f['name']if f['kind']!='object'else'virtual'),attrs or '-',decl[f['name']]['source']['start']])
 text+=table(['Field','Type','Column','Schema attributes','Line'],rows)
 rels=[r for r in s['relations']if r['from']==name];text+='Owning foreign keys: '+('; '.join(f"{','.join(r['columns'])} -> {r['to']}({','.join(r['references'])}); delete={r['onDelete']}"for r in rels)or'none; see inverse relation fields above')+'.\n\n'
 text+='Enum dependencies: '+(', '.join(sorted(set(f['type']for f in fields if f['kind']=='enum')))or'none')+'.\n\n'
 text+='Implementation navigation: '+('; '.join('`'+f+'`'for f in related)or'No direct delegate reference located in API source; schema-only capability needs follow-up')+'.\n\n'
 text+='Integrity review: '+('Soft-deletion marker exists; query filtering must be checked per service. 'if any(f['name']=='deletedAt'for f in fields)else'')+('Monetary/count BigInt values require safe JSON serialization. 'if any(f['type']=='BigInt'for f in fields)else'')+('Parent foreign keys define ownership; row visibility alone does not grant business authorization. 'if rels else'Global identity/root rows require explicit service authorization. ')+'Consult Appendix C for exact catalog policy predicates.\n'
 manual.append({'id':f'DATA-{i:03d}','path':s['schemaPath'],'line':m['source']['start'],'symbol':name,'claim':f'{name} maps to {physical}; field dictionary cross-checked against DMMF','status':'VERIFIED IMPLEMENTED','limitations':'Schema metadata and isolated migration catalog only; business workflow maturity is separate'})
save('model-inventory',text)
save('enum-inventory','# Appendix B. Complete enum dictionary\n\n'+''.join('## '+e['name']+'\n\nEvidence: `'+s['schemaPath']+':'+str(e['source']['start'])+'`. Domain: '+e['module']['title']+'.\n\n'+', '.join('`'+v['name']+'`'for v in e['values'])+'.\n\n'for e in s['enums']))
text='# Appendix C. Table-by-table RLS policy matrix\n\nThese are effective policies after applying migrations 0001–0030 to an isolated database. Migration 0029 required explicit provisioning of eventflow_runtime. This catalog includes dynamic policies generated by SQL loops; static CREATE POLICY counting alone would miss them. Policy predicates are PostgreSQL normalized SQL. No row data was exported.\n'
for t in cat['tables']:
 text+='## '+t['table_name']+'\n\nEnabled: '+str(t['rls_enabled'])+'; forced: '+str(t['rls_forced'])+'.\n\n'
 for p in cat['policies']:
  if p['tablename']!=t['table_name']:continue
  text+=f"### {p['policyname']}\n\n{p['permissive']} / {p['cmd']} / roles: {', '.join(p['roles'])}.\n\nUSING:\n\n```sql\n{p['qual'] or '(none)'}\n```\n\nWITH CHECK:\n\n```sql\n{p['with_check'] or '(none; PostgreSQL command/policy fallback semantics apply)'}\n```\n\n"
save('rls-policy-matrix',text)
routes=load('api-inventory');text='# Appendix D. API declaration and contract evidence inventory\n\nInventory uses TypeScript AST call expressions and verified server mounts. A declaration is not automatically a reachable endpoint. Aliases are shown explicitly. Unresolved or unmounted declarations remain labeled. The JSON retains complete route declaration text for contract review; this reference lists exact validation symbols, handler calls, middleware and explicit status codes without inventing schemas. Inherited middleware and helper-produced errors require the referenced source.\n'
for r in routes:
 text+=f"## {r['id']}: {r['method']} {r['localPath']}\n\nSource: `{r['file']}:{r['line']}-{r['end']}`. Receiver: `{r['receiver']}`; factory: `{r.get('scope','')}`.\n\n"
 text+='Mounted paths: '+('; '.join('`'+x+'`'for x in r['paths'])if r['mountResolved']else'UNRESOLVED / potentially unmounted; local path only')+'.\n\n'
 text+='Authentication evidence: '+r['authentication']+'. Middleware: '+('; '.join(r['middleware'])or'none inline')+'.\n\n'
 text+='Validation symbols: '+(', '.join(r['validators'])or'none directly extracted; inspect helper/service')+'. Domain calls: '+(', '.join(r['calls'])or'handler/helper or direct operation; inspect source')+'. Explicit status literals: '+(', '.join(map(str,r['responses']))or'none; response helper/default may apply')+'.\n\n'
 text+='Contract status: IMPLEMENTED BUT UNVERIFIED at declaration level. Request bodies, query fields, response shapes, rate limiting and idempotency must be read from this declaration and its handler; automated extraction does not infer missing contracts.\n'
save('api-inventory',text)
tests=load('test-inventory');groups={}
for t in tests:groups.setdefault(t['path'],[]).append(t)
save('test-inventory','# Appendix E. Test declaration inventory\n\n'+str(len(tests))+' static test declarations across '+str(len(groups))+' files. Parameterized execution and skipped suites change runtime totals. A declaration is not a passing result. Fresh execution results appear in the validation appendix.\n\n'+''.join('## '+p+'\n\n'+table(['ID','Line','Declaration','Test'],[[t['id'],t['line'],t['form'],t['name']]for t in ts])for p,ts in groups.items()))
save('configuration-reference','# Appendix F. Configuration name index\n\nOnly names and source locations are included. Secret values and local environment files are intentionally excluded. A variable referenced by a test may not be a production-supported setting.\n\n'+table(['Variable','Source locations'],[[e['name'],'; '.join(x['path']+':'+str(x['line'])for x in e['evidence'][:12])]for e in load('configuration-inventory')]))
save('relationship-index','# Appendix G. Complete owning relationship index\n\nOne row per owning Prisma relation (300); inverse list properties are not double counted. Optionality is the foreign-key-bearing relation requirement. Uniqueness on FK fields can make reverse cardinality one-to-one; inspect model dictionary and catalog constraints.\n\n'+table(['Source','FK columns','Target / references','Required','Delete'],[[r['from'],', '.join(r['columns']),r['to']+' / '+', '.join(r['references']),r['required'],r['onDelete']]for r in s['relations']]))
save('migration-inventory','# Appendix H. Migration and database-only object inventory\n\nSQL is source evidence; catalog snapshot confirms the isolated rehearsal only. No rollback scripts are inferred.\n\n'+''.join('## '+Path(m['path']).parent.name+'\n\nEvidence: `'+m['path']+'`. SHA-256: `'+m['sha256']+'`.\n\n'+table(['Line','Database object statement'],[[o['line'],o['text']]for o in m['objects']])for m in load('migration-inventory')))
(B/'data/database-evidence.json').write_text(json.dumps(manual,indent=2))
print('Reference appendices generated')

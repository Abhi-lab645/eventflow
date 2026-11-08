import subprocess,os,json,time
from pathlib import Path
base=Path(__file__).resolve().parents[1]; root=base.parents[1]
env=os.environ.copy();env.update(DATABASE_URL='postgresql://handbook_test@127.0.0.1:55439/eventflow_handbook',MIGRATION_DATABASE_URL='postgresql://handbook_test@127.0.0.1:55439/eventflow_handbook',EVENTFLOW_ALLOW_ADMIN_TEST_CLIENT='true',VITEST='true',NODE_ENV='test')
results=[]
for pkg,task in [('api','typecheck'),('api','test'),('web','typecheck'),('web','test')]:
 cmd=['pnpm','--filter','@eventflow/'+pkg,task];start=time.time();log=base/'output/qa'/f'{pkg}-{task}.log'
 with log.open('w') as f:
  p=subprocess.run(cmd,cwd=root,env=env,stdout=f,stderr=subprocess.STDOUT)
 text=log.read_text();summary=[x for x in text.splitlines() if any(s in x for s in ['Test Files','Tests ','Duration','error TS'])]
 results.append(dict(command=' '.join(cmd),exitCode=p.returncode,seconds=round(time.time()-start,2),summary=summary,environment='isolated PostgreSQL 127.0.0.1:55439; admin test client; restricted suites may skip',log=str(log.relative_to(base))))
 (base/'data/validation-results.json').write_text(json.dumps(results,indent=2));print(pkg,task,p.returncode,summary,flush=True)

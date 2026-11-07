// Documentation-only static extraction. Never opens a database connection.
const fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process');
const root=path.resolve(__dirname,'../../..'),base=path.resolve(__dirname,'..');process.chdir(root);
const {createRequire}=require('module'),dbRequire=createRequire(root+'/packages/db/package.json');
const ts=require('typescript'),{Prisma}=dbRequire('@prisma/client');
const write=(n,x)=>fs.writeFileSync(base+'/data/'+n+'.json',JSON.stringify(x,null,2)+'\n');
const files=cp.execFileSync('git',['ls-files'],{encoding:'utf8'}).trim().split('\n');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const index=JSON.parse(fs.readFileSync('graphify-out/schema-index.json','utf8'));
if(index.schemaSha256!==hash(fs.readFileSync(index.schemaPath)))throw Error('Stale schema index; use repository generator once');
const dm=Prisma.dmmf.datamodel;
const models=index.models.map(m=>{const d=dm.models.find(x=>x.name===m.name);if(!d||d.fields.length!==m.fields.length)throw Error('DMMF mismatch '+m.name); for(const f of m.fields){const df=d.fields.find(x=>x.name===f.name);if(!df||df.type!==f.baseType||df.isList!==f.isList||df.isRequired===f.isOptional&&!f.isList)throw Error('field mismatch '+m.name+'.'+f.name)}return {...m,dmmf:d}});
if(models.length!==dm.models.length||index.enums.length!==dm.enums.length)throw Error('Schema coverage mismatch');
const sources=[],routes=[],mounts=[],symbols=[],tests=[],imports=[],todos=[],envs=new Map();
for(const f of files){if(!/\.(ts|tsx|js|mjs|json|sql|md|yml|yaml|css|toml)$/.test(f)||f.startsWith('graphify-out/')||f.includes('/.codex/')||f.endsWith('pnpm-lock.yaml'))continue;
 const txt=fs.readFileSync(f,'utf8');sources.push({path:f,sha256:hash(txt),lines:txt.split('\n').length,inspection:'automated inventory; focused manual inspection recorded separately'});
 if(!/\.[cm]?[jt]sx?$/.test(f))continue;
 const sf=ts.createSourceFile(f,txt,ts.ScriptTarget.Latest,true,f.endsWith('tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 const pos=n=>sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1;
 function visit(n){
 if(ts.isImportDeclaration(n))imports.push({path:f,line:pos(n),module:n.moduleSpecifier.text});
 if((ts.isClassDeclaration(n)||ts.isFunctionDeclaration(n)||ts.isInterfaceDeclaration(n)||ts.isTypeAliasDeclaration(n)||ts.isMethodDeclaration(n))&&n.name)symbols.push({path:f,line:pos(n),end:sf.getLineAndCharacterOfPosition(n.end).line+1,name:n.name.getText(sf),kind:ts.SyntaxKind[n.kind]});
 if(ts.isCallExpression(n)){
 const expr=n.expression,et=expr.getText(sf),a=n.arguments;
 if(ts.isPropertyAccessExpression(expr)&&a.length&&ts.isStringLiteralLike(a[0])){
 const method=expr.name.text,receiver=expr.expression.getText(sf),local=a[0].text; let parent=n,scope='';while(parent){if(ts.isFunctionDeclaration(parent)&&parent.name){scope=parent.name.text;break;}parent=parent.parent;}
 if(f.startsWith('apps/api/src/')&&['get','post','put','patch','delete','options','head','all'].includes(method)&&/router|app/i.test(receiver)){
 const body=n.getText(sf); routes.push({id:'API-'+String(routes.length+1).padStart(3,'0'),method:method.toUpperCase(),localPath:local,receiver,scope,file:f,line:pos(n),end:sf.getLineAndCharacterOfPosition(n.end).line+1,middleware:a.slice(1,-1).map(x=>x.getText(sf)),authentication:/authMiddleware|requireAuth|resolvePrincipal/.test(body)?'explicit auth middleware or resolver':'inspect enclosing middleware; not inferred public',validators:[...body.matchAll(/([\w.]+)\.(?:parse|safeParse)\(/g)].map(x=>x[1]),calls:[...new Set([...body.matchAll(/\b([A-Z]\w*(?:Service|Resolver))\.(\w+)\(/g)].map(x=>x[1]+'.'+x[2]))],responses:[...new Set([...body.matchAll(/\.status\((\d+)\)/g)].map(x=>Number(x[1])))],body:body,tests:[]});
 }
 if(method==='use')mounts.push({path:local,args:a.slice(1).map(x=>x.getText(sf)),file:f,line:pos(n)});
 }
 if(/^(it|test)(\.|$)/.test(et)&&a[0]&&ts.isStringLiteralLike(a[0]))tests.push({id:'TEST-'+String(tests.length+1).padStart(4,'0'),path:f,line:pos(n),name:a[0].text,form:et,status:'declared test; execution is separate'});
 }
 ts.forEachChild(n,visit);
 }visit(sf);
 for(const [i,l]of txt.split('\n').entries()){if(/TODO|FIXME|not implemented/i.test(l))todos.push({path:f,line:i+1,text:l.trim().slice(0,300)});for(const m of l.matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)){if(!envs.has(m[1]))envs.set(m[1],[]);envs.get(m[1]).push({path:f,line:i+1});}}
}
for(const r of routes){const aliases={createAuthRoutes:'authRoutes',createDashboardRoutes:'dashboardRouter',createNotificationStreamRouter:'notificationStreamRouter',createConversationRouter:'conversationRouter',createConfirmationRouter:'confirmationRouter'};const mount=mounts.filter(m=>m.file==='apps/api/src/server.ts'&&m.args.includes(aliases[r.scope]||r.receiver)); r.paths=mount.length?mount.map(m=>m.path.replace(/\/$/,'')+(r.localPath==='/'?'':r.localPath)):[r.localPath];r.mountEvidence=mount;r.mountResolved=mount.length>0||/^(app|application)$/.test(r.receiver);r.status='IMPLEMENTED BUT UNVERIFIED';}
const migrations=files.filter(f=>/prisma\/migrations\/.*\.sql$/.test(f)).map(f=>{const txt=fs.readFileSync(f,'utf8');return {path:f,sha256:hash(txt),lines:txt.split('\n').length,policyStatements:[...txt.matchAll(/CREATE\s+POLICY\s+([^\s]+)\s+ON\s+(?:public\.)?([^\s]+)([\s\S]*?);/gi)].map(m=>({name:m[1],table:m[2],statement:m[0],line:txt.slice(0,m.index).split('\n').length,dynamic:m[2].includes('%')})),objects:txt.split('\n').map((text,i)=>({line:i+1,text:text.trim()})).filter(x=>/CREATE (?:OR REPLACE )?(?:FUNCTION|ROLE|(?:UNIQUE )?INDEX|TABLE|EXTENSION)|SECURITY DEFINER|ENABLE ROW LEVEL SECURITY|FORCE ROW LEVEL SECURITY|EXCLUDE USING|GRANT |REVOKE /.test(x.text))}});
const packages=files.filter(f=>f.endsWith('package.json')).map(f=>({path:f,...JSON.parse(fs.readFileSync(f))}));
const schema={...index,models,metadataSource:'Prisma generated DMMF cross-checked against current schema index; no live database claim',provider:'postgresql',relations:models.flatMap(m=>m.dmmf.fields.filter(f=>f.kind==='object'&&f.relationFromFields?.length).map(f=>({from:m.name,to:f.type,field:f.name,columns:f.relationFromFields,references:f.relationToFields,required:f.isRequired,onDelete:f.relationOnDelete||'Prisma implicit default; inspect migration',onUpdate:f.relationOnUpdate||'Prisma implicit default; inspect migration'})))};
write('schema-inventory',schema);write('source-inventory',sources);write('api-inventory',routes);write('symbol-inventory',symbols);write('test-inventory',tests);write('migration-inventory',migrations);write('dependency-inventory',packages);write('configuration-inventory',[...envs].map(([name,evidence])=>({name,evidence})));write('architecture-inventory',{imports,mounts,todos,pages:files.filter(f=>/apps\/web\/src\/app\/.*page.tsx$/.test(f))});
write('snapshot',{sha:cp.execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),date:'2026-11-21',version:'1.0.0',schemaSha256:index.schemaSha256,counts:{models:models.length,enums:index.enums.length,fields:models.reduce((s,m)=>s+m.fields.length,0),relations:schema.relations.length,routeDeclarations:routes.length,testDeclarations:tests.length,testFiles:new Set(tests.map(t=>t.path)).size,sourceFiles:sources.length,migrations:migrations.length}});
console.log(JSON.stringify(JSON.parse(fs.readFileSync(base+'/data/snapshot.json')).counts));

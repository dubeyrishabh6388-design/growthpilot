// Provision only an empty private schema in the dedicated free project.
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();
const org = process.env.REEL_ORG_ID;
const id = process.env.REEL_OWNER_ID;
async function init() {
  if(new URL(process.env.DATABASE_URL).searchParams.get('schema')!=='growthpilot')
    throw Error('Private schema required');
  const [schema]=await db.$queryRawUnsafe("SELECT to_regnamespace('growthpilot') IS NOT NULL AS present");
  if(!schema.present){
    await db.$disconnect();
    require('node:child_process').execFileSync('./node_modules/.bin/prisma',
      ['db','push','--skip-generate'],{stdio:'inherit'});
  }
  await db.$executeRawUnsafe('REVOKE ALL ON SCHEMA growthpilot FROM anon, authenticated, PUBLIC');
  await db.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS pg_cron');
  const [scheduler]=await db.$queryRawUnsafe("SELECT EXISTS(SELECT 1 FROM cron.job WHERE jobname='growthpilot-dry-run' AND active) AS running");
  if(!scheduler.running){
    const fs=require('node:fs');
    const fn=fs.readFileSync('simulations.sql','utf8');
    const boundary=fn.indexOf('REVOKE ALL');
    if(boundary<0)throw Error('Invalid simulation function');
    await db.$transaction(async tx=>{
      await tx.$executeRawUnsafe(fn.slice(0,boundary));
      await tx.$executeRawUnsafe(fn.slice(boundary));
      await tx.$queryRawUnsafe(fs.readFileSync('schedule.sql','utf8'));
    });
  }
  console.log('GrowthPilot private schema and dry-run scheduler ready');
  const password=process.env.GP_OWNER_PASSWORD;
  if(password.length<24 || Buffer.byteLength(password)>72) throw Error('Invalid bootstrap secret');
  if(await db.membership.findFirst({where:{organizationId:org,userId:id}})) return;
  const passwordHash=await require('bcryptjs').hash(password,12);
  await db.organization.create({data:{
    id:org,slug:org,name:'Trycorane',timezone:'Asia/Kolkata',
    memberships:{create:{role:'ORG_ADMIN',user:{create:{
      id,email:'owner@trycorane.invalid',name:'Trycorane Owner',passwordHash
    }}}}
  }});
}
init().catch(err=>{console.error('Private workspace setup failed',err.code,err.meta?.code);process.exitCode=1;})
  .finally(()=>db.$disconnect());

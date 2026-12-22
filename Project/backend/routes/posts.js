const express = require('express');
const prisma = require('../lib/prisma');
const optionalAuthenticate = require('../middleware/optionalAuth');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { normalizeSkillTargets, saveSkillTargets } = require('../lib/content_targets');

const router = express.Router();
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function isValidLevel(level) { return Number.isInteger(level) && level >= 1 && level <= 8; }

function slugify(value) { return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,240)||'bai-viet'; }
async function uniquePostSlug(title, excludeId) { const base=slugify(title); let candidate=base,suffix=2; while(true){const existing=await prisma.post.findUnique({where:{slug:candidate},select:{id:true}});if(!existing||(excludeId&&existing.id===excludeId))return candidate;candidate=`${base}-${suffix++}`;} }
function flattenPost(post){return post?{...post,tags:(post.tags||[]).map(item=>item.tag).filter(Boolean)}:post;}

router.get('/', optionalAuthenticate, async (req,res,next)=>{
  try { const limit=Math.min(100,Math.max(1,Number(req.query.limit||20)));const offset=Math.max(0,Number(req.query.offset||0));const includeCourse=req.query.includeCourse==='true'&&req.user?.role==='admin';const rows=await prisma.post.findMany({where:includeCourse?{}:{visibility:{not:'course'}},take:limit,skip:offset,orderBy:{createdAt:'desc'},include:{tags:{include:{tag:true}},skillTargets:{include:{skill:{select:{id:true,name:true,parentId:true}}}},...(includeCourse?{course:{select:{id:true,title:true}},steps:{select:{course:{select:{id:true,title:true}}}}}:{})}});res.json({success:true,data:rows.map(flattenPost),pagination:{limit,offset}}); }
  catch(error){next(error)}
});

router.get('/:id', optionalAuthenticate, async (req,res,next)=>{
  try { const identifier=req.params.id; const include={tags:{include:{tag:true}},skillTargets:{include:{skill:{select:{id:true,name:true,parentId:true}}}}}; const post=UUID_RE.test(identifier)?await prisma.post.findUnique({where:{id:identifier},include}):await prisma.post.findUnique({where:{slug:identifier},include});if(!post)return res.status(404).json({success:false,message:'Record not found'});
    if(post.visibility==='course'||post.courseId){
      const step=await prisma.courseStep.findFirst({where:{courseId:post.courseId,postId:post.id},include:{course:true}});
      if(!step) return res.status(403).json({success:false,message:'Post is not available through a course'});
      if(step.course.status!=='published'&&req.user?.role!=='admin')return res.status(403).json({success:false,message:'Course is not published'});
      if(step.course.accessMode==='sequential'&&req.user?.sub){
        const items=await prisma.courseStep.findMany({where:{courseId:step.courseId},orderBy:{stepNumber:'asc'}});
        const completed=await prisma.userStepProgress.findMany({where:{userId:req.user.sub,courseStep:{courseId:step.courseId},status:'completed'}});
        const done=new Set(completed.map(row=>row.courseStepId));
        for(const candidate of items){if(candidate.id===step.id)break;if(!done.has(candidate.id))return res.status(403).json({success:false,message:'This post is locked'});}
      } else if(step.course.accessMode==='sequential'&&!req.user?.sub){return res.status(401).json({success:false,message:'Authentication required for sequential course'});}
      const context={courseId:step.courseId,courseTitle:step.course.title,sectionId:step.sectionId,stepId:step.id};
      const siblings=await prisma.courseStep.findMany({where:{courseId:step.courseId},orderBy:{stepNumber:'asc'},select:{id:true,stepType:true,postId:true,testId:true,stepNumber:true}});
      const index=siblings.findIndex(item=>item.id===step.id);
      return res.json({success:true,data:{...flattenPost(post),courseContext:{...context,previousItem:index>0?siblings[index-1]:null,nextItem:index<siblings.length-1?siblings[index+1]:null}}});
    }
    res.json({success:true,data:flattenPost(post)});
  } catch(error){next(error)}
});

router.post('/',authenticate,requireAdmin,async(req,res,next)=>{
 try {
   const body = req.body || {};
   if (!body.title?.trim() || !body.content?.trim()) return res.status(400).json({ success: false, message: 'Title and content are required' });
   if (body.level !== undefined && !isValidLevel(body.level)) return res.status(400).json({ success: false, message: 'level must be an integer from 1 to 8' });
   const skillTargets = normalizeSkillTargets(body.skillTargets, body.level || 1);
   const post = await prisma.$transaction(async tx => {
     const slug = await uniquePostSlug(body.title.trim());
     const created = await tx.post.create({ data: {
       title: body.title.trim(), slug, content: body.content, imageUrl: body.imageUrl || undefined,
       level: body.level || 1, authorId: body.authorId || req.user.sub,
       visibility: ['standalone', 'series', 'course'].includes(body.visibility) ? body.visibility : 'standalone',
       courseId: body.visibility === 'course' ? body.courseId || null : null,
     } });
     await saveSkillTargets(tx, 'postSkillTarget', 'post', created.id, skillTargets);
     if (Array.isArray(body.tagNames)) {
       await tx.postTag.deleteMany({ where: { postId: created.id } });
       for (const name of [...new Set(body.tagNames.map(String).map(value => value.trim()).filter(Boolean))].slice(0, 10)) {
         let tag = await tx.tag.findFirst({ where: { name } });
         if (!tag) tag = await tx.tag.create({ data: { name: name.slice(0, 50), slug: `${slugify(name).slice(0, 45)}-${Date.now().toString().slice(-4)}` } });
         await tx.postTag.create({ data: { postId: created.id, tagId: tag.id } });
       }
     }
     return created;
   });
   res.status(201).json({ success: true, data: post });
 } catch (error) { next(error); }
});

router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const existing = await prisma.post.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Record not found' });
    const body = req.body || {};
    if (body.level !== undefined && !isValidLevel(body.level)) {
      return res.status(400).json({ success: false, message: 'level must be an integer from 1 to 8' });
    }
    const skillTargets = normalizeSkillTargets(body.skillTargets, body.level || existing.level);
    const title = body.title?.trim() || existing.title;
    const slug = title !== existing.title ? await uniquePostSlug(title, existing.id) : existing.slug;
    const visibility = body.visibility && ['standalone', 'series', 'course'].includes(body.visibility) ? body.visibility : existing.visibility;
    const updated = await prisma.post.update({
      where: { id: existing.id },
      data: {
        title, slug, content: body.content ?? existing.content,
        imageUrl: body.imageUrl === undefined ? existing.imageUrl : body.imageUrl,
        level: body.level ?? existing.level,
        authorId: body.authorId === undefined ? existing.authorId : body.authorId,
        visibility,
        courseId: visibility === 'course' ? (body.courseId || existing.courseId) : null,
      },
    });
    await prisma.$transaction(tx => saveSkillTargets(tx, 'postSkillTarget', 'post', updated.id, skillTargets));
    if (Array.isArray(body.tagNames)) {
      await prisma.postTag.deleteMany({ where: { postId: updated.id } });
      for (const name of [...new Set(body.tagNames.map(String).map(value => value.trim()).filter(Boolean))].slice(0, 10)) {
        let tag = await prisma.tag.findFirst({ where: { name } });
        if (!tag) tag = await prisma.tag.create({ data: { name: name.slice(0, 50), slug: `${slugify(name).slice(0, 45)}-${Date.now().toString().slice(-4)}` } });
        await prisma.postTag.create({ data: { postId: updated.id, tagId: tag.id } });
      }
    }
    res.json({ success: true, data: updated });
  } catch (error) { next(error); }
});

router.patch('/:id',authenticate,requireAdmin,(req,res,next)=>{req.method='PUT';router.handle(req,res,next);});
router.delete('/:id',authenticate,requireAdmin,async(req,res,next)=>{try{const deleted=await prisma.post.delete({where:{id:req.params.id}});res.json({success:true,data:deleted});}catch(error){next(error)}});
module.exports=router;
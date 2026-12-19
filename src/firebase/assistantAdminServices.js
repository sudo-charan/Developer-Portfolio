import { collection,doc,getDoc,writeBatch,serverTimestamp } from '@firebase/firestore'
import { db,auth } from './config'
import { requireWorkspaceAdmin } from './adminWorkspace'
import { validateKnowledge,safeHttps } from '../domain/assistantConfig'
import { invalidatePublicCache } from '../hooks/publicCache'

export async function getAssistantAdminKnowledge(){
  await requireWorkspaceAdmin()
  const [draft,published,settings]=await Promise.all([getDoc(doc(db,'assistantKnowledge','draft')),getDoc(doc(db,'assistantKnowledge','public')),getDoc(doc(db,'settings','general'))])
  return {draft:draft.exists()?draft.data():null,published:published.exists()?published.data():null,resumeUrl:safeHttps(settings.data()?.resumeUrl)}
}
export async function saveAssistantKnowledge(value,{publish=false}={}){
  await requireWorkspaceAdmin()
  const data=validateKnowledge(value)
  const settings=await getDoc(doc(db,'settings','general'))
  const resumeUrl=safeHttps(settings.data()?.resumeUrl)
  if(publish&&data.resumeSummary&&!resumeUrl)throw new Error('Set a current HTTPS resume URL in Settings before publishing a resume summary.')
  const batch=writeBatch(db)
  batch.set(doc(db,'assistantKnowledge','draft'),{...data,resumeUrl,published:false,updatedAt:serverTimestamp()})
  if(publish)batch.set(doc(db,'assistantKnowledge','public'),{...data,resumeUrl,published:true,updatedAt:serverTimestamp()})
  batch.set(doc(collection(db,'adminActivity')),{action:publish?'published':'updated',collection:'assistantKnowledge',entityId:publish?'public':'draft',label:publish?'Published AI knowledge':'Saved private AI knowledge draft',actor:auth.currentUser.email||'admin',createdAt:serverTimestamp()})
  await batch.commit()
  invalidatePublicCache()
}
export async function unpublishAssistantKnowledge(){
  await requireWorkspaceAdmin()
  const batch=writeBatch(db)
  batch.delete(doc(db,'assistantKnowledge','public'))
  batch.set(doc(collection(db,'adminActivity')),{action:'unpublished',collection:'assistantKnowledge',entityId:'public',label:'Unpublished AI knowledge',actor:auth.currentUser.email||'admin',createdAt:serverTimestamp()})
  await batch.commit()
  invalidatePublicCache()
}

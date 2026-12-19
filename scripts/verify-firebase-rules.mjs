import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { doc, setDoc, getDoc, getDocs, collection, serverTimestamp, deleteDoc } from '@firebase/firestore'
import { ref, uploadBytes, getBytes, deleteObject } from '@firebase/storage'

const projectId = 'demo-portfolio-e2e'
if (process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080') throw new Error('Run only against the local Firebase emulator.')
const env = await initializeTestEnvironment({
  projectId, firestore:{host:'127.0.0.1',port:8080,rules:await readFile('firestore.rules','utf8')},
  storage:{host:'127.0.0.1',port:9199,rules:await readFile('storage.rules','utf8')},
})
try {
  const anonymous=env.unauthenticatedContext()
  const user=env.authenticatedContext('normal')
  const admin=env.authenticatedContext('admin',{admin:true})
  const contact={name:'Visitor',email:'visitor@example.test',subject:'Question',message:'Hello',createdAt:serverTimestamp(),status:'unread',replyStatus:'needs_reply'}
  await assertSucceeds(setDoc(doc(anonymous.firestore(),'contactMessages','rule-valid'),contact))
  await assertFails(getDoc(doc(anonymous.firestore(),'contactMessages','rule-valid')))
  await assertFails(setDoc(doc(anonymous.firestore(),'contactMessages','rule-invalid'),{...contact,name:'   '}))
  await assertFails(setDoc(doc(anonymous.firestore(),'contactMessages','rule-invalid'),{...contact,status:'read'}))
  await assertFails(setDoc(doc(user.firestore(),'projects','unauthorized'),{name:'Denied',description:'Test'}))
  await assertSucceeds(setDoc(doc(admin.firestore(),'projects','rule-project'),{name:'Rule project',description:'Test',images:['https://example.test/image.png'],caseStudy:'## Details',createdAt:serverTimestamp()}))
  const project=await assertSucceeds(getDoc(doc(anonymous.firestore(),'projects','rule-project')))
  assert.equal(project.data().name,'Rule project')
  await assertSucceeds(setDoc(doc(admin.firestore(),'settings','general'),{sections:[{id:'projects',visible:true}]}))
  await assertFails(setDoc(doc(user.firestore(),'settings','general'),{sections:[]}))
  await assertSucceeds(setDoc(doc(admin.firestore(),'blogPosts','draft-only'),{title:'Draft',content:'Private draft',status:'draft'}))
  await assertFails(getDoc(doc(anonymous.firestore(),'blogPosts','draft-only')))
  const draft={collection:'projects',entityId:'',payload:{name:'Private project'},label:'Private project',base:'',updatedAt:serverTimestamp(),actor:'admin'}
  await assertSucceeds(setDoc(doc(admin.firestore(),'adminDrafts','rule-draft'),draft))
  await assertFails(getDoc(doc(anonymous.firestore(),'adminDrafts','rule-draft')))
  await assertFails(getDoc(doc(user.firestore(),'adminDrafts','rule-draft')))
  await assertFails(setDoc(doc(user.firestore(),'adminDrafts','rule-draft'),draft))
  const revision={collection:'projects',entityId:'rule-project',snapshot:{name:'Previous'},label:'Previous',action:'updated',actor:'admin',createdAt:serverTimestamp()}
  await assertSucceeds(setDoc(doc(admin.firestore(),'adminVersions','rule-version'),revision))
  await assertFails(getDoc(doc(anonymous.firestore(),'adminVersions','rule-version')))
  await assertFails(deleteDoc(doc(admin.firestore(),'adminVersions','rule-version')))
  await assertFails(setDoc(doc(admin.firestore(),'adminVersions','rule-version'),revision))
  const knowledge={resumeSummary:'',resumeUrl:'',faqs:[{question:'Public question?',answer:'Reviewed fact'}],published:false,updatedAt:serverTimestamp()}
  await assertSucceeds(setDoc(doc(admin.firestore(),'assistantKnowledge','draft'),knowledge))
  await assertFails(getDoc(doc(anonymous.firestore(),'assistantKnowledge','draft')))
  await assertFails(getDoc(doc(user.firestore(),'assistantKnowledge','draft')))
  await assertFails(setDoc(doc(user.firestore(),'assistantKnowledge','public'),{...knowledge,published:true}))
  await assertFails(setDoc(doc(admin.firestore(),'assistantKnowledge','public'),knowledge))
  await assertSucceeds(setDoc(doc(admin.firestore(),'assistantKnowledge','public'),{...knowledge,published:true}))
  await assertSucceeds(getDoc(doc(anonymous.firestore(),'assistantKnowledge','public')))
  await assertFails(getDocs(collection(anonymous.firestore(),'assistantKnowledge')))
  await assertFails(setDoc(doc(admin.firestore(),'assistantKnowledge','public'),{...knowledge,published:true,secret:'not allowed'}))
  await assertSucceeds(deleteDoc(doc(admin.firestore(),'assistantKnowledge','public')))
  await assertSucceeds(deleteDoc(doc(admin.firestore(),'assistantKnowledge','draft')))
  const file='portfolioMedia/test-resume.pdf'
  const bytes=new Uint8Array([37,80,68,70,45])
  await assertFails(uploadBytes(ref(anonymous.storage(),file),bytes,{contentType:'application/pdf'}))
  await assertSucceeds(uploadBytes(ref(admin.storage(),file),bytes,{contentType:'application/pdf'}))
  await assertSucceeds(getBytes(ref(anonymous.storage(),file)))
  await assertSucceeds(deleteObject(ref(admin.storage(),file)))
  console.log('Firestore and Storage access, content schemas, and contact rules passed.')
} finally { await env.cleanup() }

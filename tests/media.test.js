import { describe, it, expect, vi } from 'vitest'
vi.mock('../src/firebase/config',()=>({default:null,auth:null,localEmulator:false}))
import { validateMedia, optimizeProjectImage } from '../src/firebase/mediaServices'
describe('media constraints',()=>{
  it('accepts PDF only for resume and bounds image uploads',()=>{
    const pdf=new File(['pdf'],'resume.pdf',{type:'application/pdf'})
    expect(()=>validateMedia(pdf,'pdf')).not.toThrow()
    expect(()=>validateMedia(pdf,'image')).toThrow()
    expect(()=>validateMedia({size:11*1024*1024,type:'image/png'},'image')).toThrow()
  })
  it('preserves animated and small files',async()=>{
    const gif=new File(['gif'],'animated.gif',{type:'image/gif'})
    expect(await optimizeProjectImage(gif)).toBe(gif)
  })
})

export async function readDocument(file,onProgress=()=>{}){
 if(file.size>25*1024*1024)throw Error('Choose a file smaller than 25 MB.');
 const ext=file.name.split('.').pop().toLowerCase();
 let worker;
 async function recognize(source){if(!worker){const {createWorker}=await import('tesseract.js');worker=await createWorker('eng',1,{logger:m=>onProgress(m.status+(m.progress?' '+Math.round(m.progress*100)+'%':''))});}return (await worker.recognize(source)).data.text;}
 try {
 if(ext==='txt'||ext==='md')return await file.text();
 if(ext==='docx'){onProgress('Reading Word document');const mod=await import('mammoth');const mammoth=mod.default??mod;return (await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()})).value;}
 if(['png','jpg','jpeg','webp','bmp'].includes(ext))return await recognize(file);
 if(ext==='pdf'){
 const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const workerUrl=(await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default;
 pdfjs.GlobalWorkerOptions.workerSrc=workerUrl;
 const pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
 try{if(pdf.numPages>60)throw Error('Please split documents longer than 60 pages.');const pages=[];
 for(let n=1;n<=pdf.numPages;n++){onProgress('Reading page '+n+' of '+pdf.numPages);const page=await pdf.getPage(n);const {items}=await page.getTextContent();
 let out='',lastY=null;
 for(const item of items){if(typeof item.str!=='string')continue;const y=item.transform?.[5];if(lastY!==null&&Math.abs(y-lastY)>3&&out&&!out.endsWith('\n'))out+='\n';out+=item.str+(item.hasEOL?'\n':' ');lastY=y;}
 if(!out.trim()){const viewport=page.getViewport({scale:1.5});const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);await page.render({canvasContext:canvas.getContext('2d'),viewport,canvas}).promise;out=await recognize(canvas);canvas.width=canvas.height=1;}
 pages.push(out.trim());page.cleanup();
 }return pages.join('\n\n');}finally{await pdf.destroy();}
 }
 throw Error('Supported files: PDF, DOCX, TXT, MD, PNG, JPG, JPEG, WEBP and BMP.');
 }finally{if(worker)await worker.terminate();}
}
export async function readSignature(file){if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('Choose a PNG, JPEG or WebP signature under 5 MB.');const image=await createImageBitmap(file);try{const ratio=Math.min(1,1000/Math.max(image.width,image.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(image.width*ratio));c.height=Math.max(1,Math.round(image.height*ratio));c.getContext('2d').drawImage(image,0,0,c.width,c.height);return c.toDataURL('image/png');}finally{image.close();}}

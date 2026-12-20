// Local packaged WASM/WebGPU host. No image decoding in the redraw path.
let kernelModule;
async function loadKernel(model) {
  if (!kernelModule) kernelModule = (async () => {
    const url = URL.createObjectURL(new Blob([model.get('wasm_js')], {type:'text/javascript'}));
    try {
      const module = await import(url);
      await module.default({module_or_path: bytes(model.get('wasm'))});
      return module;
    } finally { URL.revokeObjectURL(url); }
  })().catch(e => {kernelModule = null; throw e;});
  return kernelModule;
}
function bytes(v) {return v instanceof DataView ? new Uint8Array(v.buffer,v.byteOffset,v.byteLength) : new Uint8Array(v.buffer ?? v,v.byteOffset ?? 0,v.byteLength ?? v.length);}
// Only timestamp labels have an integer "origin" in the renderer document.
// Match complete JSON strings so quoted user text is never rewritten.
const calendarOriginTokens=/"origin"(\s*:\s*)("-?\d+"|-?\d+(?=\s*[,}]))|"(?:\\.|[^"\\])*"/g;
function calendarOriginWire(json, quoted){
  return json.replace(calendarOriginTokens,(token,separator,origin)=>{
    if(origin===undefined)return token;
    const digits=origin.startsWith('"')?origin.slice(1,-1):origin;
    return '"origin"'+separator+(quoted?'"'+digits+'"':digits);
  });
}
const clone = value => JSON.parse(JSON.stringify(value));
// Property retries compare actual before/after SSOT leaves, never guessed setter effects.
const owns=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);
function equalValue(a,b){
  if(Object.is(a,b))return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(key=>owns(b,key)&&equalValue(a[key],b[key]));
}
function propertyChanges(before,after,path=[],changes=[]){
  if(equalValue(before,after))return changes;
  // Arrays are atomic: an external insertion/reordering must never redirect an index edit.
  if(before&&after&&typeof before==='object'&&typeof after==='object'&&!Array.isArray(before)&&!Array.isArray(after)){
    for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
      if(owns(before,key)&&owns(after,key))propertyChanges(before[key],after[key],[...path,key],changes);
      else changes.push({path:[...path,key],before:before[key],after:after[key],had:owns(before,key),has:owns(after,key)});
    }
  }else changes.push({path,before,after,had:true,has:true});
  return changes;
}
function propertyDraft(before,after){return {base:clone(before),changes:propertyChanges(before,after),attempts:0};}
function rebasePropertyDraft(draft,accepted){
  if(!equalValue(draft.base.identity?.figure,accepted.identity?.figure)||!equalValue(draft.base.identity?.panels,accepted.identity?.panels))return null;
  const state=clone(accepted);
  for(const change of draft.changes){
    let parent=state;
    for(const key of change.path.slice(0,-1)){if(!parent||typeof parent!=='object'||!owns(parent,key))return null;parent=parent[key];}
    const key=change.path.at(-1);if(key===undefined||!parent||typeof parent!=='object')return null;
    const found=owns(parent,key),value=parent[key];
    const original=found===change.had&&(!found||equalValue(value,change.before));
    const applied=found===change.has&&(!found||equalValue(value,change.after));
    if(!original&&!applied)return null;
    if(change.has)Object.defineProperty(parent,key,{value:clone(change.after),enumerable:true,configurable:true,writable:true});else delete parent[key];
  }
  return state;
}
const rendererVersion = '0.19.0';
const supportedSettings = settings => [1,2].includes(settings.schema_version) && ['0.17.0','0.18.0','0.18.1',rendererVersion].includes(settings.renderer_version);
const text = rich => rich?.segments?.map(s=>s.text).join('') ?? '';
function segments(value) {return Array.from(value,c=>({text:c,superscript:false,subscript:false,italic:false,bold:false,underline:false,greek:false}));}
const side = {bottom:'bottom_x',top:'top_x',left:'left_y',right:'right_y'};
// Properties controls edit both sides of an implicitly shared axis. Raw SSOT
// installation deliberately bypasses this helper, preserving independent axes.
const ids = ['chart_title','legend','data_area','colorbar','colorbar_axis','colorbar_tick_labels','colorbar_title',...Object.keys(side).flatMap(s=>[`axis_title_${s}`,`axis_${s}`,`tick_labels_${s}`])];
const labels={chart_title:'Chart title',data_area:'Plot area',legend:'Legend',colorbar:'Color scale',colorbar_axis:'Color scale axis',colorbar_tick_labels:'Color scale labels',colorbar_title:'Color scale title',axis_scale:'Scale',color_scale:'Scale',axis_bottom:'X axis',axis_left:'Y axis',axis_top:'Top axis',axis_right:'Right axis',axis_title_bottom:'X axis title',axis_title_left:'Y axis title',axis_title_top:'Top axis title',axis_title_right:'Right axis title',tick_labels_bottom:'X tick labels',tick_labels_left:'Y tick labels',tick_labels_top:'Top tick labels',tick_labels_right:'Right tick labels',ticks_visible:'Tick marks',tick_labels_visible:'Tick labels',tick_direction:'Tick direction',label_format:'Number format',significant_digits:'Significant digits',auto_ticks:'Automatic tick spacing',font_size:'Font size',font:'Font family',line_width:'Line width'};
const caption=key=>labels[key]??key.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
export function render({model,el}) {
  const root=document.createElement('div');root.className='figgy-editor figgy-webgpu';
  const paths={fit:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M4 4l5 5m11-5-5 5m5 11-5-5M4 20l5-5',select:'M6 3v17l5-5 4 7 3-2-4-6h7Z',layout:'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4',copy:'M8 3h9l4 4v14H8ZM8 7H3v14h2M13 11l-2 3 2 3m3-6 2 3-2 3',save:'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',properties:'M3 5h18M3 12h18M3 19h18M8 2v6M16 9v6M10 16v6',fullscreen:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6'};
  const icon=(name,label)=>`<button data-${name} title="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg></button>`;
  root.innerHTML=`<div class="figgy-toolbar"><strong>Figgy</strong><button data-undo title="Undo chart edit (Ctrl/Cmd+Z)">Undo</button><button data-redo title="Redo chart edit (Ctrl/Cmd+Shift+Z)">Redo</button>${icon('fit','Fit view')}${icon('select','Select')}${icon('layout','Move or resize plot area')}<button data-draw aria-pressed="false">Draw</button><input data-area type="checkbox" hidden><button data-visibility>Show / hide</button><button data-style>Style</button>${icon('copy','Copy Python')}${icon('save','Save PNG')}${icon('properties','Properties')}${icon('fullscreen','Full screen')}<button data-display-scale title="Use the available width instead of the requested Figure size">Fit width</button><span data-status>Preparing…</span></div><div class="figgy-drawing" hidden><div role="toolbar" aria-label="Annotation drawing tools"><button data-tool="select">Select</button><button data-tool="text">Text</button><button data-tool="arrow">Arrow</button><button data-tool="hline">Horizontal line</button><button data-tool="vline">Vertical line</button><button data-tool="hspan">Horizontal band</button><button data-tool="vspan">Vertical band</button><label><input data-anchor-data type="checkbox">Follow data</label></div><p data-drawing-help></p></div><div class="figgy-body"><div class="figgy-stage"><canvas tabindex="0" aria-label="Editable chart"></canvas><svg class="figgy-panel-focus" aria-hidden="true"></svg><svg class="figgy-drawing-preview" aria-hidden="true"></svg></div><div class="figgy-properties" hidden><header><strong>Properties</strong><button data-close-properties>Close</button></header><section class="figgy-navigator"><div class="figgy-navigator-heading">Objects</div><label class="figgy-search"><input type="search" data-object-search placeholder="Find a panel, axis or series…" aria-label="Find chart objects"></label><div data-object-tree role="tree" aria-label="Chart objects"></div></section><div class="figgy-inspector-scroll"><div data-context class="figgy-context"></div><div data-fields></div><details data-advanced><summary>Advanced settings</summary><textarea data-settings></textarea><button data-apply>Apply settings</button></details><details data-code-panel><summary>Python code</summary><textarea data-code readonly></textarea></details></div></div></div><div data-hint>Click an element to edit · Drag to move · Wheel to zoom · Esc: clear · Arrows: move selection</div><div class="figgy-error" role="alert"></div>`;
  el.append(root);
  const canvas=root.querySelector('canvas'), fields=root.querySelector('[data-fields]');
  fields.addEventListener('keydown', event=>{
    if(event.key!=='Enter'||event.isComposing||!event.target.matches('input[type=text], input[type=number]'))return;
    event.preventDefault();
    event.stopPropagation();
    event.target.blur();
  });
  let inspectorOwner=null,inspectedTarget=null,outlineNodes=clone(model.get('state').outline??[]),boundedView=clone(model.get('state').bounded_view??null);
  const error=root.querySelector('.figgy-error'), status=root.querySelector('[data-status]');
  const annotationWarning=document.createElement('div');
  annotationWarning.setAttribute('data-annotation-warning','');
  annotationWarning.setAttribute('role','status');
  root.querySelector('.figgy-toolbar').after(annotationWarning);
  // Keep the history action mounted when an edit acknowledgement replaces the fields.
  const resetEdits=document.createElement('button');
  resetEdits.type='button';
  resetEdits.dataset.resetEdits='';
  resetEdits.textContent='Reset edits';
  resetEdits.title='Restore the document at the start of this edit history. Undo restores the current edits.';
  resetEdits.hidden=true;
  resetEdits.addEventListener('click',()=>replayEdit('reset_edits'));
  fields.before(resetEdits);
  const controls=[...root.querySelectorAll('button,input,select,textarea')];
  controls.forEach(control=>control.disabled=true);
  const client=crypto.randomUUID();
  let chart,disposed=false,dirty=true,raf=0,selected=null,pointer=null,queue=Promise.resolve();
  let revision=model.get('state').revision,sequence=0,inflight=null,pending=null,pendingDraft=null,barriers=[],local=clone(model.get('state').settings);
  let scheduledRendererFit=null,rendererFitError=null;
  let editHistory=model.get('state').edit_history??{},historyBusy=false;
  let propertyColumns=clone(model.get('state').property_columns??[]),propertyCatalog=clone(model.get('state').property_catalog??[]),controlQueue=Promise.resolve(),controlFinish=null;
  // Session metadata is separate from chart SSOT and ordinary inspector fields.
  const reviewPanel=document.createElement('section');reviewPanel.className='figgy-review';reviewPanel.hidden=true;
  reviewPanel.innerHTML='<label><strong>Review comments</strong><textarea data-review-comments rows="2" placeholder="Describe changes for the next version…"></textarea></label><div><button data-review-changes>Request changes</button><button data-review-accept>Accept</button><button data-review-finish>Save and finish</button><span data-review-status role="status"></span></div>';
  root.append(reviewPanel);
  const reviewComment=reviewPanel.querySelector('textarea'),reviewStatus=reviewPanel.querySelector('[data-review-status]');
  let reviewBusy=false,reviewLoaded=false,reviewTargets=[],reviewFontLoaded='',reviewAttachments=[],reviewImagesUploading=0;
  const reviewImageRequests=new Map(),reviewImagePreviews=new Map();
  const imagePreview=document.createElement('dialog');imagePreview.className='figgy-review-image-preview';root.append(imagePreview);
  function previewReviewImage(item){
    imagePreview.replaceChildren();const img=document.createElement('img');img.src=reviewImagePreviews.get(item.id)??'';img.alt=item.name;
    const close=document.createElement('button');close.textContent='Close';close.onclick=()=>imagePreview.close();imagePreview.append(img,close);imagePreview.showModal();
  }
  function uploadReviewImage(file){
    return new Promise(async(resolve,reject)=>{
      if(file.size>20*1024*1024){reject(Error('Review images must be at most 20 MiB'));return;}
      const request=crypto.randomUUID();let timer;
      try{
        const data=await file.arrayBuffer();
        timer=setTimeout(()=>{reviewImageRequests.delete(request);reject(Error('Image upload timed out; please try again'));},60000);
        reviewImageRequests.set(request,{resolve:item=>{clearTimeout(timer);const old=reviewImagePreviews.get(item.id);if(old?.startsWith('blob:'))URL.revokeObjectURL(old);reviewImagePreviews.set(item.id,URL.createObjectURL(file));resolve(item);},reject:error=>{clearTimeout(timer);reject(Error(error));}});
        model.send({action:'review_image',request,name:file.name??'Clipboard image.png'},{},[data]);
      }catch(error){clearTimeout(timer);reviewImageRequests.delete(request);reject(error);}
    });
  }
  function imageEditor(container,input,getItems,setItems,prefix){
    container.className='figgy-review-images';
    const attach=document.createElement('button');attach.dataset[prefix+'Attach']='';attach.textContent='Attach image…';
    const files=document.createElement('input');files.type='file';files.accept='image/png,image/jpeg,image/webp';files.multiple=true;files.hidden=true;
    const hint=document.createElement('span');hint.textContent='Paste or drop an image here';
    const list=document.createElement('div');list.className='figgy-review-image-list';
    const error=document.createElement('span');error.setAttribute('role','alert');
    container.append(attach,files,hint,list,error);
    const render=()=>{
      list.replaceChildren();
      for(const item of getItems()){
        const group=document.createElement('span'),view=document.createElement('button'),img=document.createElement('img'),remove=document.createElement('button');
        view.dataset[prefix+'Image']=item.id;view.title=item.name;img.src=reviewImagePreviews.get(item.id)??'';img.alt=item.name;view.append(img);view.onclick=()=>previewReviewImage(item);
        remove.dataset[prefix+'ImageRemove']=item.id;remove.textContent='×';remove.title='Remove attachment';remove.setAttribute('aria-label',`Remove ${item.name}`);
        remove.onclick=()=>{if(reviewBusy)return;setItems(getItems().filter(v=>v.id!==item.id));render();};group.append(view,remove);list.append(group);
      }
      attach.disabled=reviewBusy||!!(model.get('review')??{}).approved;
    };
    const add=async files=>{
      if(reviewBusy||(model.get('review')??{}).approved)return;
      reviewImagesUploading++;reviewState();error.textContent='Uploading image…';
      try{
        for(const file of files){const item=await uploadReviewImage(file);if(!getItems().some(v=>v.id===item.id))setItems([...getItems(),item]);}
        error.textContent='';
      }catch(e){error.textContent=String(e);}
      finally{reviewImagesUploading--;render();reviewState();}
    };
    attach.onclick=()=>files.click();files.onchange=()=>{add([...files.files]);files.value='';};
    input.addEventListener('paste',event=>{const images=[...(event.clipboardData?.items??[])].filter(v=>v.kind==='file'&&v.type.startsWith('image/')).map(v=>v.getAsFile()).filter(Boolean);if(images.length){event.preventDefault();add(images);}});
    container.addEventListener('dragover',event=>{if(event.dataTransfer?.types.includes('Files'))event.preventDefault();});
    container.addEventListener('drop',event=>{const images=[...(event.dataTransfer?.files??[])].filter(v=>v.type.startsWith('image/'));if(images.length){event.preventDefault();add(images);}});
    render();return render;
  }
  function disposeReviewImages(){for(const pending of reviewImageRequests.values())pending.reject('Review closed');reviewImageRequests.clear();for(const url of reviewImagePreviews.values())if(url.startsWith('blob:'))URL.revokeObjectURL(url);reviewImagePreviews.clear();if(imagePreview.open)imagePreview.close();}
  const generalImages=document.createElement('div');reviewComment.parentElement.after(generalImages);
  const renderReviewImages=imageEditor(generalImages,reviewComment,()=>reviewAttachments,items=>{reviewAttachments=items;saveReviewDraft();},'review');
  const reviewDialog=document.createElement('dialog');reviewDialog.className='figgy-review-dialog';root.append(reviewDialog);
  const reviewMenu=document.createElement('div');reviewMenu.className='figgy-review-menu';reviewMenu.popover='auto';root.append(reviewMenu);
  const closeReviewMenu=()=>{if(reviewMenu.matches(':popover-open'))reviewMenu.hidePopover();};
  function openReviewMenu(objects,point){
    closeReviewMenu();reviewMenu.replaceChildren();
    for(const node of objects){const button=document.createElement('button');button.dataset.reviewTarget=node.key;button.textContent=`Add review comment · ${node.label}`;button.onclick=()=>editTargetComment(node.key,node.label);reviewMenu.append(button);}
    if(!objects.length)return;
    reviewMenu.style.left='0px';reviewMenu.style.top='0px';reviewMenu.showPopover();
    const rect=reviewMenu.getBoundingClientRect();
    reviewMenu.style.left=`${Math.max(8,Math.min(point[0],innerWidth-rect.width-8))}px`;
    reviewMenu.style.top=`${Math.max(8,Math.min(point[1],innerHeight-rect.height-8))}px`;
    reviewMenu.querySelector('button')?.focus({preventScroll:true});
  }
  function reviewState(){
    const state=model.get('review')??{};reviewPanel.hidden=!state.enabled;
    reviewPanel.querySelectorAll('button').forEach(button=>button.disabled=reviewBusy||reviewImagesUploading>0||model.get('status')!=='ready'||!!state.approved);
    reviewDialog.querySelectorAll('[data-review-target-save]').forEach(button=>button.disabled=reviewImagesUploading>0||reviewBusy);
    if(state.enabled&&!reviewLoaded){reviewComment.value=state.comments??'';reviewTargets=clone(state.target_comments??[]);reviewAttachments=clone(state.attachments??[]);for(const [id,url] of Object.entries(state.image_previews??{}))reviewImagePreviews.set(id,url);reviewLoaded=true;renderReviewImages();}
    reviewComment.style.fontSize=reviewDialog.style.fontSize=`${state.font_size??14}px`;
    if(state.font_family&&reviewFontLoaded!==state.font_family){
      reviewFontLoaded=state.font_family;
      const data=model.get('review_font_data');
      const bytes=data instanceof DataView?data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength):data;
      const face=new FontFace(`figgy-review-${client}`,bytes);
      face.load().then(font=>{document.fonts.add(font);root.style.setProperty('--figgy-review-font',JSON.stringify(font.family));}).catch(e=>{reviewStatus.textContent=`Review font could not be loaded: ${e}`;});
    }
    if(state.approved)reviewStatus.textContent='Review saved';
  }
  async function submitReview(disposition,intent='revise'){
    if(reviewBusy||reviewImagesUploading>0)return;
    reviewBusy=true;reviewPanel.querySelectorAll('button,textarea').forEach(v=>v.disabled=true);
    reviewStatus.textContent='Saving review…';
    try{
      await finishInline(true);await controlQueue;await queue;await flush();
      root.querySelector('.figgy-body').inert=true;root.querySelector('.figgy-toolbar').inert=true;
      trace('review.send',{revision,disposition});
      model.send({action:'review_submit',disposition,intent,comments:reviewComment.value,target_comments:reviewTargets,attachments:reviewAttachments,revision});
    }catch(e){reviewFailure(String(e));}
  }
  function reviewFailure(message){
    reviewBusy=false;reviewPanel.querySelectorAll('button,textarea').forEach(v=>v.disabled=false);
    root.querySelector('.figgy-body').inert=false;root.querySelector('.figgy-toolbar').inert=false;
    reviewStatus.textContent=message;
    reviewState();
  }
  const reviewMessage=message=>{if(message.action==='review_image_result'){const pending=reviewImageRequests.get(message.request);reviewImageRequests.delete(message.request);if(pending){if(message.error)pending.reject(message.error);else pending.resolve(message.attachment);}}else if(message.action==='review_result'){trace('review.result',{error:message.error});reviewFailure(message.error??'Review could not be saved');}};
  reviewPanel.querySelector('[data-review-changes]').addEventListener('click',()=>submitReview('request_changes'));
  reviewPanel.querySelector('[data-review-accept]').addEventListener('click',()=>submitReview('accept'));
  reviewPanel.querySelector('[data-review-finish]').addEventListener('click',()=>submitReview('accept','finish'));
  function saveReviewDraft(){model.send({action:'review_comment',comments:reviewComment.value,target_comments:reviewTargets,attachments:reviewAttachments});}
  reviewComment.addEventListener('input',saveReviewDraft);
  function editTargetComment(target,label,existing=null){
    closeReviewMenu();reviewDialog.replaceChildren();
    const heading=document.createElement('h3');heading.textContent=`Review comment · ${label}`;
    const input=document.createElement('textarea');input.dataset.reviewTargetText='';input.value=existing?.text??'';input.rows=4;
    const save=document.createElement('button');save.dataset.reviewTargetSave='';save.textContent='Save comment';
    const cancel=document.createElement('button');cancel.textContent='Cancel';cancel.onclick=()=>reviewDialog.close();
    let attachments=clone(existing?.attachments??[]);const images=document.createElement('div');
    imageEditor(images,input,()=>attachments,items=>{attachments=items;},'reviewTarget');
    save.onclick=()=>{if(reviewImagesUploading||(!input.value.trim()&&!attachments.length))return;const item={id:existing?.id??crypto.randomUUID(),target,label,text:input.value,channel:'ui_target'};if(attachments.length)item.attachments=attachments;reviewTargets=reviewTargets.filter(v=>v.id!==item.id);reviewTargets.push(item);saveReviewDraft();reviewDialog.close();};
    reviewDialog.append(heading,input,images,save,cancel);reviewDialog.showModal();input.focus();
  }
  const commentsButton=document.createElement('button');commentsButton.dataset.reviewTargetList='';commentsButton.textContent='Element comments';reviewPanel.querySelector('[data-review-changes]').parentElement.append(commentsButton);
  commentsButton.onclick=()=>{reviewDialog.replaceChildren();for(const item of reviewTargets){const row=document.createElement('section'),name=document.createElement('strong'),text=document.createElement('p'),edit=document.createElement('button'),remove=document.createElement('button');name.textContent=item.label??item.target;text.textContent=item.text;edit.textContent='Edit';edit.onclick=()=>{reviewDialog.close();editTargetComment(item.target,item.label??item.target,item);};remove.textContent='Delete';remove.onclick=()=>{reviewTargets=reviewTargets.filter(v=>v.id!==item.id);saveReviewDraft();row.remove();};row.append(name,text,edit,remove);reviewDialog.append(row);}const close=document.createElement('button');close.textContent='Close';close.onclick=()=>reviewDialog.close();reviewDialog.append(close);reviewDialog.showModal();};
  canvas.addEventListener('contextmenu',event=>{if(!chart||!(model.get('review')??{}).enabled||reviewBusy)return;event.preventDefault();event.stopPropagation();const point=localPoint(event),clientPoint=[event.clientX,event.clientY];enqueue(async()=>{
    await geometryFrame();let hits=[];
    const index=kind?0:panelAt(point)??0;
    const owner=kind?snapshot()[kind]:snapshot().config;
    let annotation=null;
    if(owner.annotations?.visible!==false&&owner.annotations?.items?.length){await annotationGeometry();annotation=annotationIndex(owner,chart.hitAnnotation(...point));}
    if(Number.isInteger(annotation))hits=[{layer:'Annotations',target:kind?`annotation_${annotation}`:`annotation:${owner.annotations.items[annotation].id}`}];
    else if(kind){const target=await chart.hit_decoration(...point,true);if(target)hits=[{layer:'Base',target}];if(!hits.length||hits.every(v=>v.target==='data_area')){const hit=await chart.pick(...point,false);if(hit)hits=[{layer:'Base',target:kind==='radial'?`slice_${hit.group}_${hit.index}`:hit.series_id}];}}
    else{hits=decorationsAt(point,index);if(hits.every(v=>v.target.endsWith('data_area'))){const data=await pickPanelCandidates(point,index);if(data.length)hits=data.map(v=>({layer:v.layer,target:v.ref.series_id}));}}
    const objects=hits.map(hit=>allNodes().find(v=>v.node.target===hostTarget(hit.target)&&sameLayer(v.node.layer,hit.layer))?.node).filter(Boolean);
    openReviewMenu(objects,clientPoint);
  });});
  root.addEventListener('pointerdown',event=>{if(!reviewMenu.contains(event.target))closeReviewMenu();});
  root.addEventListener('contextmenu',event=>{
    const row=event.target.closest('[role=treeitem]');if(!row||!(model.get('review')??{}).enabled||reviewBusy)return;
    const node=allNodes().find(v=>v.node.key===row.dataset.node)?.node;if(!node?.target)return;
    event.preventDefault();event.stopPropagation();openReviewMenu([node],[event.clientX,event.clientY]);
  });
  model.on('change:review',reviewState);model.on('change:status',reviewState);model.on('msg:custom',reviewMessage);reviewState();
  function historyControls(){
    const busy=historyBusy||!!inflight||!!pending;
    for(const action of ['undo','redo']){
      root.querySelector(`[data-${action}]`).disabled=busy||!editHistory[`can_${action}`];
    }
    resetEdits.disabled=busy||!editHistory.can_reset;
  }
  function requestReplay(action,args){
    historyBusy=true;historyControls();
    return new Promise(resolve=>{controlFinish=resolve;model.send({action,client,revision,...args});});
  }
  function replayEdit(action,args={}){
    const operation=controlQueue.then(async()=>{
      await queue;await flush();if(disposed)throw Error('Widget disposed');
      const base_value=typeof args.base_value==='function'?args.base_value():args.base_value;
      if(action==='property'){
        const field=propertyCatalog.find(v=>v.id===args.object_id)?.fields.find(v=>v.id===args.property_id);
        if(!field||JSON.stringify(field.value)!==JSON.stringify(base_value))throw Error('stale edit: the property changed; refresh and retry');
      }
      const response=await requestReplay(action,{...args,...(action==='property'?{base_value}:{})});
      return {ok:!!response&&!response.error,value:propertyCatalog.find(v=>v.id===args.object_id)?.fields.find(v=>v.id===args.property_id)?.value};
    });
    controlQueue=operation.catch(e=>{historyBusy=false;historyControls();fail(e);return {ok:false};});return controlQueue;
  }
  for(const action of ['undo','redo'])root.querySelector(`[data-${action}]`).addEventListener('click',()=>replayEdit(action));
  root.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.altKey||e.target.matches('input,textarea,[contenteditable=true]'))return;
    const action=e.key.toLowerCase()==='y'||(e.key.toLowerCase()==='z'&&e.shiftKey)?'redo':e.key.toLowerCase()==='z'?'undo':null;
    if(action){e.preventDefault();if(editHistory[`can_${action}`])replayEdit(action);}
  });
  let background=clone(local.background ?? null);
  const stats={backend:'browser-webgpu',binary_upload_bytes:0,column_uploads:0,surface_frames:0,png_exports:0,kernel_edit_messages:0,last_input_to_submit_ms:0};
  const kind=['radial','categorical','boxplot','radar'].find(k=>local[k]);
  let hoverPoint=null,lastFrame=0,wheelArea=null;
  let focusedPanel=null,observedLayer=null,chooser=null,previewOriginal=null;
  const stage=root.querySelector('.figgy-stage');
  const choiceBox=document.createElement('div');choiceBox.className='figgy-target-chooser';choiceBox.hidden=true;choiceBox.setAttribute('role','dialog');choiceBox.setAttribute('aria-label','Choose what to edit');stage.append(choiceBox);
  const choicePreview=document.createElementNS('http://www.w3.org/2000/svg','svg');choicePreview.classList.add('figgy-choice-preview');choicePreview.setAttribute('aria-hidden','true');stage.append(choicePreview);
  const switchChart=document.createElement('button');switchChart.className='figgy-switch-chart';switchChart.hidden=true;stage.append(switchChart);
  const focusOverlay=root.querySelector('.figgy-panel-focus');
  const panelIndex=layer=>(layer?.Subplot??layer?.SubplotOverlay?.[0]??-1)+1;
  const panelConfig=(index,state=local)=>index===0?state.config:state.config.subplots[index-1].config;
  const panelId=index=>local.identity?.panels?.[index]?.id??`panel_${index}`;
  const baseLayer=index=>index===0?'Base':{Subplot:index-1};
  const hasPanels=()=>!kind&&Boolean(local.config.subplots?.length);
  const focusIndex=()=>focusedPanel===null?null:Array.from({length:(local.config.subplots?.length??0)+1},(_,i)=>i).find(i=>panelId(i)===focusedPanel)??null;
  const inRect=([x,y],[rx,ry,w,h])=>x>=rx&&y>=ry&&x<rx+w&&y<ry+h;
  function panelRect(index){
    const rectangles=[local.config.chart_area,...(local.config.subplots??[]).map(p=>p.config.chart_area)];
    const width=Math.max(...rectangles.map(r=>r.x+r.width)),height=Math.max(...rectangles.map(r=>r.y+r.height));
    const scale=Math.min(canvas.width/width,canvas.height/height),ox=Math.floor((canvas.width-Math.round(width*scale))/2),oy=Math.floor((canvas.height-Math.round(height*scale))/2),r=panelConfig(index).chart_area;
    return [ox+r.x*scale,oy+r.y*scale,r.width*scale,r.height*scale];
  }
  function panelsAt(point){return Array.from({length:(local.config.subplots?.length??0)+1},(_,i)=>i).reverse().filter(i=>inRect(point,panelRect(i)));}
  function panelAt(point){const hits=panelsAt(point),focused=focusIndex();return hits.includes(focused)?focused:hits[0]??null;}
  function overlappingPanels(index){const [x,y,w,h]=panelRect(index);return Array.from({length:(local.config.subplots?.length??0)+1},(_,i)=>i).reverse().filter(i=>{const [a,b,c,d]=panelRect(i);return x<a+c&&a<x+w&&y<b+d&&b<y+h;});}
  function syncPanelFocus(explicit=false){
    if(!hasPanels())focusedPanel=null;
    else if(explicit||(observedLayer!==null&&!sameLayer(observedLayer,local.config.active_layer??'Base')))focusedPanel=panelId(panelIndex(local.config.active_layer));
    else if(focusIndex()===null)focusedPanel=null;
    observedLayer=clone(local.config.active_layer??'Base');
    root.dataset.panelMode=hasPanels()?'grid':'single';
    focusOverlay.replaceChildren();focusOverlay.setAttribute('viewBox',`0 0 ${canvas.width} ${canvas.height}`);
    const index=focusIndex();
    if(hasPanels()&&index!==null){
      const [x,y,w,h]=panelRect(index),rect=document.createElementNS('http://www.w3.org/2000/svg','rect');
      for(const [name,value]of Object.entries({x:x+2,y:y+2,width:Math.max(0,w-4),height:Math.max(0,h-4),rx:3,fill:'none',stroke:'#2663ad','stroke-width':1.5,'vector-effect':'non-scaling-stroke'}))rect.setAttribute(name,value);
      focusOverlay.append(rect);
    }
    focusOverlay.dataset.panel=focusedPanel??'';stats.focused_panel=focusedPanel;
    const overlaps=index===null?[]:overlappingPanels(index);switchChart.hidden=overlaps.length<2;
    if(!switchChart.hidden){const [x,y,w]=panelRect(index);switchChart.textContent=`Switch chart (${overlaps.length})`;switchChart.style.left=`${(x+w)/canvas.width*100}%`;switchChart.style.top=`${y/canvas.height*100}%`;switchChart.onclick=()=>enqueue(()=>openChooser(overlaps.map(panelChoice),[x+w,y+30]));}
    const name=index===null?'':text(panelConfig(index).chart_title?.text)||panelId(index);
    const camera=!kind&&(!hasPanels()||index!==null)&&activePanel(local).view_3d;
    root.querySelector('[data-hint]').textContent=(kind==='radar'||(!kind&&configOf(local).polar))?'Polar coordinates · Wheel zoom disabled · Set radial range in Properties':camera?'Drag plot: Rotate · Wheel: Zoom camera · Click: Edit':hasPanels()?(index===null?'Click a chart to select it, then click or drag inside to edit':`${name} selected · Click an axis or data to edit · Click another chart to switch · Esc: leave chart`):'Click an element to edit · Drag to move · Wheel to zoom · Esc: clear · Arrows: move selection';
  }
  function layersInPanel(index){const cfg=panelConfig(index);return [baseLayer(index),...(cfg.overlays??[]).map((_,i)=>index===0?{Overlay:i}:{SubplotOverlay:[index-1,i]})];}
  function setPointerLayer(layer){chart.setActiveLayer(layer);local.config.active_layer=clone(layer);}
  // Base automatically routes into an overlapping subplot. The annotation
  // layer uses the root data axes without that implicit subplot routing.
  function probeLayer(layer, point) {
    const overlapsSubplot = layer === 'Base' && focusedPanel === panelId(0)
      && panelsAt(point).some(index => index !== 0);
    return overlapsSubplot ? 'Annotations' : layer;
  }
  function decorationsAt(point,index){
    const original=chart.activeLayer(),hits=[];
    try{for(const layer of layersInPanel(index).reverse()){
      chart.setActiveLayer(probeLayer(layer,point));const target=chart.hitTest(...point);if(target===null||target===undefined)continue;
      if(!hits.some(h=>h.target===target))hits.push({layer:target.includes('overlay_')?layer:baseLayer(index),target});
    }return hits.some(h=>!h.target.endsWith('data_area'))?hits.filter(h=>!h.target.endsWith('data_area')):hits;}finally{chart.setActiveLayer(original);}
  }
  async function pickPanelCandidates(point,index){
    const config=JSON.parse(chart.getConfigJson()),series=JSON.parse(chart.getSeriesJson()),hits=[],excluded=new Set();
    const owner=id=>{for(let i=0;i<=(config.subplots?.length??0);i++){const cfg=i?config.subplots[i-1].config:config;if(i&&!(config.subplots[i-1].series??[]).includes(id))continue;if(!i&&(config.subplots??[]).some(p=>(p.series??[]).includes(id)))continue;const o=(cfg.overlays??[]).findIndex(o=>(o.series??[]).includes(id));return o<0?baseLayer(i):i?{SubplotOverlay:[i-1,o]}:{Overlay:o};}return 'Base';};
    const remaining=()=>series.filter(v=>!excluded.has(v.series_id)&&!excluded.has(v.render_type.RangeLinks?.bars)).map(v=>{
      const item=clone(v);
      for(const style of Object.values(item.render_type)){
        if(excluded.has(style.line?.fill?.ToSeries))style.line.fill=null;
      }
      return item;
    });
    try{
      chart.setPickedData(null);
      for(const layer of layersInPanel(index).reverse()){
        chart.setActiveLayer(probeLayer(layer,point));
        while(series.some(v=>!excluded.has(v.series_id)&&sameLayer(owner(v.series_id),layer))){
          await chart.prepare_data_pick();
          const value=await chart.pickData(...point,6);if(!value)break;
          const identity=value,ref=Object.fromEntries(Object.entries(identity).filter(([k])=>!['distance_px','extent_px','label_id','vertex_index'].includes(k)));
          // Pick answers use `index`; persistent Feynman selections use typed row keys.
          if(ref.kind==='feynman_vertex'){ref.vertex_index=ref.index;delete ref.index;}
          else if(ref.kind==='feynman_propagator'){ref.propagator_index=ref.index;delete ref.index;}
          if(excluded.has(ref.series_id))throw Error('Picker repeated an excluded series');
          excluded.add(ref.series_id);hits.push({layer:owner(ref.series_id),ref,distance:identity.distance_px,extent:identity.extent_px});
          // Removing a member would move the other series to different offsets.
          if(panelConfig(index).line_offsets)break;
          chart.setSeriesJson(JSON.stringify(remaining()));
        }
        if(hits.length&&panelConfig(index).line_offsets)break;
      }
    }finally{chart.set_host_state(JSON.stringify(config),JSON.stringify(series));}
    hits.sort((a,b)=>a.distance-b.distance);stats.last_pick_candidates=hits.map(h=>({layer:h.layer,series:h.ref.series_id,distance:h.distance}));stats.last_pick_position=point;
    return hits;
  }
  function ownerName(layer){const index=panelIndex(layer),cfg=panelConfig(index),label=text(cfg.chart_title?.text)||panelId(index),o=layer?.Overlay??layer?.SubplotOverlay?.[1];return `${label} · ${o===undefined?'Primary axes':`Right Y · ${local.identity?.panels?.[index]?.overlays?.[o]??o+1}`}`;}
  function panelChoice(index){return {key:`panel/${panelId(index)}`,label:text(panelConfig(index).chart_title?.text)||panelId(index),detail:`Chart · ${panelId(index)}`,layer:baseLayer(index),target:null,color:'#2663ad'};}
  function dataChoice(hit){const id=hit.ref.series_id,series=local.series.find(v=>v.series_id===id),style=Object.values(series?.render_type??{})[0]??{},c=style.line?.line_color??style.scatter?.point_color??style.bar?.fill_color;return {key:`series/${id}`,label:text(series?.label)||id,detail:`${ownerName(hit.layer)} · ${id}`,layer:hit.layer,target:id,ref:hit.ref,color:c?`rgb(${c.r*255} ${c.g*255} ${c.b*255})`:'#556982'};}
  function elementChoice(hit){return {key:`element/${hit.target}`,label:allNodes().find(v=>v.node.target===hostTarget(hit.target)&&sameLayer(v.node.layer,hit.layer))?.node.label??caption(hit.target.split(':').at(-1)),detail:ownerName(hit.layer),layer:hit.layer,target:hostTarget(hit.target),color:'#556982'};}
  function restorePreview(){if(previewOriginal){chart.setConfigJson(JSON.stringify(previewOriginal));previewOriginal=null;}choicePreview.replaceChildren();dirty=true;}
  function cancelChooser(){if(!chooser)return;const restoreFocus=choiceBox.contains(document.activeElement);restorePreview();chooser=null;choiceBox.hidden=true;choiceBox.replaceChildren();stats.choice_candidates=null;stats.choice_preview=null;if(restoreFocus)canvas.focus({preventScroll:true});}
  function previewChoice(index){
    if(!chooser)return;restorePreview();chooser.active=index;const choice=chooser.choices[index];if(!choice)return;
    previewOriginal=JSON.parse(chart.getConfigJson());chart.setActiveLayer(choice.layer);chart.setPickedData(choice.ref?{refs:[choice.ref]}:null);
    const rect=choice.target?chart.decorationBounds(rendererTarget(choice.target))?.rect:panelRect(panelIndex(choice.layer));
    choicePreview.setAttribute('viewBox',`0 0 ${canvas.width} ${canvas.height}`);
    if(rect){const node=document.createElementNS('http://www.w3.org/2000/svg','rect');for(const [k,v]of Object.entries({x:rect[0],y:rect[1],width:rect[2],height:rect[3],fill:'none',stroke:'#2663ad','stroke-width':2,'stroke-dasharray':'5 3','vector-effect':'non-scaling-stroke'}))node.setAttribute(k,v);choicePreview.append(node);}
    choiceBox.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.choice===choice.key)));stats.choice_preview=choice.key;dirty=true;
  }
  function chooseTarget(choice){cancelChooser();setPointerLayer(choice.layer);chart.setPickedData(choice.ref?{refs:[choice.ref]}:null);selected=choice.target;local=snapshot();focusedPanel=panelId(panelIndex(choice.layer));observedLayer=clone(local.config.active_layer??'Base');if(selected)showProperties();dirty=true;commit();canvas.focus({preventScroll:true});}
  function renderChooser(){
    if(!chooser)return;const query=chooser.filter.toLowerCase(),visible=chooser.choices.map((c,i)=>({c,i})).filter(({c})=>`${c.label} ${c.detail}`.toLowerCase().includes(query));chooser.visible=visible.map(v=>v.i);
    const rows=choiceBox.querySelector('[data-choices]');rows.replaceChildren();
    for(const {c,i}of visible){const button=document.createElement('button');button.dataset.choice=c.key;button.setAttribute('role','option');button.setAttribute('aria-selected',String(i===chooser.active));const swatch=document.createElement('span');swatch.className='figgy-choice-swatch';swatch.style.background=c.color;const name=document.createElement('span');name.textContent=c.label;const detail=document.createElement('small');detail.textContent=c.detail;name.append(detail);button.append(swatch,name);button.addEventListener('pointerenter',()=>enqueue(()=>previewChoice(i)));button.addEventListener('click',()=>enqueue(()=>chooseTarget(c)));rows.append(button);}
    if(!visible.length)rows.textContent='No matching targets';
    if(!chooser.visible.includes(chooser.active))previewChoice(chooser.visible[0]??-1);
  }
  function openChooser(choices,point){
    cancelChooser();chooser={choices,active:0,filter:'',visible:choices.map((_,i)=>i)};stats.choice_candidates=choices.map(({key,label,detail})=>({key,label,detail}));
    choiceBox.innerHTML='<header><strong></strong><button data-cancel-choice aria-label="Cancel selection">×</button></header><p>Point to preview · Click to select</p><div data-choices role="listbox" aria-label="Targets at this position"></div><footer>↑↓: preview · Enter: select · Esc: cancel</footer>';
    choiceBox.querySelector('strong').textContent=`Choose what to edit (${choices.length})`;choiceBox.querySelector('[data-cancel-choice]').onclick=()=>enqueue(cancelChooser);
    if(choices.length>8){const input=document.createElement('input');input.type='search';input.placeholder='Find a target…';input.setAttribute('aria-label','Find a target');input.oninput=()=>{if(chooser){chooser.filter=input.value;enqueue(renderChooser);}};choiceBox.insertBefore(input,choiceBox.querySelector('[data-choices]'));}
    choiceBox.hidden=false;renderChooser();
    const scaleX=canvas.clientWidth/canvas.width,scaleY=canvas.clientHeight/canvas.height;
    choiceBox.style.left=`${Math.max(0,Math.min(point[0]*scaleX+12,stage.clientWidth-choiceBox.offsetWidth))}px`;
    choiceBox.style.top=`${Math.max(0,Math.min(point[1]*scaleY+12,stage.clientHeight-choiceBox.offsetHeight))}px`;
    previewChoice(0);
  }
  root.addEventListener('pointerdown',e=>{if(!chooser||choiceBox.contains(e.target)||e.target===switchChart)return;const consume=e.target===canvas;enqueue(cancelChooser);if(consume){e.preventDefault();e.stopImmediatePropagation();}},true);
  root.addEventListener('keydown',e=>{if(!chooser||!['Escape','ArrowDown','ArrowUp','Enter'].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();enqueue(()=>{if(!chooser)return;if(e.key==='Escape'){cancelChooser();return;}if(e.key==='Enter'){const choice=chooser.choices[chooser.active];if(choice)chooseTarget(choice);return;}const list=chooser.visible,at=list.indexOf(chooser.active),next=(at+(e.key==='ArrowDown'?1:-1)+list.length)%list.length;if(list.length){previewChoice(list[next]);choiceBox.querySelector(`[data-choice][aria-selected="true"]`)?.scrollIntoView({block:'nearest'});}});},true);
  function selectedHandleAt(point){
    if(!selected)return false;
    const value=chart.decorationBounds(rendererTarget(selected));
    return value?.handles?.some(rect=>inRect(point,rect))??false;
  }
  const textRanges=new Map();
  let drawingTool='select',drawingGesture=null;
  const drawingPalette=root.querySelector('.figgy-drawing'),preview=root.querySelector('.figgy-drawing-preview');
  function drawingSupport(){
    const owner=kind||(panelIndex(local.config.active_layer)===0&&(!hasPanels()||focusIndex()===0));
    const rectangular=kind==='boxplot'||kind==='categorical',horizontal=rectangular&&local[kind].direction==='Horizontal';
    return {owner,axes:kind?(rectangular?[horizontal,!horizontal]:[false,false]):[!local.config.polar,!local.config.polar],data:kind?rectangular:!local.config.polar};
  }
  function annotationUnavailable(){return `Annotations are available on “${text(local.config.chart_title?.text)||panelId(0)}”. Select that chart to draw.`;}
  function drawingUI(){
    const {owner,axes,data}=drawingSupport();
    const axis=drawingTool.startsWith('h')?1:drawingTool.startsWith('v')?0:null;
    if(!owner||(axis!==null&&!axes[axis])){drawingTool='select';drawingGesture=null;preview.replaceChildren();}
    for(const button of root.querySelectorAll('[data-tool]')){
      const name=button.dataset.tool,axis=name.startsWith('h')?1:name.startsWith('v')?0:null;
      button.disabled=name!=='select'&&(!owner||(axis!==null&&!axes[axis]));
      button.title=!owner?annotationUnavailable():axis!==null&&!axes[axis]?'This chart has no numeric value axis in this direction.':'';
      button.setAttribute('aria-pressed',String(name===drawingTool));
    }
    const anchor=root.querySelector('[data-anchor-data]');anchor.disabled=!owner||!data;if(anchor.disabled)anchor.checked=false;
    root.querySelector('[data-drawing-help]').textContent=!owner?annotationUnavailable():drawingTool==='select'?'Double-click text to edit it. Drag annotations to move them.':drawingTool==='text'?'Click and type. Enter: apply. Esc: cancel.':'Drag to draw. Release to create and edit. Esc: cancel. Follow data: move with axis ranges.';
    canvas.style.cursor=drawingTool==='select'?'':'crosshair';
    root.querySelector('[data-select]').setAttribute('aria-pressed',String(drawingTool==='select'&&!root.querySelector('[data-area]').checked));
    root.querySelector('[data-layout]').setAttribute('aria-pressed',String(drawingTool==='select'&&root.querySelector('[data-area]').checked));
  }
  function cancelDrawing(){drawingGesture=null;drawingTool='select';preview.replaceChildren();drawingUI();}
  function previewDrawing(){
    preview.setAttribute('viewBox',`0 0 ${canvas.width} ${canvas.height}`);preview.replaceChildren();
    const g=drawingGesture;if(!g)return;const [x,y]=g.start,[u,v]=g.end,[ax,ay,w,h]=g.area;
    const node=(name,attrs)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v]of Object.entries(attrs))n.setAttribute(k,String(v));preview.append(n);return n;};
    if(g.tool==='text'){node('text',{x:u,y:v,'font-size':16}).textContent='Text';}
    else if(g.tool==='hspan'||g.tool==='vspan')node('rect',g.tool==='hspan'?{x:ax,y:Math.min(y,v),width:w,height:Math.abs(v-y),fill:'#2663ad33'}:{x:Math.min(x,u),y:ay,width:Math.abs(u-x),height:h,fill:'#2663ad33'});
    else {const a=g.tool==='hline'?[ax,v,ax+w,v]:g.tool==='vline'?[u,ay,u,ay+h]:[x,y,u,v];node('line',{x1:a[0],y1:a[1],x2:a[2],y2:a[3],stroke:'#2663ad','stroke-width':1.5});if(g.tool==='arrow'){const t=Math.atan2(v-y,u-x);node('polyline',{points:`${u-10*Math.cos(t-.45)},${v-10*Math.sin(t-.45)} ${u},${v} ${u-10*Math.cos(t+.45)},${v-10*Math.sin(t+.45)}`,stroke:'#2663ad',fill:'none'});}}
  }
  function drawingArea(){return kind?chart.decorations().find(d=>d.id==='data_area')?.rect:bounds();}
  let inlineText=null;
  const inlineBox=document.createElement('div');inlineBox.className='figgy-inline-text';inlineBox.hidden=true;
  const inlineInput=document.createElement('textarea');inlineInput.rows=1;inlineInput.dataset.inlineText='';inlineInput.setAttribute('aria-label','Annotation text');inlineInput.placeholder='Type text';
  const inlineHint=document.createElement('small');inlineHint.textContent='Enter: apply · Shift+Enter: new line · Esc: cancel';inlineHint.title=inlineHint.textContent;
  inlineBox.append(inlineInput,inlineHint);root.querySelector('.figgy-stage').append(inlineBox);
  function selectedAnnotation(){const state=snapshot(),items=(kind?state[kind]:state.config).annotations?.items??[];return kind?items[Number(/^annotation_(\d+)$/.exec(selected??'')?.[1])]:items.find(v=>'annotation:'+v.id===selected);}
  function positionInline(){
    if(!inlineText)return;
    const r=canvas.getBoundingClientRect(),g=inlineText;
    // Document pixels and CSS pixels share one scale. The backing surface can
    // still have the preceding size while its resize waits in the host queue.
    const width=local.config.chart_area.width;
    inlineInput.style.fontSize=`${Math.max(10,Math.min(72,g.item.kind.Text.text.font_size*r.width/width))}px`;
    inlineBox.style.maxWidth='calc(100% - 8px)';
    // Percent bounds update with CSS layout even before ResizeObserver runs.
    inlineBox.style.left=`clamp(0px, calc(${g.point[0]/g.size[0]*100}% - 5px), max(0px, calc(100% - min(300px, 100% - 8px))))`;
    inlineHint.hidden=r.height<48;
    inlineInput.style.height='auto';
    const chrome=inlineBox.getBoundingClientRect().height-inlineInput.getBoundingClientRect().height;
    const available=Math.max(0,r.height-chrome);
    inlineInput.style.minHeight=`${Math.min(28,available)}px`;
    inlineInput.style.height=`${Math.min(Math.max(28,inlineInput.scrollHeight),available)}px`;
    // Constrain the complete box after text sizing, including its hint and border.
    inlineBox.style.setProperty('--figgy-inline-height',`${inlineBox.getBoundingClientRect().height}px`);
    inlineBox.style.top=`clamp(0px, calc(${g.point[1]/g.size[1]*100}% - 4px), max(0px, calc(100% - var(--figgy-inline-height))))`;
  }
  function beginInline(item,point,existing=false){
    if(!item?.kind.Text)return;
    inlineText={item:clone(item),original:existing?clone(item):null,point,size:[canvas.width,canvas.height]};
    inlineInput.value=existing?text(item.kind.Text.text):'';inlineBox.hidden=false;positionInline();
    inlineInput.focus({preventScroll:true});inlineInput.select();
    const draft=inlineText;requestAnimationFrame(()=>{if(inlineText===draft)positionInline();});
  }
  function finishInline(apply){
    const draft=inlineText;if(!draft)return;inlineText=null;inlineBox.hidden=true;
    const value=inlineInput.value;
    if(apply&&value.trim())enqueue(()=>{
      const state=snapshot(),owner=kind?state[kind]:state.config;
      // A hidden layer with no annotations omits its items array.
      owner.annotations ??= {visible:true};
      const items = (owner.annotations.items ??= []);
      const index=items.findIndex(v=>v.id===draft.item.id);
      if(draft.original&&(index<0||JSON.stringify(items[index])!==JSON.stringify(draft.original)))throw Error('Text changed elsewhere. Reopen it to edit the current version.');
      if(draft.original&&value===text(draft.original.kind.Text.text))return;
      const rich=draft.item.kind.Text.text,old=rich.segments,next=segments(value);let prefix=0,suffix=0;
      while(prefix<Math.min(old.length,next.length)&&old[prefix].text===next[prefix].text){next[prefix]=clone(old[prefix]);prefix++;}
      while(suffix<Math.min(old.length,next.length)-prefix&&old.at(-1-suffix).text===next.at(-1-suffix).text){next[next.length-1-suffix]=clone(old.at(-1-suffix));suffix++;}rich.segments=next;
      if(draft.original&&JSON.stringify(draft.item)===JSON.stringify(draft.original))return;
      const at=draft.original?index:items.length;if(draft.original)items[at]=draft.item;else items.push(draft.item);
      owner.annotations.visible=true;owner.active_layer='Annotations';
      if(kind)owner.decorations.selected={Annotation:at};else{owner.picked_data=null;delete owner.picked_points;}
      install(state);selected=kind?`annotation_${at}`:`annotation:${draft.item.id}`;chart.selectAnnotation(draft.item.id);commit();
    });
  }
  inlineInput.addEventListener('input',positionInline);
  inlineInput.addEventListener('keydown',e=>{
    e.stopPropagation();if(e.isComposing||e.keyCode===229)return;
    if(e.key==='Escape'||e.key==='Enter'&&!e.shiftKey){e.preventDefault();finishInline(e.key==='Enter');canvas.focus({preventScroll:true});}
  });
  inlineInput.addEventListener('blur',()=>finishInline(true));
  async function geometryFrame(){
    await formatPendingLabels();
    // Prepare the current hit map through the renderer without submitting or
    // awaiting a display frame. Keep display work coalesced behind its fence.
    resizeSurface();
    if(dirty){
      if(kind)chart.setDocumentJson(chart.getDocumentJson(),local.config.chart_area.width,local.config.chart_area.height);
      else chart.prepare_interaction();
    }
  }
  async function annotationGeometry(){
    await geometryFrame();
    return chart.annotations();
  }
  function annotationIndex(owner,id){
    const index=id?owner.annotations.items.findIndex(item=>item.id===id):-1;
    return index<0?null:index;
  }
  async function textAnnotationAt(point){
    const owner=kind?snapshot()[kind]:snapshot().config;if(owner.annotations?.visible===false||!owner.annotations?.items?.some(v=>v.kind.Text&&v.visible!==false))return null;
    const entries=await annotationGeometry(),index=annotationIndex(owner,chart.hitAnnotation(...point));
    if(globalThis.__figgyTrace){stats.last_annotation_hit={point:[...point],index:index??null,layer:owner.active_layer??'Base',canvas:[canvas.width,canvas.height],entries};trace('annotation.hit',stats.last_annotation_hit);}
    if(index===null||!owner.annotations?.items[index]?.kind.Text)return null;
    const entry=entries.find(v=>v.index===index);
    return entry?{item:owner.annotations.items[index],entry}:null;
  }
  canvas.addEventListener('dblclick',e=>{
    if(!chart||drawingTool!=='select')return;e.preventDefault();const point=localPoint(e);
    enqueue(async()=>{const hit=await textAnnotationAt(point);if(hit)beginInline(hit.item,[hit.entry.rect[0],hit.entry.rect[1]],true);});
  });
  function finishDrawing(g){
    if(g.cancelled||g!==drawingGesture)return;
    {const [x,y,w,h]=/^[hv]/.test(g.tool)?g.area:g.panel;g.end=[Math.max(x,Math.min(x+w,g.end[0])),Math.max(y,Math.min(y+h,g.end[1]))];}const [x,y]=g.start,[u,v]=g.end;if(['arrow','hspan','vspan'].includes(g.tool)&&Math.hypot(u-x,v-y)<3){cancelDrawing();return;}
    const anchor=p=>chart.pointerToAnchor(...p,g.data?'Data':'Ratio');
    const start=anchor(g.start),end=anchor(g.end);if(!start||!end)throw Error('This chart does not support these annotation coordinates.');
    const line={color:{r:.235,g:.235,b:.235,a:1},width:1.5,style:'Solid'},rich={segments:segments('Text'),color:{r:.137,g:.176,b:.235,a:1},font_size:16,font:''};let geometry;
    if(g.tool==='text')geometry={Text:{anchor:end,text:rich,box_style:null}};
    else if(g.tool==='arrow')geometry={Arrow:{from:start,to:end,style:{line,head_length:10,head_width:8},text:null}};
    else {const axis=g.tool.startsWith('h')?'Y':'X',key=axis==='X'?'x':'y',a=chart.pointerToAnchor(x,y,'Data')?.Data?.[key],b=chart.pointerToAnchor(u,v,'Data')?.Data?.[key];if(!Number.isFinite(a)||!Number.isFinite(b))throw Error('This direction has no value axis.');
      if(g.tool.endsWith('line'))geometry={ReferenceLine:{axis,value:b,style:line,label:null}};else{if(a===b){cancelDrawing();return;}geometry={Span:{axis,from:Math.min(a,b),to:Math.max(a,b),fill:{r:.149,g:.388,b:.678,a:.176}}};}}
    const item={id:`annotation_${crypto.randomUUID()}`,kind:geometry};
    if(g.tool==='text'){cancelDrawing();beginInline(item,g.end);return;}
    chart.addAnnotation(item);chart.setAnnotationsVisible(true);chart.setActiveLayer('Annotations');
    const state=snapshot(),index=(kind?state[kind]:state.config).annotations.items.length-1;chart.selectAnnotation(item.id);
    selected=kind?`annotation_${index}`:`annotation:${item.id}`;inspectorTarget=null;inspectorLayer=null;
    cancelDrawing();showProperties();dirty=true;commit();
  }
  root.querySelector('[data-draw]').addEventListener('click',e=>{drawingPalette.hidden=!drawingPalette.hidden;e.currentTarget.setAttribute('aria-pressed',String(!drawingPalette.hidden));cancelDrawing();});
  for(const button of root.querySelectorAll('[data-tool]'))button.addEventListener('click',()=>{cancelDrawing();drawingTool=button.dataset.tool;layoutMode(false);drawingUI();canvas.focus();});
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&drawingTool!=='select'){e.preventDefault();e.stopPropagation();cancelDrawing();}},true);
  canvas.addEventListener('lostpointercapture',()=>{if(drawingGesture&&!drawingGesture.released)cancelDrawing();});
  const blurDrawing=()=>{if(chooser)enqueue(cancelChooser);if(drawingGesture&&!drawingGesture.released)cancelDrawing();};
  window.addEventListener('blur',blurDrawing);
  function rendererTarget(target){if(kind||!target?.startsWith('annotation:'))return target;const index=local.config.annotations?.items?.findIndex(v=>'annotation:'+v.id===target);return index>=0?`annotation_${index}`:target;}
  function hostTarget(target){if(kind)return target;const index=/^annotation_(\d+)$/.exec(target??'')?.[1],item=index===undefined?null:local.config.annotations?.items?.[Number(index)];return item?'annotation:'+item.id:target;}

  function showProperties(open=true){root.querySelector('.figgy-properties').hidden=!open;if(open)navigateTree(true);}
  function layoutMode(enabled){if(!enabled&&kind&&chart&&selected==='data_area')enqueue(()=>{chart.clearSelection();selected=null;dirty=true;commit();});root.querySelector('[data-area]').checked=enabled;root.querySelector('[data-layout]').setAttribute('aria-pressed',String(enabled));root.querySelector('[data-select]').setAttribute('aria-pressed',String(!enabled));}
  let inputAt=null,busy=0,startInit,pendingFrame=null,frameError=null;
  let queuedOperations=0,operationSequence=0;
  // Optional CI diagnostics. Never read the WASM chart or wait on GPU work.
  function diagnostics(){return {kind:kind??'cartesian',busy,queued:queuedOperations,
    dirty,frame_pending:!!pendingFrame,frame_error:frameError?String(frameError):null,
    edit_inflight:inflight?.sequence??null,edit_pending:!!pending,accepted_revision:model.get('state').revision,local_revision:revision,
    canvas:[canvas.width,canvas.height],disposed};}
  function trace(stage,details={}){try{globalThis.__figgyTrace?.(stage,{client,...diagnostics(),...details});}catch{}}
  const requested=new Promise(resolve=>{startInit=resolve;});
  let initializedResolve,initializedReject;
  const initialized=new Promise((resolve,reject)=>{initializedResolve=resolve;initializedReject=reject;});
  initialized.catch(()=>{});
  const fail=e=>{error.textContent=String(e?.message ?? e);stats.last_error=error.textContent;};
  const enqueue=(fn,propagate=false)=>{
    const operationId=++operationSequence;queuedOperations++;trace('queue.enqueued',{operationId});
    const operation=queue.then(async()=>{queuedOperations--;if(disposed)throw Error('Widget disposed');busy++;trace('queue.started',{operationId});try{return await fn();}finally{busy--;trace('queue.finished',{operationId});}});
    queue=operation.catch(fail);return propagate?operation:queue;
  };
  function snapshot(){if(kind)return {...clone(local),renderer_version:rendererVersion,[kind]:JSON.parse(chart.getDocumentJson())};return {...clone(local),schema_version:local.schema_version,renderer_version:rendererVersion,config:clone(previewOriginal??JSON.parse(chart.getConfigJson())),series:JSON.parse(chart.getSeriesJson()),...(background ? {background:clone(background)} : {})};}
  function clearColor(color){const c=color ?? {r:1,g:1,b:1,a:1};chart.setClearColor(c);background=clone(color ?? null);}
  // Browser edits can reach the WASM rasterizer before the kernel ack.
  // Use the native validator's pixel fields and limits on that path too.
  const limits=model.get('_render_limits');
  const pixelSizeKeys=new Set(limits.pixel_size_keys);
  function checkNumbers(value,path='settings'){
    if(typeof value==='number' && !Number.isFinite(value))throw Error(`${path} must be finite`);
    if(!value || typeof value!=='object')return;
    const rgba=owns(value,'r') && Object.keys(value).length===4 && ['g','b','a'].every(k=>owns(value,k));
    for(const [key,item] of Object.entries(value)){
      const next=`${path}.${key}`;
      if(typeof item==='number'){
        if(rgba && (item<0 || item>1))throw Error(`${next} must be in [0, 1]`);
        if(key==='font_size'){
          if(item<=0)throw Error(`${next} must be greater than 0 pixels`);
          if(item>limits.glyph_px && Array.isArray(value.segments)
              && value.segments.some(s=>typeof s?.text==='string' && s.text.trim())){
            throw Error(`${next} exceeds the renderer glyph limit of ${limits.glyph_px} pixels`);
          }
        }
        if(pixelSizeKeys.has(key) || (key==='width' && owns(value,'color'))){
          if(item<0)throw Error(`${next} must be nonnegative`);
          if(item>limits.canvas_px)throw Error(`${next} exceeds the canvas limit of ${limits.canvas_px} pixels`);
        }
      }
      checkNumbers(item,next);
    }
  }
  function checkAxis(axis){
    if(![axis.min,axis.max,axis.major_spacing].every(Number.isFinite) || axis.min>=axis.max || axis.major_spacing<=0){
      throw Error('Axes require finite increasing bounds and positive tick spacing');
    }
    const log=axis.scale==='Logarithmic';
    if(log && axis.min<=0)throw Error('Logarithmic axes require positive bounds');
    const min=log?Math.log10(axis.min):axis.min, max=log?Math.log10(axis.max):axis.max;
    if(![min,max,max-min].every(v=>Number.isFinite(Math.fround(v)))){
      throw Error('Axis bounds/span exceed the f32 hi/lo representation range');
    }
  }
  function checkNumericConversion(requested,accepted,path='settings'){
    if(typeof requested==='number' && typeof accepted!=='number')throw Error(`${path} exceeds the renderer floating-point range`);
    if(requested && typeof requested==='object')for(const [key,item] of Object.entries(requested)){
      if(!accepted || !(key in accepted)){
        const omittedDefault=(key==='active_layer'&&item==='Base')||(key==='align'&&item==='Left')||(key==='draw_style'&&item?.mode==='precise'&&Object.keys(item).length===1)||(key==='picked_data'&&item===null);
        if(omittedDefault)continue;
        throw Error(`Unknown settings field: ${path}.${key}`);
      }
      checkNumericConversion(item,accepted[key],`${path}.${key}`);
    }
  }
  function install(settings){
    cancelChooser();
    if(kind){
      if(!supportedSettings(settings)||!settings[kind]||settings.series.length)throw Error('Unsupported chart settings');
      checkNumbers(settings);
      const old=snapshot();
      try{chart.setDocumentJson(JSON.stringify(settings[kind]),settings.config.chart_area.width,settings.config.chart_area.height);checkNumericConversion(settings[kind],JSON.parse(chart.getDocumentJson()));}
      catch(e){chart.setDocumentJson(JSON.stringify(old[kind]),old.config.chart_area.width,old.config.chart_area.height);throw e;}
      local=clone(settings);dirty=true;error.textContent='';return;
    }
    if(!supportedSettings(settings))throw Error('Unsupported settings/renderer version');
    checkNumbers(settings);
    const children=settings.config.subplots??[],assigned=new Set(children.flatMap(p=>p.series??[]));
    for(const [config,series] of [[settings.config,settings.series.filter(s=>!assigned.has(s.series_id))],...children.map(p=>[p.config,settings.series.filter(s=>(p.series??[]).includes(s.series_id))])]){
      const mode=config.draw_style?.mode;
      if(mode==='sketch' && series.some(s=>s.render_type.Histogram||s.render_type.Heatmap||s.render_type.Contour||s.render_type.HeatmapContour||s.render_type.Vector))throw Error('Sketch draws line, scatter and errorbar series; bars, fields and vectors are not supported');
      if(mode==='milkyway' && series.some(s=>!s.render_type.Line))throw Error('Milkyway supports line-only series; scatter and marker lines are disabled');
      if(mode==='constellation' && series.some(s=>!s.render_type.ScatterLine))throw Error('Constellation requires line series with markers');
      if(config.chart_title?.top_margin < 0)throw Error('config.chart_title.top_margin must be nonnegative; use offset_y to move the title');
      const axes=[config.top_x,config.bottom_x,config.left_y,config.right_y,config.colorbar?.axis];
      for(const overlay of config.overlays??[])axes.push(overlay.x_axis,overlay.y_axis);
      for(const axis of axes)if(axis)checkAxis(axis);
    }
    // Only a failed renderer install needs a rollback. Rejected numeric
    // input must leave even the prepared view and selection intact.
    const old=snapshot();
    try {
      if(JSON.stringify(settings.series)===JSON.stringify(old.series)){chart.setConfigJson(JSON.stringify(settings.config));}
      else{chart.set_host_state(JSON.stringify(settings.config),JSON.stringify(settings.series));}clearColor(settings.background);checkNumericConversion(settings,{...clone(settings),config:JSON.parse(chart.getConfigJson()),series:JSON.parse(chart.getSeriesJson())});
    }
    catch(e){chart.set_host_state(JSON.stringify(old.config),JSON.stringify(old.series));clearColor(old.background);local=old;throw e;}
    if(valueLabelSignature(settings)!==valueLabelSignature(old))pendingValueLabels=true;
    local={...clone(settings),config:JSON.parse(chart.getConfigJson()),series:JSON.parse(chart.getSeriesJson())};dirty=true;error.textContent='';
  }
  function post(){
    if(inflight||!pending)return;
    inflight={sequence:++sequence,settings:pending,draft:pendingDraft};
    pending=null;pendingDraft=null;
    historyControls();stats.kernel_edit_messages++;trace('edit.post',{sequence,revision});
    const message={action:'edit',client,sequence,revision,settings:inflight.settings};
    if(inflight.draft?.rendererFit)message.renderer_fit=inflight.draft.rendererFit;
    model.send(message);
  }
  function commit(draft=null){local=snapshot();pending=clone(local);pendingDraft=draft;post();properties();}
  function idle(){if(!inflight && !pending){for(const resolve of barriers.splice(0))resolve();}}
  function flush(){post();return !inflight&&!pending ? Promise.resolve() : new Promise(resolve=>barriers.push(resolve));}
  let exportedCode=model.get('state').code ?? '';
  function code(){return exportedCode;}
  const selectedData=document.createElement('section');selectedData.dataset.selectedData='';selectedData.hidden=true;
  root.querySelector('[data-advanced]').before(selectedData);
  let selectedDataKey=null;
  async function selectionDetails(){
    return await chart.selectionDetails();
  }
  async function acceptedSelectionDetails(){
    if(kind)return null;
    if(!previewOriginal)return selectionDetails();
    const preview=JSON.parse(chart.getConfigJson()).picked_data??null;
    chart.setPickedData(previewOriginal.picked_data??null);
    try{return await selectionDetails();}
    finally{chart.setPickedData(preview);}
  }
  function valueLabelSignature(state){
    const configs=[state.config,...(state.config.subplots??[]).map(p=>p.config)];
    const categories=axis=>(axis?.categories??[]).map(c=>[c.id,c.label]);
    return JSON.stringify([configs.map(c=>[categories(c.bottom_x),categories(c.left_y),c.bar_groups?.direction,(c.overlays??[]).map(o=>[categories(o.x_axis),categories(o.y_axis),o.series,o.link_x,o.link_y])]),
      state.series.flatMap(s=>Object.entries(s.render_type).filter(([kind])=>['CategoryBars','BoxPlot','Radar'].includes(kind)).map(([kind,b])=>[s.series_id,kind,s.x_column,s.y_column,b.labels?.placement,b.labels?.decimals,b.labels?.value_suffix,b.label_format,(b.overrides??[]).filter(o=>o.labels!=null||o.label_format!=null).map(o=>[o.target,o.labels,o.label_format])]))]);
  }
  let pendingValueLabels=false;
  async function formatPendingLabels(){
    if(kind||!pendingValueLabels)return;
    pendingValueLabels=false;
    const before=JSON.parse(chart.getSeriesJson());
    const after=JSON.parse(await chart.format_value_labels());
    if(!equalValue(before,after)){local=snapshot();commit();}
  }
  function selectionProperties(){
    if(kind)return;
    const reference=local.config.picked_data?.refs?.[0]??null,key=JSON.stringify(reference);
    if(key===selectedDataKey)return;
    selectedDataKey=key;selectedData.replaceChildren();selectedData.hidden=!reference;
    if(!reference)return;
    const heading=document.createElement('strong');heading.textContent='SELECTED DATA';selectedData.append(heading);
    enqueue(async()=>{
      if(key!==selectedDataKey)return;
      const value=await selectionDetails();
      if(key!==selectedDataKey)return;
      if(!value){selectedData.hidden=true;return;}
      for(const name of ['index','x_index','y_index','color_value','size_value','u','v','bin_start','bin_end','x','y','value','orientation','z','w','c','values','vertices','category_label','position','start','end','low','high','progress','state','total','q1','median','q3','mean','sample_count','whisker_low','whisker_high','red','green','blue','text','offset','role','placed','propagator','record']){
        if(value[name]===undefined)continue;
        const row=document.createElement('div');row.dataset.selectedValue=name;row.textContent=`${caption(name)}: ${value[name]}`;selectedData.append(row);
      }
      const hint=document.createElement('small');hint.textContent='Arrows: move selection · Esc: clear';selectedData.append(hint);
    });
  }
  function activePanel(state){
    const layer=state.config.active_layer;
    const index=layer?.Subplot??layer?.SubplotOverlay?.[0];
    return index===undefined?state.config:state.config.subplots[index].config;
  }
  function configOf(state){
    const cfg=activePanel(state),layer=state.config.active_layer;
    const overlay=layer?.Overlay??layer?.SubplotOverlay?.[1];
    if(overlay===undefined)return cfg;
    const view=Object.create(cfg),node=cfg.overlays[overlay];
    if(node.link_y!==true)Object.defineProperty(view,'right_y',{get:()=>node.y_axis,set:value=>node.y_axis=value});
    if(node.link_x===false)Object.defineProperty(view,'top_x',{get:()=>node.x_axis,set:value=>node.x_axis=value});
    if(node.legend)Object.defineProperty(view,'legend',{get:()=>node.legend,set:value=>node.legend=value});
    return view;
  }
  function elementName(name,state=local){
    const layer=state.config.active_layer,index=layer?.Subplot??layer?.SubplotOverlay?.[0];
    const overlay=layer?.Overlay??layer?.SubplotOverlay?.[1];
    let prefix=index===undefined?'':`subplot_${index}:`;
    if(overlay!==undefined){
      const owner=activePanel(state).overlays[overlay];
      if((owner.link_y!==true&&name.endsWith('_right'))||(owner.link_x===false&&name.endsWith('_top')))prefix+=`overlay_${overlay}:`;
    }
    return prefix+name;
  }
  const tree=root.querySelector('[data-object-tree]'),search=root.querySelector('[data-object-search]');
  const expanded=new Map();let treeSelection=null,lastTreeSignature='';
  const layerOf=state=>(kind?state[kind]:state.config).active_layer??'Base';
  const sameLayer=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function allNodes(nodes=outlineNodes,path=[]){return nodes.flatMap(node=>[{node,path:[...path,node]},...allNodes(node.children,[...path,node])]);}
  function navigateTree(reveal=false){
    if(sidebarPointer){formRefreshPending=true;return;}
    const layer=inspectorLayer??layerOf(local),target=inspectorTarget??selected??(hasPanels()||layer==='Annotations'?null:elementName('chart_title'));
    let entry=allNodes().find(v=>v.node.key===inspectorOwner&&v.node.target===target&&sameLayer(v.node.layer,layer))??allNodes().find(v=>v.node.target===target&&sameLayer(v.node.layer,layer));
    const signature=JSON.stringify([layer,target]);
    if(signature!==lastTreeSignature){
      if(entry){for(const ancestor of entry.path)expanded.set(ancestor.key,true);if(!inspectorTarget)search.value='';}
      lastTreeSignature=signature;reveal=true;
    }
    treeSelection=entry?.node.key??null;
    const query=search.value.trim().toLowerCase(),focusKey=tree.contains(document.activeElement)?document.activeElement.closest('[data-node]')?.dataset.node:null;
    const scroll=tree.scrollTop;tree.replaceChildren();
    const matches=node=>!query||`${node.label} ${node.kind} ${node.key} ${node.target??''}`.toLowerCase().includes(query)||node.children.some(matches);
    const visit=(nodes,depth)=>{for(const node of nodes){
      if(!matches(node))continue;
      const open=Boolean(query)||(expanded.get(node.key)??!node.collapsed);
      const row=document.createElement('div');row.className='figgy-tree-row';row.dataset.node=node.key;row.setAttribute('role','treeitem');row.setAttribute('aria-level',depth+1);row.setAttribute('aria-selected',String(node.key===treeSelection));row.tabIndex=-1;row.title=`${node.kind} · ${node.key}`;
      row.style.setProperty('--depth',depth);if(!node.visible)row.classList.add('figgy-object-hidden');
      if(node.target!==null)row.dataset.object=node.target;
      row.dataset.layer=JSON.stringify(node.layer);
      const toggle=document.createElement('button');toggle.className='figgy-tree-toggle';toggle.tabIndex=-1;toggle.textContent=node.children.length?(open?'▾':'▸'):'';toggle.disabled=!node.children.length;
      if(node.children.length){row.setAttribute('aria-expanded',String(Boolean(open)));toggle.setAttribute('aria-label',`${open?'Collapse':'Expand'} ${node.label}`);}
      toggle.addEventListener('click',e=>{e.stopPropagation();expanded.set(node.key,!open);navigateTree();});
      const label=document.createElement('span');label.className='figgy-tree-label';label.textContent=node.label;
      const type=document.createElement('span');type.className='figgy-tree-kind';type.textContent=['group','element','figure'].includes(node.kind)?'':node.kind;
      row.append(toggle,label,type);row.addEventListener('click',()=>{row.focus({preventScroll:true});if(node.target!==null||node.kind==='layer')chooseObject(node);else{expanded.set(node.key,!open);navigateTree();}});
      row.addEventListener('keydown',event=>{
        const rows=[...tree.querySelectorAll('[role=treeitem]')],index=rows.indexOf(row);
        if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();const next=rows[Math.max(0,Math.min(rows.length-1,index+(event.key==='ArrowDown'?1:-1)))];next.focus();return;}
        if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();expanded.set(node.key,event.key==='ArrowRight');navigateTree();return;}
        if(event.key==='Enter'||event.key===' '){event.preventDefault();if(node.target!==null||node.kind==='layer')chooseObject(node);else{expanded.set(node.key,!open);navigateTree();}}
        if(event.key==='Escape'){event.preventDefault();canvas.focus();}
      });
      tree.append(row);if(open)visit(node.children,depth+1);
    }};
    visit(outlineNodes,0);
    if(!tree.children.length){const empty=document.createElement('p');empty.className='figgy-empty';empty.textContent='No matching objects';tree.append(empty);}
    const rows=[...tree.querySelectorAll('[role=treeitem]')],active=rows.find(r=>r.dataset.node===treeSelection);
    (active??rows[0])?.setAttribute('tabindex','0');tree.scrollTop=scroll;
    if(focusKey)rows.find(r=>r.dataset.node===focusKey)?.focus({preventScroll:true});
    if(reveal&&active)active.scrollIntoView({block:'nearest',inline:'nearest'});
    const context=root.querySelector('[data-context]');context.textContent=entry?entry.path.slice(1).map(n=>n.label).join(' / '):'Click an object in the chart or tree';context.dataset.target=target??'';
  }
  search.addEventListener('input',()=>navigateTree(!search.value));
  search.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){e.preventDefault();const q=search.value.toLowerCase(),entry=allNodes().find(({node:n})=>n.target!==null&&`${n.label} ${n.kind} ${n.key} ${n.target??''}`.toLowerCase().includes(q));(entry?[...tree.querySelectorAll('[role=treeitem]')].find(r=>r.dataset.node===entry.node.key):tree.querySelector('[role=treeitem]'))?.focus();}if(e.key==='Escape'){search.value='';navigateTree();canvas.focus();}});
  function chooseObject(node){
    const target=node.target,generation=++inspectorGeneration;inspectorOwner=node.key;
    if(node.kind==='panel')expanded.set(node.key,true);
    inspectorTarget=target;inspectorLayer=node.layer;showProperties();properties(false);
    enqueue(()=>{
      if(!sameLayer(layerOf(snapshot()),node.layer)){
        const state=snapshot();(kind?state[kind]:state.config).active_layer=clone(node.layer);if(!kind)state.config.picked_data=null;install(state);wheelArea=null;
      }
      selected=target;
      if(!kind){local=snapshot();syncPanelFocus(true);}
      if(kind){const dataTarget=/^slice_/.test(target??'')||local[kind].series?.some(v=>v.id===target);if(dataTarget){chart.clearSelection();}else if(target&&target!=='figure')chart.selectDecoration(target);else chart.clearSelection();}
      else if(target?.startsWith('annotation:')){chart.selectAnnotation(target.slice('annotation:'.length));}
      else if(target!=='figure'&&!local.series.some(s=>s.series_id===target)){const bound=target?chart.decorationBounds(rendererTarget(target)):null;if(bound){chart.onPress(bound.rect[0]+bound.rect[2]/2,bound.rect[1]+bound.rect[3]/2);chart.onRelease();}}
      if(generation===inspectorGeneration){inspectorTarget=null;inspectorLayer=null;}
      dirty=true;commit();
    });
  }
  let decorationIds=[],inspectorTarget=null,inspectorLayer=null,inspectorGeneration=0,formContext='',sidebarPointer=false,formRefreshPending=false;
  root.querySelector('.figgy-properties').addEventListener('pointerdown',()=>{sidebarPointer=true;},true);
  root.querySelector('.figgy-properties').addEventListener('click',()=>{sidebarPointer=false;},true);
  const releaseSidebar=()=>setTimeout(()=>{sidebarPointer=false;if(formRefreshPending&&!disposed){formRefreshPending=false;enqueue(()=>properties());}},0);
  window.addEventListener('pointerup',releaseSidebar,true);window.addEventListener('pointercancel',releaseSidebar,true);
  fields.addEventListener('focusout',()=>setTimeout(()=>{if(formRefreshPending&&!sidebarPointer&&!disposed){formRefreshPending=false;enqueue(()=>properties());}},0));
  function properties(refresh=true){
    if(!chart)return;
    if(pointer?.moved){formRefreshPending=true;return;}
    stats.inspector_rebuilds=(stats.inspector_rebuilds??0)+1;
    let restoreControl=null;
    try{
    if(refresh){local=snapshot();if(kind)decorationIds=chart.decorations().map(d=>d.id).filter(id=>id!=='chart_title');}
    if(sidebarPointer){formRefreshPending=true;return;}
    syncPanelFocus();drawingUI();navigateTree();selectionProperties();
    const nextTarget=inspectorTarget??selected??elementName('chart_title'),nextContext=JSON.stringify([layerOf(local),nextTarget]);
    if(nextContext===formContext&&fields.contains(document.activeElement)){
      const active=document.activeElement;
      if(active.matches('textarea,input[type=text],input[type=number],input[type=search],input:not([type])')){formRefreshPending=true;return;}
      if(active.matches('select,input[type=checkbox],input[type=color]'))restoreControl={id:active.dataset.catalogField,property:active.dataset.property};
    }
    if(nextContext!==formContext)root.querySelector('.figgy-inspector-scroll').scrollTop=0;
    formContext=nextContext;inspectedTarget=nextTarget;fields.replaceChildren();
    if(hasPanels()&&selected===null&&inspectorTarget===null){const hint=document.createElement('p');hint.textContent=focusIndex()===null?'Select a chart on the canvas.':'Click a title, axis, legend or data series in the selected chart.';fields.append(hint);return;}
    if(layerOf(local)==='Annotations'&&selected===null&&inspectorTarget===null){const hint=document.createElement('p');hint.textContent='Choose an annotation in the tree or click it in the chart.';fields.append(hint);return;}
    if(inspectorLayer&&!sameLayer(inspectorLayer,layerOf(local))){const pending=document.createElement('p');pending.textContent='Selecting object…';fields.append(pending);return;}
    const target=/^(subplot_|overlay_)/.test(inspectedTarget)?inspectedTarget.split(':').pop():inspectedTarget,cfg=configOf(local);
    if(['series/','bounded/series/slice_'].some(prefix=>inspectedObject(inspectedTarget)?.id.startsWith(prefix))){root.querySelector('[data-settings]').value=JSON.stringify(local,null,2);root.querySelector('[data-code]').value=code();return;}
    const propertyLayer=clone(layerOf(local)),propertyOwners=JSON.stringify(local.identity?.panels);
    const axisTarget=!kind&&/^(axis|tick_labels)_(bottom|top|left|right)$/.exec(target);
    const axisKey=axisTarget&&side[axisTarget[2]];
    function scopedConfig(state){
      return configOf({...state,config:{...state.config,active_layer:propertyLayer}});
    }
    function axisEditBase(input){
      if(!axisKey)return ()=>null;
      let base={axis:clone(cfg[axisKey])};
      input.addEventListener('focus',()=>{
        if(JSON.stringify(local.identity?.panels)===propertyOwners){
          base={axis:clone(scopedConfig(local)[axisKey])};
        }
      });
      return ()=>base;
    }
    function applyProperty(apply,value){
      const base=snapshot(),state=clone(base);
      if(JSON.stringify(state.identity?.panels)!==propertyOwners)throw Error('stale edit: chart ownership changed; select the object again');
      const owner=kind?state[kind]:state.config,visibleLayer=owner.active_layer??'Base';
      owner.active_layer=clone(propertyLayer);
      apply(state,value);
      owner.active_layer=visibleLayer;
      install(state);commit(propertyDraft(base,snapshot()));
    }
    async function submitAxis(draft,automatic){
      for(let attempt=0;attempt<2;attempt++){
        const proposal=await enqueue(()=>{
          const state=snapshot();
          if(JSON.stringify(state.identity?.panels)!==propertyOwners)throw Error('stale edit: chart ownership changed; select the object again');
          const axis=rebasePropertyDraft(draft,scopedConfig(state)[axisKey]);
          if(!axis)throw Error('stale edit: the axis property changed; refresh and retry');
          return {target,layer:propertyLayer,axis,automatic,revision};
        },true);
        const result=await requestReplay('axis_edit',proposal);
        if(!result?.error?.startsWith('stale edit:')||attempt===1)return result;
      }
    }
    function submitProperty(apply,value,field,base,onError=()=>{}){
      const operation=controlQueue.then(async()=>{
        await queue;await flush();
        if(!axisKey)return enqueue(()=>applyProperty(apply,value),true);
        const state=clone(local);state.config.active_layer=clone(propertyLayer);
        const config=configOf(state);config[axisKey]=clone(base.axis);
        apply?.(state,value);
        const draft=propertyDraft(base.axis,config[axisKey]);
        const automatic=field==='auto_ticks'?value:field==='major_spacing'?false:null;
        const result=await submitAxis(draft,automatic);
        if(result?.error)onError();
        else if(result)base.axis=rebasePropertyDraft(draft,base.axis);
      });
      controlQueue=operation.catch(e=>{onError();fail(e);});
    }
    function field(label,value,type,apply){
      const row=document.createElement('label');row.append(document.createTextNode(label==='visible'&&target.startsWith('axis_')&&!target.startsWith('axis_title_')?'Axis line':caption(label)));const input=document.createElement('input');input.type=type;input.value=value;input.dataset.property=label;
      const base=axisEditBase(input);
      input.addEventListener('change',()=>{const value=type==='number'?Number(input.value):input.value;trace('property.changed',{field:label,type});submitProperty(apply,value,label,base());});row.append(input);fields.append(row);return input;
    }
    function color(label,value,find){
      const hex='#'+['r','g','b'].map(k=>Math.round(value[k]*255).toString(16).padStart(2,'0')).join('');
      field(label,hex,'color',(s,v)=>{const c=find(s);['r','g','b'].forEach((k,i)=>c[k]=parseInt(v.slice(i*2+1,i*2+3),16)/255);});
    }
    function choice(label,value,values,apply){
      const row=document.createElement('label');row.append(document.createTextNode(label==='visible'&&target.startsWith('axis_')&&!target.startsWith('axis_title_')?'Axis line':caption(label)));const input=document.createElement('select');input.dataset.property=label;
      for(const v of values){const opt=document.createElement('option');opt.value=v;opt.textContent=label==='label_format'?({Auto:'Automatic',Decimal:'Decimal (123.45)',Plain:'Plain number',Scientific:'Scientific (1.23e2)',Power:'Power (1.23 × 10²)',Degrees:'Degrees (90°)',Radians:'Radians (π/2)',Percent:'Percent (25%)',Timestamp:'Timestamp'}[v]):label==='tick_direction'?(v==='None'?'Hidden':v==='Both'?'Both sides':v):v==='Logarithmic'?'Logarithmic (base 10)':v;input.append(opt);}input.value=value;
      const base=axisEditBase(input);
      input.addEventListener('change',()=>submitProperty(apply,input.value,label,base(),()=>{input.value=value;}));row.append(input);fields.append(row);
    }
    function scaleControl(label,axis,find){
      choice(label,axis.scale,['Linear','Logarithmic'],(s,v)=>{find(s).scale=v;});
      const note=document.createElement('p');note.textContent='Log view omits zero and negative values; source data is preserved.';fields.append(note);
    }
    function numberFormat(style,find){
      const current=typeof style.format==='string'?style.format:Object.keys(style.format??{})[0]??'Decimal';
      const structured=['Auto','Plain','Timestamp'];
      choice('label_format',current,['Auto','Decimal','Plain','Scientific','Power','Degrees','Radians','Percent','Timestamp'],
        (state,value)=>{find(state).format=structured.includes(value)?{[value]:{}}:value;});
      if(current==='Timestamp'||current==='Plain')return;
      const digits=field('significant_digits',style.significant_digits,'number',(s,v)=>{
        if(!Number.isInteger(v)||v<1||v>15)throw Error('Significant digits must be an integer from 1 to 15');
        find(s).significant_digits=v;
      });digits.min='1';digits.max='15';digits.step='1';
    }
    function toggle(label,value,apply){const row=document.createElement('label');row.append(document.createTextNode(label==='visible'&&target.startsWith('axis_')&&!target.startsWith('axis_title_')?'Axis line':caption(label)));const input=document.createElement('input');input.type='checkbox';input.checked=value;input.dataset.property=label;const base=axisEditBase(input);input.addEventListener('change',()=>submitProperty(apply,input.checked,label,base()));row.append(input);fields.append(row);}
    function legendSeries(state){
      const cfg=activePanel(state),layer=state.config.active_layer,overlay=layer?.Overlay??layer?.SubplotOverlay?.[1];
      const index=layer?.Subplot??layer?.SubplotOverlay?.[0],children=state.config.subplots??[];
      const assigned=new Set(children.flatMap(p=>p.series??[]));
      const owned=new Set(overlay!==undefined&&cfg.overlays[overlay].legend?cfg.overlays[overlay].series:index===undefined?state.series.filter(s=>!assigned.has(s.series_id)).map(s=>s.series_id):children[index].series);
      return state.series.filter(s=>s.label&&owned.has(s.series_id));
    }
    function syncLegend(state){
      const labels=legendSeries(state),chars=configOf(state).legend.content.segments,anchors=[];
      // Read the renderer's explicit symbol fields and tabs. Text may contain
      // newlines; splitting rows on every newline would corrupt multiline labels.
      for(let i=0;i<chars.length;){
        if(chars[i].field_em==null){i++;continue;}
        const start=i;while(i<chars.length&&chars[i].field_em!=null)i++;
        while(i<chars.length&&chars[i].text===' ')i++;
        if(chars[i]?.text==='\t'){anchors.push({start,text:i+1});i++;}
      }
      if(anchors.length!==labels.length)throw Error('This custom legend layout cannot be matched to its labelled series');
      for(let i=anchors.length-1;i>=0;i--){let end=anchors[i+1]?.start??chars.length;if(i+1<anchors.length&&chars[end-1]?.text==='\n')end--;chars.splice(anchors[i].text,end-anchors[i].text,...clone(labels[i].label.segments));}
    }
    function richControls(find,key,input){
      function remember(){textRanges.set(key,[Array.from(input.value.slice(0,input.selectionStart)).length,Array.from(input.value.slice(0,input.selectionEnd)).length]);}
      input.addEventListener('select',remember);input.addEventListener('keyup',remember);input.addEventListener('mouseup',remember);
      const bar=document.createElement('div');bar.className='figgy-text-format';
      for(const [flag,label] of [['bold','B'],['italic','I'],['underline','U'],['superscript','x²'],['subscript','x₂'],['greek','αβ']]){
        const button=document.createElement('button');button.textContent=label;button.title=flag;button.dataset.format=flag;button.dataset.textTarget=key;
        const value=find(local).segments,r=textRanges.get(key),range=r&&r[0]!==r[1]?r:[0,value.length];
        button.setAttribute('aria-pressed',String(value.slice(...range).length>0&&value.slice(...range).every(s=>s[flag])));
        button.addEventListener('pointerdown',e=>e.preventDefault());
        button.addEventListener('click',()=>enqueue(()=>{const state=snapshot(),chars=find(state).segments,r=textRanges.get(key),range=r&&r[0]!==r[1]?r:[0,chars.length],part=chars.slice(...range),active=part.length>0&&part.every(s=>s[flag]);for(const char of part){char[flag]=!active;if(!active&&flag==='superscript')char.subscript=false;if(!active&&flag==='subscript')char.superscript=false;}if(key.startsWith('legend_label_'))syncLegend(state);install(state);commit();}));bar.append(button);
      }
      input.parentElement.after(bar);
    }
    function preserve(old,next){let start=0,end=0;while(start<Math.min(old.length,next.length)&&old[start].text===next[start].text){next[start]=clone(old[start]);start++;}while(end<Math.min(old.length,next.length)-start&&old.at(-1-end).text===next.at(-1-end).text){next[next.length-1-end]=clone(old.at(-1-end));end++;}return next;}
    const annotationIndex=kind?Number(/^annotation_(\d+)$/.exec(target)?.[1]??NaN):local.config.annotations?.items?.findIndex(v=>'annotation:'+v.id===target);
    if(Number.isInteger(annotationIndex)&&annotationIndex>=0){
      const owner=s=>kind?s[kind]:s.config,find=s=>owner(s).annotations.items[annotationIndex],item=find(local),name=Object.keys(item.kind)[0],geometry=item.kind[name],shape=s=>find(s).kind[name];
      toggle('visible',item.visible!==false,(s,v)=>find(s).visible=v);
      if(name==='Text'){const textKey='text';
      if(geometry[textKey]){const findText=s=>shape(s)[textKey];
      field('font',geometry[textKey].font,'text',(s,v)=>findText(s).font=v);
      field('font_size',geometry[textKey].font_size,'number',(s,v)=>findText(s).font_size=v);color('text_color',geometry[textKey].color,s=>findText(s).color);
      const input=field('text',text(geometry[textKey]),'text',(s,v)=>findText(s).segments=preserve(findText(s).segments,segments(v)));richControls(findText,inspectedTarget,input);}
      }
      for(const key of (name==='ReferenceLine'?['value']:name==='Span'?['from','to']:[]))field(key,geometry[key],'number',(s,v)=>shape(s)[key]=v);
      for(const key of ['anchor','from','to'])if(geometry[key]&&typeof geometry[key]==='object'){
        const unit=Object.keys(geometry[key])[0];if(!geometry[key][unit]||typeof geometry[key][unit]!=='object')continue;
        const note=document.createElement('p');note.textContent=`${caption(key)} · ${unit.toLowerCase()} coordinates`;fields.append(note);
        for(const dimension of ['x','y'])field(`${key}_${dimension}`,geometry[key][unit][dimension],'number',(s,v)=>shape(s)[key][unit][dimension]=v);
      }
      const textKey=name==='ReferenceLine'?'label':'text';
      if(name==='Arrow'||name==='ReferenceLine')toggle('show_label',!!geometry[textKey],(s,v)=>shape(s)[textKey]=v?{segments:segments('Label'),color:{r:.15,g:.18,b:.23,a:1},font_size:16,font:''}:null);
      if(name!=='Text'){
      if(geometry[textKey]){const findText=s=>shape(s)[textKey];
      field('font',geometry[textKey].font,'text',(s,v)=>findText(s).font=v);
      field('font_size',geometry[textKey].font_size,'number',(s,v)=>findText(s).font_size=v);color('text_color',geometry[textKey].color,s=>findText(s).color);
      const input=field('text',text(geometry[textKey]),'text',(s,v)=>findText(s).segments=preserve(findText(s).segments,segments(v)));richControls(findText,inspectedTarget,input);}
      }
      if(geometry.fill){color('fill',geometry.fill,s=>shape(s).fill);field('opacity',geometry.fill.a,'number',(s,v)=>shape(s).fill.a=v);}
      const style=name==='Arrow'?geometry.style?.line:geometry.style,styleOf=s=>name==='Arrow'?shape(s).style.line:shape(s).style;
      if(style){color('color',style.color,s=>styleOf(s).color);field('line_width',style.width,'number',(s,v)=>styleOf(s).width=v);}
      if(name==='Arrow')for(const key of ['head_length','head_width'])field(key,geometry.style[key],'number',(s,v)=>shape(s).style[key]=v);
      if(style)choice('line_style',style.style,model.get('line_styles'),(s,v)=>styleOf(s).style=v);
      if(name==='Text'){toggle('text_box',!!geometry.box_style,(s,v)=>shape(s).box_style=v?{fill:{r:1,g:1,b:1,a:.9},border_color:{r:.23,g:.23,b:.23,a:1},border_width:1,padding:4}:null);if(geometry.box_style){color('box_fill',geometry.box_style.fill,s=>shape(s).box_style.fill);color('border_color',geometry.box_style.border_color,s=>shape(s).box_style.border_color);for(const key of ['border_width','padding'])field(key,geometry.box_style[key],'number',(s,v)=>shape(s).box_style[key]=v);}}
      const remove=document.createElement('button');remove.textContent='Delete annotation';remove.dataset.deleteAnnotation='';remove.addEventListener('click',()=>enqueue(()=>{const state=snapshot();owner(state).annotations.items.splice(annotationIndex,1);if(kind)state[kind].decorations.selected=null;selected=null;inspectorTarget=null;install(state);commit();}));fields.append(remove);
      root.querySelector('[data-settings]').value=JSON.stringify(local,null,2);return;
    }
    if(kind){
      const c=local[kind];
      if(boundedView){
        const range=c.value_range??boundedView.range;
        const heading=document.createElement('strong');heading.textContent=boundedView.axis==='radius'?'Radial range':'Value axis range';fields.append(heading);
        toggle('auto_range',c.value_range==null,(s,v)=>s[kind].value_range=v?null:clone(range));
        for(const [i,name] of ['range_min','range_max'].entries())field(name,range[i],'number',(s,v)=>{s[kind].value_range=clone(s[kind].value_range??range);s[kind].value_range[i]=v;});
        const hint=document.createElement('p');hint.textContent='Wheel over plot: zoom values · Fit: automatic range';fields.append(hint);
      }
      field('font',c.font_family,'text',(s,v)=>s[kind].font_family=v);
      field('font_size',c.font_size,'number',(s,v)=>s[kind].font_size=v);
      field('title',c.title,'text',(s,v)=>{s[kind].title=v;if(s[kind].chart_title)s[kind].chart_title.text.segments=segments(v);});
      if(kind==='radial'){
        choice('material',c.style.material,['Flat','Matte','Ceramic','BrushedMetal','Paper','Wood','SatinMetal','Toon','Enamel','Hatch','Pearl'],(s,v)=>s.radial.style.material=v);
        for(const name of ['tilt_degrees','depth','texture_strength','texture_scale','roughness','gloss','gap_degrees','inner_corner','outer_corner'])field(name,c.style[name],'number',(s,v)=>s.radial.style[name]=v);
        toggle('shadow',c.style.shadow,(s,v)=>s.radial.style.shadow=v);
        choice('labels',c.labels,['None','Inside','Outside'],(s,v)=>s.radial.labels=v);
        if(c.kind?.Donut)field('inner_radius',c.kind.Donut.inner_radius,'number',(s,v)=>s.radial.kind.Donut.inner_radius=v);
        const selectedSlice=/^slice_(\d+)_(\d+)$/.exec(target);
        const t=selectedSlice?{group:Number(selectedSlice[1]),index:Number(selectedSlice[2])}:c.interaction.selected;
        if(t){const find=s=>{let ring=s.radial.slices;if(ring.some(n=>n.children?.length)){for(let g=0;g<t.group;g++)ring=ring.flatMap(n=>n.children??[]);return ring[t.index];}return t.group?s.radial.split.children[t.index]:ring[t.index];};const item=find(local);
          field('label',item.label,'text',(s,v)=>{find(s).label=v;delete find(s).text;});field('value',item.value,'number',(s,v)=>{find(s).value=v;const clear=nodes=>nodes.forEach(n=>{delete n.text;clear(n.children??[]);});clear(s.radial.slices);});field('explode',item.explode,'number',(s,v)=>find(s).explode=v);color('color',item.color,s=>find(s).color);
        }
      }else{
        for(const name of (kind==='radar'?[]:['category_title','value_title']))field(name,c[name],'text',(s,v)=>s[kind][name]=v);
        for(const name of ['grid','legend'])toggle(name,c[name],(s,v)=>s[kind][name]=v);
        const item=c.series.find(s=>s.id===target)||c.series.find(s=>s.id===c.selected?.series_id);
        if(item){const find=s=>s[kind].series.find(v=>v.id===item.id);field('label',item.label,'text',(s,v)=>find(s).label=v);color('color',item.color,s=>find(s).color);
          if(c.selected && kind==='categorical'){const i=c.categories.findIndex(v=>v.id===c.selected.category_id);field('value',item.values[i],'number',(s,v)=>find(s).values[i]=v);}
        }
      }
      root.querySelector('[data-settings]').value=JSON.stringify(local,null,2);root.querySelector('[data-code]').value=code();return;
    }
    if(target.startsWith('colorbar'))return;
    const visibility=target==='chart_title'?['chart_title','visible']:target==='legend'?['legend','visible']:target==='colorbar'?['colorbar','visible']:target.startsWith('axis_title_')?[side[target.slice(11)],'title_option','visible']:target.startsWith('tick_labels_')?[side[target.slice(12)],'label_style','visible']:target.startsWith('axis_')?[side[target.slice(5)],'line_visible']:null;
    if(visibility){const read=s=>visibility.slice(0,-1).reduce((n,k)=>n?.[k],configOf(s)),isTitle=target==='chart_title'||target.startsWith('axis_title_');if(read(local))toggle('visible',read(local)[visibility.at(-1)]&&(!isTitle||Boolean(text(read(local).text).trim())),(s,v)=>{if(isTitle)titleVisibility(s,target,v);else read(s)[visibility.at(-1)]=v;});}
    let path;
    if(target==='chart_title')path=['chart_title','text'];
    else if(target.startsWith('axis_title_'))path=[side[target.slice(11)],'title_option','text'];
    else if(target==='legend')path=['legend','content'];
    if(path){const find=s=>path.reduce((n,k)=>n[k],configOf(s)),rich=find(local);
      // Show the kernel's text for this node while the browser still holds
      // the kernel's segments (it keeps "10⁻³" as typed).
      const kernel=model.get('state'),same=JSON.stringify(path.reduce((n,k)=>n?.[k],kernel.settings?.config)?.segments)===JSON.stringify(rich.segments);
      const shown=same?(kernel.texts?.[target] ?? text(rich)):text(rich);
      // Titles go through the renderer's title helpers: its super/subscript
      // mapping, and set_title's title-band fit.
      const helper={chart_title:'setTitle',axis_title_bottom:'setXTitle',axis_title_left:'setYTitle'}[target];
      if(target==='legend'){const heading=document.createElement('strong');heading.textContent='All legend entries';fields.append(heading);}
      field('font',rich.font,'text',(s,v)=>find(s).font=v);
      field('font_size',rich.font_size,'number',(s,v)=>find(s).font_size=v);color('color',rich.color,s=>find(s).color);
      if(target==='legend'){const heading=document.createElement('p');heading.textContent='Legend entries · select characters to format them';fields.append(heading);}
      if(target==='legend')for(const [index,item] of legendSeries(local).entries()){
        const findLabel=s=>s.series.find(v=>v.series_id===item.series_id).label,key=`legend_label_${item.series_id}`;
        const input=field(key,text(item.label),'text',(s,v)=>{findLabel(s).segments=preserve(findLabel(s).segments,segments(v));syncLegend(s);});input.parentElement.firstChild.textContent=`Entry ${index+1}`;richControls(findLabel,key,input);
      }
      if(target!=='legend'){const textInput=field('text',shown,'text',(s,v)=>{
        if(!helper||local.config.subplots?.length||local.config.overlays?.length){find(s).segments=preserve(find(s).segments,segments(v));return;}
        const old=clone(find(s).segments);chart[helper](v);const live=JSON.parse(chart.getConfigJson());
        if(target==='chart_title')configOf(s).chart_title=live.chart_title;else find(s).segments=path.reduce((n,k)=>n[k],live).segments;find(s).segments=preserve(old,find(s).segments);
      });
      richControls(find,inspectedTarget,textInput);}
      choice('align',rich.align??'Left',['Left','Center','Right'],(s,v)=>find(s).align=v);
    }else if(target.startsWith('axis_')){const key=side[target.slice(5)];
      const automatic=inspectedObject(inspectedTarget)?.fields.find(field=>field.id==='Layout and appearance/auto_ticks')?.value;
      toggle('auto_ticks',automatic??true);
      scaleControl('axis_scale',cfg[key],s=>configOf(s)[key]);
      toggle('tick_labels_visible',cfg[key].label_style.visible,(s,v)=>configOf(s)[key].label_style.visible=v);
      toggle('ticks_visible',cfg[key].tick!=='None',(s,v)=>configOf(s)[key].tick=v?'Outside':'None');
      choice('tick_direction',cfg[key].tick,['None','Outside','Inside','Both'],(s,v)=>configOf(s)[key].tick=v);
      numberFormat(cfg[key].label_style,s=>configOf(s)[key].label_style);
      for(const name of ['min','max','major_spacing','line_width'])field(name,cfg[key][name],'number',(s,v)=>{configOf(s)[key][name]=v;});color('color',cfg[key].line_color,s=>configOf(s)[key].line_color);
    }else if(target.startsWith('tick_labels_')){const key=side[target.slice(12)];field('label_font',cfg[key].label_style.label_font,'text',(s,v)=>configOf(s)[key].label_style.label_font=v);field('font_size',cfg[key].label_style.font_size,'number',(s,v)=>configOf(s)[key].label_style.font_size=v);color('color',cfg[key].label_style.color,s=>configOf(s)[key].label_style.color);numberFormat(cfg[key].label_style,s=>configOf(s)[key].label_style);}
    root.querySelector('[data-settings]').value=JSON.stringify(local,null,2);root.querySelector('[data-code]').value=code();
    }finally{
      catalogProperties();
      if(restoreControl){const control=[...fields.querySelectorAll('input,select')].find(v=>restoreControl.id?v.dataset.catalogField===restoreControl.id:v.dataset.property===restoreControl.property);control?.focus({preventScroll:true});}
    }
  }
  function inspectedObject(target){
    const matches=v=>v.target===target&&(target==='figure'||sameLayer(v.layer,layerOf(local)));
    const picked=local.config.picked_data?.refs?.some(v=>v.series_id===target)||(kind&&local[kind].selected?.series_id===target);
    return propertyCatalog.find(v=>v.id===inspectorOwner&&matches(v))??(picked?propertyCatalog.find(v=>(v.id.startsWith('series/')||v.id.startsWith('bounded/series/'))&&matches(v)):null)??propertyCatalog.find(matches);
  }
  const propertySections=new Map();
  function catalogProperties(){
    if(sidebarPointer||fields.contains(document.activeElement)||fields.querySelector('[data-catalog]'))return;
    const target=inspectorTarget??selected??elementName('chart_title');
    const object=hasPanels()&&focusIndex()===null&&target!=='figure'?null:inspectedObject(target);
    resetEdits.hidden=!object?.actions?.includes('reset_edits');
    if(!object)return;
    const primary=object.id.startsWith('series/')||object.id.startsWith('bounded/series/slice_')||object.id.startsWith('figure/')||target.split(':').at(-1).startsWith('colorbar'),covered=new Set([...fields.querySelectorAll('[data-property]')].map(v=>v.dataset.property));
    const container=document.createElement('div');container.dataset.catalog='';
    const groups=new Map();
    for(const field of object.fields){
      const key=field.path.split('/').at(-1);
      if(!primary&&(covered.has(key)||(key==='scale'&&covered.has('axis_scale'))||(key==='tick'&&covered.has('tick_direction'))||(key==='format'&&covered.has('label_format'))||(key==='segments'&&covered.has('text'))||(key==='style'&&covered.has('annotation_line_style'))))continue;
      if(!groups.has(field.group))groups.set(field.group,[]);groups.get(field.group).push(field);
    }
    let groupIndex=0;
    for(const [group,entries]of groups){
      const section=document.createElement('details');section.dataset.propertySection=group;
      const sectionKey=JSON.stringify([object.id,group]),defaultOpen=(primary&&groupIndex++<2)||['Figure size','Panel geometry','Plot area'].includes(group);
      section.open=propertySections.get(sectionKey)??defaultOpen;
      section.addEventListener('toggle',()=>propertySections.set(sectionKey,section.open));
      const heading=document.createElement('summary');heading.textContent=group;section.append(heading);
      for(const field of entries){
        if(field.kind==='rectangle'){
          const current=field.value.length?field.value:(kind?chart.decorations().find(d=>d.id==='data_area')?.rect:null);
          if(!current)continue;
          const inputs=[];
          for(const [i,key]of ['x','y','width','height'].entries()){
            const row=document.createElement('label');row.textContent=caption(key);const input=document.createElement('input');input.type='number';input.step='any';input.value=current[i];input.dataset.layoutComponent=key;inputs.push(input);
            input.addEventListener('change',()=>replayEdit('property',{object_id:object.id,property_id:field.id,value:inputs.map(v=>Number(v.value)),base_value:field.value}));row.append(input);section.append(row);
          }
          continue;
        }
        if(field.kind==='action'){
          const button=document.createElement('button');button.textContent=field.label;button.dataset.catalogField=field.id;
          button.addEventListener('click',()=>replayEdit('property',{object_id:object.id,property_id:field.id,value:true,base_value:field.value}));section.append(button);continue;
        }
        const row=document.createElement('label');row.append(document.createTextNode(field.label));
        const input=document.createElement(field.kind==='choice'?'select':'input');
        input.dataset.catalogField=field.id;
        const key=field.path.split('/').at(-1);
        input.dataset.property=({'Color scale/axis/scale':'color_scale','Color scale/axis/min':'vmin','Color scale/axis/max':'vmax'})[field.id]??(key==='segments'?'text':key==='format'?'label_format':primary&&['line_color','point_color'].includes(key)&&!container.querySelector('[data-property=color]')?'color':key);
        let base=clone(field.value);
        input.addEventListener('focus',()=>{base=clone(propertyCatalog.find(v=>v.id===object.id)?.fields.find(v=>v.id===field.id)?.value??field.value);});
        if(field.kind==='choice')for(const value of field.choices_ref==='columns'?[...field.choices,...propertyColumns]:field.choices){const option=document.createElement('option');option.value=value;option.textContent=field.group==='Shared axes'&&value===''?'Independent':field.id.endsWith('/source')||field.id.startsWith('Figure grid/slot/')?value:caption(value);input.append(option);}
        if(field.kind==='boolean'){input.type='checkbox';input.checked=field.value;}
        else if(field.kind==='color'){input.type='color';input.value='#'+['r','g','b'].map(k=>Math.round(field.value[k]*255).toString(16).padStart(2,'0')).join('');}
        else{if(input.tagName==='INPUT')input.type=field.kind==='number'?'number':'text';input.value=field.kind==='json'?JSON.stringify(field.value):field.kind==='numbers'?field.value.join(', '):field.value;if(field.kind==='number')input.step=field.integer?'1':'any';}
        function submit(){try{
          let value=field.kind==='boolean'?input.checked:field.kind==='number'?Number(input.value):field.kind==='numbers'?input.value.split(/[,;\s]+/).filter(Boolean).map(Number):input.value;
          if(field.kind==='color')value={...base,...Object.fromEntries(['r','g','b'].map((k,i)=>[k,parseInt(input.value.slice(1+i*2,3+i*2),16)/255]))};
          if(field.kind==='json')value=JSON.parse(input.value);
          if((typeof value==='number'&&!Number.isFinite(value))||(field.kind==='numbers'&&value.some(v=>!Number.isFinite(v))))throw Error('Enter finite numbers');
          replayEdit('property',{object_id:object.id,property_id:field.id,value,base_value:()=>base}).then(result=>{if(result?.ok&&result.value!==undefined)base=clone(result.value);});
        }catch(e){fail(e);}}
        if(field.kind==='choice'){input.title=input.value;input.addEventListener('change',()=>input.title=input.value);}
        input.addEventListener('change',submit);row.append(input);section.append(row);
        if(field.kind==='color'){
          const opacityRow=document.createElement('label');opacityRow.textContent=field.label+' opacity';const alpha=document.createElement('input');alpha.type='number';alpha.min=0;alpha.max=1;alpha.step=.05;alpha.value=field.value.a;alpha.dataset.catalogAlpha=field.id;
          let colorBase=clone(field.value);alpha.addEventListener('focus',()=>{colorBase=clone(propertyCatalog.find(v=>v.id===object.id)?.fields.find(v=>v.id===field.id)?.value??field.value);});
          alpha.addEventListener('change',()=>replayEdit('property',{object_id:object.id,property_id:field.id,value:{...colorBase,a:Number(alpha.value)},base_value:()=>colorBase}).then(result=>{if(result?.ok&&result.value!==undefined)colorBase=clone(result.value);}));opacityRow.append(alpha);section.append(opacityRow);
        }
      }
      container.append(section);
    }
    for(const text of object.notices){const note=document.createElement('p');note.className='figgy-property-note';note.textContent=text;container.append(note);}
    fields.append(container);
  }
  function displaySize(){const rect=canvas.getBoundingClientRect(),dpr=devicePixelRatio||1;return [Math.max(1,Math.round(rect.width*dpr)),Math.max(1,Math.round(rect.height*dpr))];}
  function resizeSurface(){const [width,height]=displaySize();if(canvas.width===width&&canvas.height===height)return false;const previous=[canvas.width,canvas.height];canvas.width=width;canvas.height=height;wheelArea=null;chart.resize(width,height);positionInline();dirty=true;trace('surface.resized',{previous});return true;}
  let resizeQueued=false;
  function resize(){if(!chart || disposed)return;const [width,height]=displaySize();if(!resizeQueued&&(canvas.width!==width||canvas.height!==height)){resizeQueued=true;enqueue(()=>{try{return resizeSurface();}finally{resizeQueued=false;}});}}
  function showAnnotationWarning(){
    // A skipped item is still editable. Use the renderer's frame decision
    // instead of guessing the extents of a text box from its anchor.
    const owner=kind?local[kind]:local.config;
    const warnings=owner?.annotations?.items?.length?chart.annotationWarnings():[];
    let message='';
    if(warnings.length){
      const {id,index,reason}=warnings[0];
      const name=id?`“${id}”`:`#${index+1}`;
      const hint={
        OutOfRange:'Move it inside the panel, reduce its size or adjust the axis range.',
        NoValueAxis:'Use ratio coordinates on this chart.',
        NonFinite:'Use finite coordinates.',
        EmptyText:'Add text to display it.',
      }[reason]??'Check its position and content.';
      message=`Skipped annotation ${name}. ${hint}`;
      if(warnings.length>1)message+=` (+${warnings.length-1} more)`;
    }
    if(annotationWarning.textContent!==message)annotationWarning.textContent=message;
  }
  function recordFrame(){
    syncPanelFocus();
    if(kind)local=snapshot();
    else{
      // Selection rectangles include the model's 2px handle padding.
      const r=bounds();
      wheelArea=[r[0]+2,r[1]+2,r[2]-4,r[3]-4];
    }
    showAnnotationWarning();
    dirty=false;
    stats.surface_frames++;
  }
  async function readyDisplayedFrame(){
    await formatPendingLabels();
    if(disposed)throw Error('Widget disposed');
    resizeSurface();
    do{trace('ready_frame.started');await chart.firstFrameReady();trace('ready_frame.completed');if(disposed)throw Error('Widget disposed');recordFrame();}while(resizeSurface());
  }
  const observer=new ResizeObserver(()=>{resize();positionInline();});
  let pixelRatio=devicePixelRatio||1;
  const position=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];};
  async function waitForFrame(){
    trace('display_wait.started');
    if(frameError)throw frameError;
    await pendingFrame;
    if(disposed)throw Error('Widget disposed');
    if(frameError)throw frameError;
    trace('display_wait.completed');
  }
  function frame(now=0){if(disposed)return;
    // DPR can change without a CSS resize or a media-query change event. Read
    // only the scalar each frame; measure layout through the common resize path
    // only when the scale changes.
    const nextPixelRatio=devicePixelRatio||1;
    if(nextPixelRatio!==pixelRatio){pixelRatio=nextPixelRatio;resize();positionInline();}
    if(kind&&chart&&!busy&&!pendingFrame&&!frameError)enqueue(async()=>{const decoration=hoverPoint?await chart.hit_decoration(...hoverPoint,root.querySelector('[data-area]').checked):null;const p=decoration||pointer?null:hoverPoint;if(await chart.hover(p?.[0],p?.[1],Math.min((now-lastFrame)/1000,0.1)))dirty=true;lastFrame=now;});
    if(chart&&!busy&&!pendingFrame&&!frameError&&(dirty||(!kind&&!chart.frameComplete())))enqueue(async()=>{
      await formatPendingLabels();
      if((!dirty&&(kind||chart.frameComplete()))||pendingFrame||frameError)return;
      try{
        chart.frame();
        trace('display.submitted');
        if(inputAt!==null){stats.last_input_to_submit_ms=performance.now()-inputAt;inputAt=null;}
        recordFrame();
        // GPU completion owns no chart borrow and must not hold the edit/ack
        // queue. Only further display submissions wait for this fence.
        const completion=Promise.resolve(chart.gpu_ready()).catch(e=>{
          frameError=e;trace('display.failed',{error:String(e)});if(!disposed)fail(e);throw e;
        }).finally(()=>{if(pendingFrame===completion)pendingFrame=null;trace('display.settled');});
        pendingFrame=completion;
        completion.catch(()=>{}); // Export/prepare also observe the rejection.
      }catch(e){frameError=e;throw e;}
      // Later edits may set dirty while the GPU runs. Completion never clears it.
    });
    raf=requestAnimationFrame(frame);
  }
  let pdfLibrary=null;
  async function physicalExport(data,format){
    const dpi=model.get('state').dpi??96,factor=96/dpi;
    if(format==='png'||factor===1)return data;
    if(format==='svg'){
      const text=new TextDecoder().decode(data),doc=new DOMParser().parseFromString(text,'image/svg+xml');
      if(doc.querySelector('parsererror'))throw new Error('Invalid SVG export');
      for(const key of ['width','height']){
        const value=doc.documentElement.getAttribute(key);
        if(!value?.endsWith('pt'))throw new Error('SVG export has no physical page size');
        doc.documentElement.setAttribute(key,`${parseFloat(value)*factor}pt`);
      }
      return new TextEncoder().encode(new XMLSerializer().serializeToString(doc));
    }
    if(!pdfLibrary){
      const url=URL.createObjectURL(new Blob([model.get('pdf_js')],{type:'text/javascript'}));
      pdfLibrary=import(url).finally(()=>URL.revokeObjectURL(url));
    }
    const {PDFDocument}=await pdfLibrary,doc=await PDFDocument.load(data,{updateMetadata:false});
    for(const page of doc.getPages())page.scale(factor,factor);
    return await doc.save({useObjectStreams:false,addDefaultPage:false});
  }
  async function exporting(scale=1,format='png',transparent=false) {
    trace('export.flush_started',{scale});
    await flushControls();
    trace('export.flush_completed');
    return enqueue(async()=>{
      cancelChooser();
      await waitForFrame();
      stats.png_exports++;
      trace('export.render_started',{scale});
      // Export on the same queue as edits and restore even on GPU errors.
      // Neither the Python document nor the widget history sees this override.
      const saved=transparent && kind ? chart.getDocumentJson() : null;
      const area=local.config.chart_area;
      try {
        if(transparent) {
          const clear={r:0,g:0,b:0,a:0};
          if(kind) chart.setDocumentJson(JSON.stringify({...JSON.parse(saved),background:clear}),area.width,area.height);
          else chart.setClearColor(clear);
        }
        const raw=format==='svg' ? new TextEncoder().encode(await chart.exportSvg(scale))
          : format==='pdf' ? await chart.exportPdf(scale) : await chart.exportPng(scale);
        const data=await physicalExport(bytes(raw),format);
        trace('export.render_completed',{bytes:data.byteLength});
        return data;
      } finally {
        if(transparent) {
          if(kind) chart.setDocumentJson(saved,area.width,area.height);
          else chart.setClearColor(background ?? {r:1,g:1,b:1,a:1});
        }
      }
    },true);
  }
  const download=data=>{const url=URL.createObjectURL(new Blob([data],{type:'image/png'})),a=document.createElement('a');a.href=url;a.download='figure.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  function onState(){enqueue(()=>{const state=model.get('state');trace('state.received',{incoming_revision:state.revision});propertyColumns=clone(state.property_columns??propertyColumns);propertyCatalog=clone(state.property_catalog??propertyCatalog);editHistory=state.edit_history??{};historyControls();outlineNodes=clone(state.outline??outlineNodes);boundedView=clone(state.bounded_view??boundedView);exportedCode=state.code ?? exportedCode;if(state.revision>revision && !inflight){
    revision=state.revision;pending=null;pendingDraft=null;
    if(!chart){local=clone(state.settings);return;}
    try {install(state.settings);properties();}
    catch(e){fail(e);model.send({action:'rejected',revision,settings:snapshot(),error:String(e)});}
  }});scheduleRendererFit();}
  function onMessage(message){
    if(message.client && message.client!==client)return;
    if(message.action==='ack')enqueue(()=>{
      trace('edit.ack',{sequence:message.sequence,incoming_revision:message.state.revision,error:message.error,has_pending:!!pending});if(message.sequence!==inflight?.sequence)return;
      // A queued full-document edit keeps its original base and stale guard.
      // Deferred form drafts have no snapshot to rebase; use the newest accepted head.
      const current=model.get('state'),accepted=(message.error||!pending)&&current.revision>message.state.revision?current:message.state;
      outlineNodes=clone(accepted.outline??outlineNodes);boundedView=clone(accepted.bounded_view??boundedView);const latest=pending,draft=inflight.draft;inflight=null;revision=accepted.revision;exportedCode=accepted.code ?? exportedCode;
      let retryError=null;
      if(message.error?.startsWith('stale edit:')&&draft&&draft.attempts<1&&!latest){
        const rebased=rebasePropertyDraft(draft,accepted.settings);
        if(rebased){
          try{install(rebased);pending=snapshot();pendingDraft={...propertyDraft(accepted.settings,pending),attempts:draft.attempts+1};trace('property.retry',{sequence:message.sequence,revision});post();properties();return;}
          catch(e){retryError=e;}
        }
      }
      if(message.error){
        pending=null;pendingDraft=null;install(accepted.settings);
        if(!draft?.rendererFit||!message.error.startsWith('stale edit:')){
          if(draft?.rendererFit)rendererFitError={request:draft.rendererFit,error:message.error};
          fail(retryError??message.error);
        }
      }
      else if(latest){pending=latest;install(latest);post();}else{install(accepted.settings);}
      propertyColumns=clone(accepted.property_columns??propertyColumns);propertyCatalog=clone(accepted.property_catalog??propertyCatalog);editHistory=accepted.edit_history??{};historyControls();properties();idle();
    });
    else if(message.action==='history_result')enqueue(()=>{
      try{
      historyBusy=false;editHistory=message.state.edit_history??{};revision=message.state.revision;
      propertyColumns=clone(message.state.property_columns??propertyColumns);propertyCatalog=clone(message.state.property_catalog??propertyCatalog);
      if(message.operation==='property'){
        const owner=propertyCatalog.find(v=>v.id===message.object_id);
        if(owner){selected=owner.target;inspectorOwner=owner.id;}else{selected=null;inspectorOwner=null;}
      }else{
        const owner=inspectorOwner&&propertyCatalog.find(v=>v.id===inspectorOwner);
        if(owner)selected=owner.target;
        else if(selected&&!propertyCatalog.some(v=>v.target===selected)){selected=null;inspectorOwner=null;}
      }
      inspectorTarget=null;
      outlineNodes=clone(message.state.outline??outlineNodes);boundedView=clone(message.state.bounded_view??boundedView);
      exportedCode=message.state.code??exportedCode;install(message.state.settings);historyControls();properties();
      if(message.error)fail(message.error);
      }catch(e){message.error=String(e);fail(e);}finally{const finish=controlFinish;controlFinish=null;finish?.(message);}
    });
    else if(['barrier','export','prepare','project_sources','selection_details'].includes(message.action)){
      const request={requestId:message.id,action:message.action};trace('request.received',request);
      // Do not block the serialized queue while waiting for an ack processed by it.
      (async()=>{const requestedAt=performance.now();try{if(message.action==='prepare')startInit();await initialized;trace('request.initialized',request);await flushControls();trace('request.queue_drained',request);await enqueue(formatPendingLabels,true);await flush();trace('request.edits_acknowledged',request);let result=null;
        if(message.action==='prepare')result=await enqueue(async()=>{
          const start=performance.now(),stages=[];let prewarmWarning=null;
          const prewarmScope=!kind&&message.full===true?'all':'chart';
          status.textContent='Preparing…';trace('prepare.started',request);
          try{
            await waitForFrame();
            if(prewarmScope==='all'){
              try{
                await chart.prewarmAllWithProgress(event=>{stages.push(event);trace('prepare.prewarm',{...request,event});});
              }catch(e){
                const reason=String(e);
                // The pinned engine can lack a contract for an unused shader.
                // Still require successful rendering of the displayed document.
                if(!/Missing checked (render|compute) prewarm contract for shader [0-9a-f]+/.test(reason))throw e;
                prewarmWarning=reason;
                trace('prepare.prewarm_incomplete',{...request,reason});
              }
            }
            await readyDisplayedFrame();
            stages.push({scope:kind??'cartesian',stage:'first-frame',phase:'Ready'});
            status.textContent='Ready';trace('prepare.completed',request);
            return {backend:'webgpu',ready:true,prewarm_scope:prewarmScope,prewarm_complete:prewarmWarning===null,prewarm_warning:prewarmWarning,
              elapsed_ms:performance.now()-requestedAt,prewarm_ms:performance.now()-start,stages,persistent_cache_supported:false};
          }catch(e){status.textContent='WebGPU failed';throw e;}
        },true);
        // sync() acknowledges accepted edits; GPU presentation belongs to prepare/export.
        // Awaiting its fence here deadlocks an editor while a slow frame is held.
        let data=null;
        if(message.action==='export')data=await exporting(message.scale,message.format??'png',message.transparent??false);
        if(message.action==='project_sources')data=await enqueue(()=>chart.read_project_sources(JSON.stringify(message.sources)),true);
        if(message.action==='selection_details')result=await enqueue(acceptedSelectionDetails,true);
        trace('response.send_started',request);model.send({action:'stats',info:stats});model.send({action:'result',id:message.id,result},{},data?[data]:[]);trace('response.sent',{...request,elapsed_ms:performance.now()-requestedAt});}catch(e){trace('request.failed',{...request,error:String(e)});model.send({action:'result',id:message.id,error:String(e)});}})();
    }
  }
  model.on('change:state',onState);model.on('msg:custom',onMessage);
  model.on('change:renderer_fit_request',scheduleRendererFit);scheduleRendererFit();
  // Present the chosen inspector immediately without borrowing the renderer.
  // Apply interaction selection in event order so older keys/picks keep their
  // original target and cannot overwrite a newer pending inspector choice.
  root.querySelector('[data-copy]').addEventListener('click',async()=>{try{await controlQueue;await queue;await flush();await enqueue(async()=>{const value=code();root.querySelector('[data-code]').value=value;root.querySelector('[data-code-panel]').open=true;try{await navigator.clipboard.writeText(value);}catch{root.querySelector('[data-code]').select();}},true);}catch(e){fail(e);}});
  function needsRadiusLabels(){
    if(kind)return false;
    const subplots=local.config.subplots??[];
    return local.series.some(spec=>{
      if(!spec.render_type.CategoryBars)return false;
      const panel=subplots.find(v=>v.series?.includes(spec.series_id))?.config??local.config;
      const polar=panel.polar;
      return polar&&(polar.radial_label_angle_degrees==null||polar.radius_labels_skipped==null);
    });
  }
  async function flushControls(){
    // A kernel layout command can schedule a radius fit while its ack is pending.
    let controls;
    do{
      controls=controlQueue;
      await controls;await queue;await flush();
    }while(controls!==controlQueue);
    if(rendererFitError&&rendererFitError.request===model.get('renderer_fit_request').id)throw Error(rendererFitError.error);
  }
  async function fitUploadedVectors({layers,factors},padding){
    const original=chart.activeLayer();
    const fit=async()=>{
      for(const layer of layers){chart.setActiveLayer(layer);await chart.autoFitAll(padding);}
      chart.setActiveLayer(original);
    };
    if(!factors.length){await fit();return;}
    // #712. Only the fit query sees signed, tail-anchored arrows. A
    // centred arrow needs two half-lengths referencing the same columns.
    const before=chart.getConfigJson(),saved=chart.getSeriesJson();
    const config=JSON.parse(before),series=JSON.parse(saved);
    const byId=new Map(series.map(s=>[s.series_id,s]));
    const owners=cfg=>[...(cfg.subplots??[]),...(cfg.overlays??[]),
      ...(cfg.subplots??[]).flatMap(panel=>panel.config.overlays??[])];
    const extra=new Set();
    for(const [id,scale,reverse] of factors){
      const item=byId.get(id),style=item.render_type.Vector.style;
      style.pivot='Tail';style.scale.Data.factor=scale;
      if(reverse==null)continue;
      const other=clone(item);
      let name='__figgy_fit_'+series.length;
      while(byId.has(name))name+='_';
      other.series_id=name;delete other.label;
      other.render_type.Vector.style.scale.Data.factor=reverse;
      for(const owner of owners(config))if(owner.series?.includes(id))owner.series.push(name);
      series.push(other);extra.add(name);
    }
    let result=before;
    try{
      chart.set_host_state(JSON.stringify(config),JSON.stringify(series));
      await fit();
      const fitted=JSON.parse(chart.getConfigJson());
      for(const owner of owners(fitted))if(owner.series)owner.series=owner.series.filter(id=>!extra.has(id));
      result=JSON.stringify(fitted);
    }finally{
      chart.set_host_state(result,saved);
    }
  }
  function scheduleRendererFit(){
    const request=model.get('renderer_fit_request'),base=model.get('state').revision;
    const key=`${request.id}:${base}`;
    if(!request.id||scheduledRendererFit===key)return;
    const fitDiagrams=request.revision===base&&request.diagram_layers.length;
    const vectors=request.revision===base&&request.vector_fit;
    if(!fitDiagrams&&!vectors&&!request.radius_panels.length)return;
    scheduledRendererFit=key;
    const stillCurrent=()=>request.id===model.get('renderer_fit_request').id&&base===model.get('state').revision;
    const operation=controlQueue.then(async()=>{
      await initialized;await queue;await flush();
      await enqueue(async()=>{
        if(!stillCurrent()||revision!==base)return;
        const before=chart.getConfigJson();
        const cells=local.identity.panels.flatMap((panel,index)=>request.radius_panels.includes(panel.id)?[index]:[]);
        try{
          if(vectors)await fitUploadedVectors(vectors,request.diagram_padding);
          if(fitDiagrams)chart.fit_host_feynman(JSON.stringify(request.diagram_layers),request.diagram_padding);
          if(cells.length&&needsRadiusLabels())await chart.fit_host_radial_labels(JSON.stringify(cells));
        }catch(error){chart.setConfigJson(before);throw error;}
        if(!stillCurrent()){chart.setConfigJson(before);return;}
        dirty=true;
        commit({rendererFit:request.id});
      },true);
      await flush();
    });
    controlQueue=operation.catch(error=>{rendererFitError={request:request.id,error:String(error)};fail(error);});
  }
  root.querySelector('[data-fit]').addEventListener('click',()=>{
    const config=local.config;
    // Use the same retained extents and single-value fit as Figure.fit().
    const cartesianXY=!kind&&!config.polar&&!config.view_3d&&!config.ternary&&!config.parallel
      &&local.series.length>0
      &&local.series.every(s=>{
        const body=Object.values(s.render_type)[0];
        return body.line||body.scatter;
      });
    const stacked = config.bar_groups?.mode === 'Stacked' && local.series.some(s=>s.render_type.CategoryBars);
    if(!kind&&(cartesianXY||stacked||config.subplots?.length||config.overlays?.length||local.series.some(s=>s.render_type.Vector||s.render_type.RangeLinks||s.render_type.EnergyLevels||Object.values(s.render_type)[0].line?.fill))){
      replayEdit('fit');return;
    }
    enqueue(async()=>{if(kind){const s=snapshot();s[kind].decorations.data_area=null;if(kind==='boxplot'||kind==='radar')s[kind].value_range=null;install(s);}
      else if(needsRadiusLabels()){chart.setConfigJson(JSON.stringify(chart.fitConfig(JSON.parse(chart.getConfigJson()),0.05)));await chart.fit_host_radial_labels();}
      else if(local.series.some(s=>s.render_type.BoxPlot||s.render_type.CategoryBars||s.render_type.RangeBars||s.render_type.Radar))chart.fitRanges();else await chart.autoFitAll(local.series.length&&local.series.every(s=>s.render_type.Heatmap||s.render_type.Contour||s.render_type.HeatmapContour)?0:0.05);
      dirty=true;commit();});
  });
  root.querySelector('[data-apply]').addEventListener('click',()=>{
    try{
      const settings=JSON.parse(calendarOriginWire(root.querySelector('[data-settings]').value,true));
      if(settings.series?.some(spec=>spec.render_type?.RangeLinks?.links?.some(row=>owns(row,'exit_offset')))){
        replayEdit('settings',{settings});
      }else enqueue(()=>{install(settings);commit();});
    }catch(error){fail(error);}
  });
  root.querySelector('[data-properties]').addEventListener('click',()=>showProperties(root.querySelector('.figgy-properties').hidden));
  root.querySelector('[data-close-properties]').addEventListener('click',()=>showProperties(false));
  root.querySelector('[data-select]').addEventListener('click',()=>{cancelDrawing();layoutMode(false);});
  root.querySelector('[data-layout]').addEventListener('click',()=>{cancelDrawing();layoutMode(true);});
  root.querySelector('[data-display-scale]').addEventListener('click',event=>{const fit=root.dataset.displayScale!=='fit';root.dataset.displayScale=fit?'fit':'actual';event.currentTarget.textContent=fit?'Actual size':'Fit width';resize();});
  const fullscreen=()=>{if(document.fullscreenElement===root)return document.exitFullscreen();return root.requestFullscreen();};
  root.querySelector('[data-fullscreen]').addEventListener('click',()=>fullscreen().catch(fail));
  const menu=document.createElement('div');menu.className='figgy-menu';menu.hidden=true;root.querySelector('.figgy-toolbar').append(menu);
  let menuKind=null;
  function titleVisibility(state,target,visible){
    const node=target==='chart_title'?state.config.chart_title:state.config[side[target.slice(11)]].title_option;
    node.visible=visible;
    if(!visible)return;
    if(!text(node.text).trim())node.text.segments=segments(labels[target]);
    if(target==='chart_title'){
      // Use the renderer's title-band helper, but preserve all existing rich segments.
      const previous=chart.getConfigJson();
      try{chart.setConfigJson(JSON.stringify(state.config));chart.setTitle(text(node.text));node.top_margin=Math.max(node.top_margin,JSON.parse(chart.getConfigJson()).chart_title.top_margin);}
      finally{chart.setConfigJson(previous);}
    }else{
      const axis=state.config[side[target.slice(11)]];
      axis.out_margin=Math.max(axis.out_margin,node.text.font_size*2);
    }
  }
  function openMenu(name){
    if(menuKind===name&&!menu.hidden){menu.hidden=true;return;}
    menuKind=name;menu.replaceChildren();menu.hidden=false;local=snapshot();
    function toggle(label,path,target=null){const row=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.dataset.visibility=label;const node=s=>path.slice(0,-1).reduce((n,k)=>n[k],s);input.checked=node(local)[path.at(-1)]&&(!target||Boolean(text(node(local).text).trim()));input.addEventListener('change',()=>enqueue(()=>{const state=snapshot();if(target)titleVisibility(state,target,input.checked);else node(state)[path.at(-1)]=input.checked;install(state);if(target&&input.checked){selected=target;showProperties();}commit();}));row.append(input,document.createTextNode(label));menu.append(row);}
    if(name==='visibility'){
      if(kind){if(kind!=='radial')for(const key of ['legend','grid'])toggle(key,[kind,key]);else{showProperties();selected='chart_title';properties();menu.hidden=true;}return;}
      for(const [label,path,target] of [['Chart title',['chart_title','visible'],'chart_title'],['Legend',['legend','visible'],null],...Object.entries(side).map(([k,v])=>[labels[`axis_title_${k}`],[v,'title_option','visible'],`axis_title_${k}`])])toggle(label,['config',...path],target);
    }else if(kind){showProperties();menu.hidden=true;}
    else{
      const specs=model.get('draw_styles'),mode=local.config.draw_style?.mode??'precise';
      for(const name of ['precise','sketch','milkyway','constellation']){const b=document.createElement('button');b.textContent=name;b.dataset.styleMode=name;b.setAttribute('aria-pressed',String(mode===name));
        const types=local.series.map(s=>Object.keys(s.render_type)[0]);b.disabled=name==='sketch'?types.some(t=>['Histogram','Heatmap','Contour','HeatmapContour'].includes(t)):name==='milkyway'?types.some(t=>t!=='Line'):name==='constellation'?types.some(t=>t!=='ScatterLine'):false;
        b.addEventListener('click',()=>enqueue(()=>{const state=snapshot();state.config.draw_style={mode:name,...Object.fromEntries(specs[name].map(p=>[p.key,p.default]))};install(state);commit();menu.hidden=true;openMenu('style');}));menu.append(b);}
      for(const spec of specs[mode]){const row=document.createElement('label'),input=document.createElement('input');input.type='number';input.min=spec.min;input.max=spec.max;input.step=spec.integer?1:.05;input.value=local.config.draw_style[spec.key];input.dataset.styleParameter=spec.key;row.append(document.createTextNode(spec.key.replaceAll('_',' ')),input);input.addEventListener('change',()=>enqueue(()=>{const value=Number(input.value);if(!Number.isFinite(value)||value<spec.min||value>spec.max||(spec.integer&&!Number.isInteger(value)))throw Error(`${spec.key} must be in ${spec.min}..${spec.max}`);const state=snapshot();state.config.draw_style[spec.key]=value;install(state);commit();}));menu.append(row);}
    }
  }
  root.querySelector('[data-style]').addEventListener('click',()=>enqueue(()=>openMenu('style')));
  root.querySelector('[data-visibility]').addEventListener('click',()=>enqueue(()=>openMenu('visibility')));
  root.addEventListener('pointerdown',e=>{if(!menu.contains(e.target)&&!e.target.closest('[data-style],[data-visibility]'))menu.hidden=true;});
  const toolbar=root.querySelector('.figgy-toolbar');
  const themeSelect=document.createElement('select');themeSelect.dataset.theme='';themeSelect.title='Theme';themeSelect.setAttribute('aria-label','Theme');
  themeSelect.add(new Option('Theme…',''));
  for(const name of model.get('theme_names')??[])themeSelect.add(new Option(name,name));
  toolbar.append(themeSelect);
  themeSelect.addEventListener('change',()=>{const name=themeSelect.value;if(name)replayEdit('theme',{name});});
  const autoLayout=document.createElement('button');autoLayout.dataset.autoLayout='';autoLayout.textContent='Auto layout';toolbar.append(autoLayout);
  autoLayout.addEventListener('click',()=>{
    if(!kind&&local.series.some(s=>s.render_type.RangeLinks)){replayEdit('layout');return;}
    enqueue(async()=>{if(kind){const doc=JSON.parse(chart.getDocumentJson());doc.decorations.data_area=null;chart.setDocumentJson(JSON.stringify(doc),local.config.chart_area.width,local.config.chart_area.height);}else{chart.fitLayout();if(needsRadiusLabels())await chart.fit_host_radial_labels();}dirty=true;commit();});
  });
  const exportFormat=document.createElement('select');
  exportFormat.dataset.exportFormat='';
  exportFormat.setAttribute('aria-label','Export format');
  for(const format of ['png','svg','pdf'])exportFormat.add(new Option(format.toUpperCase(),format));
  const exportScale=document.createElement('select');
  exportScale.setAttribute('aria-label','Export resolution scale');
  exportScale.title='Export resolution scale';
  for(const scale of [1,2,3])exportScale.add(new Option(`${scale}×`,String(scale)));
  const saveButton=root.querySelector('[data-save]');
  const saveOptions=document.createElement('div');
  saveOptions.className='figgy-export-controls';
  saveButton.before(saveOptions);
  saveOptions.append(saveButton,exportFormat,exportScale);
  exportFormat.addEventListener('change',()=>{
    const label=`Save ${exportFormat.value.toUpperCase()}`;
    saveButton.title=label;
    saveButton.setAttribute('aria-label',label);
  });
  saveButton.addEventListener('click',async()=>{
    const format=exportFormat.value;
    try{
      const data=await exporting(Number(exportScale.value),format);
      const type={png:'image/png',svg:'image/svg+xml',pdf:'application/pdf'}[format];
      const url=URL.createObjectURL(new Blob([data],{type}));
      const link=document.createElement('a');
      link.href=url;
      link.download=`figure.${format}`;
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(error){fail(error);}
  });
  const localPoint=position;
  function bounds(){const value=chart.decorationBounds(elementName('data_area'));return value?.rect??[0,0,canvas.width,canvas.height];}
  function selectPanelAt(point){
    const panels=panelsAt(point);if(focusIndex()===null&&panels.length>1){openChooser(panels.map(panelChoice),point);return;}
    const at=panelAt(point);selected=null;chart.onPress(-100,-100);chart.onRelease();chart.setPickedData(null);
    if(at!==null)setPointerLayer(baseLayer(at));
    local=snapshot();focusedPanel=at===null?null:panelId(at);observedLayer=clone(local.config.active_layer??'Base');wheelArea=null;if(at!==null&&root.querySelector('[data-area]').checked){selected=elementName('data_area');inspectorTarget=selected;showProperties();}dirty=true;commit();
  }
  canvas.addEventListener('pointerdown',e=>{if(!chart||e.button!==0)return;inspectorOwner=null;if(inlineText){finishInline(true);canvas.focus({preventScroll:true});return;}e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);const point=localPoint(e),pointSize=[canvas.width,canvas.height];
    if(drawingTool!=='select'){
      if(hasPanels()&&(focusIndex()===null||panelAt(point)!==focusIndex())){enqueue(()=>{cancelDrawing();selectPanelAt(point);});return;}
      const g={tool:drawingTool,start:point,end:point,data:root.querySelector('[data-anchor-data]').checked,area:[0,0,canvas.width,canvas.height]};drawingGesture=g;
      enqueue(()=>{if(g!==drawingGesture)return;g.panel=panelRect(0);if(!inRect(g.start,g.panel)){cancelDrawing();return;}g.area=drawingArea()??g.area;const [x,y,w,h]=g.area;if(/^[hv]/.test(g.tool)&&(g.start[0]<x||g.start[0]>x+w||g.start[1]<y||g.start[1]>y+h)){cancelDrawing();return;}previewDrawing();});return;
    }
    pointer={point,origin:point,moved:false,pan:false,target:null,handle:null};const gesture=pointer;inputAt=performance.now();enqueue(async()=>{
    await geometryFrame();
    if(!kind)chart.setSnapModifier(e.altKey);point[0]*=canvas.width/pointSize[0];point[1]*=canvas.height/pointSize[1];gesture.size=[canvas.width,canvas.height];
    const [x,y]=point;
    if(hasPanels()&&(panelAt(point)!==focusIndex()||focusIndex()===null)){
      gesture.focusOnly=true;selectPanelAt(point);return;
    }
    if(kind){
      if(await textAnnotationAt(point))chart.setActiveLayer('Annotations');
      gesture.handle=selected?chart.resizeHandle(selected,x,y):null;
      gesture.target=gesture.handle?selected:await chart.hit_decoration(x,y,root.querySelector('[data-area]').checked);
      selected=gesture.target;
      if(selected)chart.selectDecoration(selected);else{const hit=await chart.pick(x,y,true);selected=hit?(kind==='radial'?`slice_${hit.group}_${hit.index}`:hit.series_id):null;}
    }else{
      // Keep existing resize handles before probing other axis owners.
      if(selectedHandleAt(point)){chart.onPress(x,y);dirty=true;return;}
      const index=panelIndex(local.config.active_layer);
      const annotations=local.config.annotations;
      let annotation=null;
      if(annotations?.visible!==false&&annotations?.items?.length){await annotationGeometry();annotation=annotationIndex(snapshot().config,chart.hitAnnotation(x,y));}
      const hits=annotation===null?decorationsAt(point,index):[{layer:'Annotations',target:`annotation_${annotation}`}];
      const probeState=snapshot();probeState.config.active_layer=baseLayer(index);
      const original=chart.activeLayer();chart.setActiveLayer(baseLayer(index));
      const area=chart.decorationBounds(elementName('data_area',probeState))?.rect??panelRect(index);chart.setActiveLayer(original);
      const inside=inRect(point,area);
      gesture.pan=annotation===null&&hits.every(h=>h.target.endsWith('data_area'))&&inside&&!root.querySelector('[data-area]').checked;
      stats.last_pointer_hit=hits[0]?.target??null;stats.last_pointer_pan=gesture.pan;
      if(gesture.pan){
        const previousPick=JSON.parse(chart.getConfigJson()).picked_data?.refs?.[0];
        chart.onPress(-100,-100);chart.onRelease();const picks=await pickPanelCandidates(point,index);
        if(picks.length>1){gesture.choices=picks.map(dataChoice);return;}
        const picked=picks[0],old=previousPick;
        const rangeLink=picked?.ref.kind==='histogram_bin'&&local.series.some(s=>s.series_id===picked.ref.series_id&&s.render_type.RangeLinks);
        const same=picked&&!rangeLink&&!picked.ref.kind.startsWith('feynman_')&&picked.ref.kind!=='value_label'&&equalValue({...picked.ref,source_id:picked.ref.source_id??null},{...old,source_id:old?.source_id??null});
        if(picked)setPointerLayer(picked.layer);
        selected=same?null:picked?.ref.series_id??null;
        chart.setPickedData(!same&&picked?{refs:[picked.ref]}:null);
        if(picked?.ref.kind.startsWith('feynman_')){
          const ref=picked.ref;
          gesture.diagram=chart.pressFeynman(ref.series_id,ref.kind,ref.vertex_index??ref.propagator_index??ref.index,ref.part);
        }else if(rangeLink){
          gesture.diagram=chart.pressRangeLink(picked.ref.series_id,picked.ref.bin_index,picked.extent);
        }else if(picked?.ref.kind==='value_label'){
          const ref=picked.ref;
          gesture.diagram=ref.part?chart.pressEnergyLabel(ref.series_id,ref.part,ref.category_index):chart.pressValueLabel(`series:${ref.series_id}:label:${ref.category_index}`);
        }
      }else if(hits.length>1){gesture.choices=hits.map(elementChoice);return;}
      else{
        const hit=hits[0];chart.setPickedData(null);if(hit)setPointerLayer(hit.layer);
        selected=hostTarget(hit?.target??null);chart.onPress(x,y);
      }
    }
    dirty=true;properties();
  });});
  canvas.addEventListener('pointermove',e=>{if(!chart)return;const next=localPoint(e);hoverPoint=next;if(drawingGesture){const g=drawingGesture,r=/^[hv]/.test(g.tool)?g.area:g.panel;g.end=r?[Math.max(r[0],Math.min(r[0]+r[2],next[0])),Math.max(r[1],Math.min(r[1]+r[3],next[1]))]:next;previewDrawing();return;}if(!pointer)return;const gesture=pointer,nextSize=[canvas.width,canvas.height];inputAt=performance.now();enqueue(()=>{
    if(gesture.focusOnly)return;
    {next[0]*=canvas.width/nextSize[0];next[1]*=canvas.height/nextSize[1];const oldSize=gesture.size??nextSize;gesture.point=gesture.point.map((v,i)=>v*(i?canvas.height:canvas.width)/oldSize[i]);gesture.origin=gesture.origin.map((v,i)=>v*(i?canvas.height:canvas.width)/oldSize[i]);gesture.size=[canvas.width,canvas.height];}
    const distance=Math.hypot(next[0]-gesture.origin[0],next[1]-gesture.origin[1]);if(distance>=3)gesture.moved=true;
    const old=gesture.point;if(gesture.moved||(!kind&&!gesture.pan))gesture.point=next;
    if(kind){if(gesture.target&&gesture.moved&&(next[0]!==old[0]||next[1]!==old[1]))chart.dragDecoration(gesture.target,next[0]-old[0],next[1]-old[1],gesture.handle??undefined);}
    else if(gesture.diagram){if(gesture.moved)chart.onMove(next[0]-old[0],next[1]-old[1]);}
    else if(gesture.pan){
      if(gesture.moved){
        const dx=next[0]-old[0],dy=next[1]-old[1],r=bounds();
        selected=null;
        if(!activePanel(local).view_3d)stats.pan_updates=(stats.pan_updates??0)+1;
        if(!gesture.panningStarted){
          chart.setPickedData(null);
          gesture.panningStarted=true;
        }
        chart.pan_host_view(JSON.stringify(local.identity??null),dx,dy,r[2],r[3]);
      }
    }
    else if(!gesture.choices){chart.setSnapModifier(e.altKey);chart.onMove(next[0]-old[0],next[1]-old[1]);}dirty=true;
  });});
  function finishDecorationMove(){
    // The renderer fixes the document on a drag. Only a subplot that
    // actually moved should also leave its independent fitted layout.
    const index=/^subplot_(\d+):/.exec(selected??'')?.[1];
    const before=local.config.subplots?.[index]?.config;
    if(before?.layout_state!=='fitted')return;
    const config=JSON.parse(chart.getConfigJson());
    const panel=config.subplots[index].config;
    if(equalValue(panel,before))return;
    delete panel.layout_state;
    chart.setConfigJson(JSON.stringify(config));
  }
  function release(e){
    if(drawingGesture){
      const g=drawingGesture;
      if(e.type==='pointercancel'){cancelDrawing();return;}
      g.end=localPoint(e);
      g.released=true;
      enqueue(()=>finishDrawing(g));
      return;
    }
    if(!pointer)return;
    const gesture=pointer;
    pointer=null;
    enqueue(()=>{
      if(gesture.focusOnly)return;
      if(!kind){
        chart.onRelease();
        if(!gesture.pan&&!gesture.diagram&&!gesture.choices)finishDecorationMove();
        dirty=true;
      }
      if(gesture.choices&&!gesture.moved&&e.type!=='pointercancel'){
        openChooser(gesture.choices,gesture.origin);
        return;
      }
      if(selected&&!gesture.moved&&!selectedAnnotation()?.kind.Text)showProperties();
      commit();
    });
  }
  root.querySelector('.figgy-stage').addEventListener('pointerdown',e=>{if(e.target===e.currentTarget&&hasPanels())enqueue(()=>selectPanelAt([-100,-100]));});
  canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('pointerleave',()=>{hoverPoint=null;});
  function snapModifier(e){
    if(chart&&!kind&&pointer&&e.key==='Alt')enqueue(()=>{chart.setSnapModifier(e.altKey);dirty=true;});
  }
  canvas.addEventListener('keydown',snapModifier);
  canvas.addEventListener('keyup',snapModifier);
  canvas.addEventListener('wheel',e=>{
    if(chooser){e.preventDefault();return;}
    if(inlineText){e.preventDefault();return;}
    if(chart&&(kind==='radar'||(!kind&&configOf(snapshot()).polar)))return;
    if(chart&&kind&&boundedView){
      const horizontal=boundedView.axis==='x';if(horizontal?e.shiftKey&&!e.ctrlKey:e.ctrlKey&&!e.shiftKey)return;
      e.preventDefault();const point=localPoint(e),delta=e.deltaY||e.deltaX;
      enqueue(()=>{
        const area=chart.decorations().find(d=>d.id==='data_area')?.rect;if(!area)return;
        const [x,y,w,h]=area;if(point[0]<x||point[0]>x+w||point[1]<y||point[1]>y+h)return;
        const state=snapshot(),range=state[kind].value_range??boundedView.range;
        const anchor=boundedView.axis==='radius'?0:horizontal?(point[0]-x)/w:1-(point[1]-y)/h,pivot=range[0]+(range[1]-range[0])*anchor;
        const factor=Math.exp(Math.max(-12,Math.min(12,delta/(e.deltaMode===1?1:40)))*.1);
        state[kind].value_range=range.map(v=>pivot+(v-pivot)*factor);install(state);commit();
      });return;
    }
    if(!chart||kind||!wheelArea||(hasPanels()&&focusIndex()===null))return;const point=position(e),a=wheelArea;if(point[0]<a[0]||point[0]>=a[0]+a[2]||point[1]<a[1]||point[1]>=a[1]+a[3])return;e.preventDefault();inputAt=performance.now();const ctrl=e.ctrlKey,shift=e.shiftKey,delta=e.deltaY||e.deltaX,pointSize=[canvas.width,canvas.height];enqueue(()=>{
    point[0]*=canvas.width/pointSize[0];point[1]*=canvas.height/pointSize[1];
    const factor=Math.exp(Math.max(-12,Math.min(12,delta/(e.deltaMode===1?1:40)))*.1);
    const r=bounds(),x=Math.max(0,Math.min(1,(point[0]-r[0])/r[2])),y=1-Math.max(0,Math.min(1,(point[1]-r[1])/r[3]));
    if(chart.zoom_host_view(JSON.stringify(local.identity??null),factor,x,y,!shift||ctrl,!ctrl||shift)){
      dirty=true;commit();
    }
  });},{passive:false});
  canvas.addEventListener('keydown',e=>{if(!chart)return;if(e.key==='F11'){e.preventDefault();fullscreen().catch(fail);return;}if(drawingTool!=='select')return;if((e.key==='Delete'||e.key==='Backspace')&&selected&&(selected.startsWith('annotation:')||/^annotation_\d+$/.test(selected))){e.preventDefault();enqueue(()=>{const s=snapshot(),owner=kind?s[kind]:s.config,index=kind?Number(selected.slice(11)):owner.annotations.items.findIndex(v=>'annotation:'+v.id===selected);if(index>=0)owner.annotations.items.splice(index,1);if(kind)owner.decorations.selected=null;selected=null;install(s);commit();});return;}if(e.key!=='Escape'&&!e.key.startsWith('Arrow'))return;e.preventDefault();const step=e.shiftKey?10:1;enqueue(()=>{
    if(e.key==='Escape'){selected=null;focusedPanel=null;observedLayer=clone(local.config.active_layer??'Base');wheelArea=null;if(kind)chart.clearSelection();else{chart.setPickedData(null);chart.onPress(-100,-100);chart.onRelease();}}
    else{const dx=e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0,dy=e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0;
      if(kind){if(selected&&!selected.startsWith('slice_')&&!local[kind].series?.some(s=>s.id===selected))chart.dragDecoration(selected,dx,dy,undefined);else if(dx!==0)chart.stepSelection(dx,0);}
      else{
        const cfg=JSON.parse(chart.getConfigJson()),scale=panelRect(0)[2]/local.config.chart_area.width;
        if(cfg.picked_data){
          const matrix=cfg.picked_data.refs[0]?.kind==='matrix_cell';
          chart.stepSelection(matrix&&cfg.bottom_x.inverted?-dx:dx,matrix&&cfg.left_y.inverted?dy:-dy);
        }else if(selected?.startsWith('annotation:')){
          chart.dragAnnotation(selected.slice('annotation:'.length),dx*scale,dy*scale,undefined);
        }else if(selected){
          const b=chart.decorationBounds(rendererTarget(selected));
          if(b){
            chart.setSnapModifier(true);
            try{
              chart.onPress(b.rect[0]+b.rect[2]/2,b.rect[1]+b.rect[3]/2);
              chart.onMove(dx*scale,dy*scale);
              chart.onRelease();
              finishDecorationMove();
            }finally{chart.setSnapModifier(false);}
          }
        }
      }
    }dirty=true;commit();
  });});
  layoutMode(false);
  model.send({action:'mounted',client});
  (async()=>{try{
    if(!model.get('auto_prepare')){status.textContent='Not prepared';await requested;}
    if(disposed)return;
    await enqueue(async()=>{
    if(!navigator.gpu)throw Error('WebGPU is unavailable. Use a supported browser/secure origin; kernel PNG fallback requires an explicit native Figure.widget(backend="png").');
    if(!kernelModule && !model.get('wasm').byteLength)throw Error('Transfer snapshots were released. Recreate the Figure, or use retain_notebook_data=True before display.');
    const module=await loadKernel(model);if(disposed)return;
    const rectangles=[local.config.chart_area,...(local.config.subplots??[]).map(p=>p.config.chart_area)];
    const documentWidth=Math.max(...rectangles.map(r=>r.x+r.width)),documentHeight=Math.max(...rectangles.map(r=>r.y+r.height));
    root.style.setProperty('--figgy-document-width',`${documentWidth}px`);
    canvas.width=documentWidth;canvas.height=documentHeight;
    canvas.style.aspectRatio=`${canvas.width}/${canvas.height}`;
    chart=kind?await module.FiggyBoundedChart.create(canvas,kind,local[kind],local.config.chart_area.width,local.config.chart_area.height):await module.FiggyChart.create(canvas);if(!kind)chart.setPoolAutoGrowth(true);
    if(!kind){
      const getConfig=chart.getConfigJson.bind(chart),setConfig=chart.setConfigJson.bind(chart),setState=chart.set_host_state.bind(chart);
      chart.getConfigJson=()=>calendarOriginWire(getConfig(),true);
      chart.setConfigJson=config=>setConfig(calendarOriginWire(config,false));
      chart.set_host_state=(config,series)=>setState(calendarOriginWire(config,false),series);
    }
    if(disposed)return;
    const manifest=model.get('manifest'),buffers=model.get('columns');
    if(manifest.length!==buffers.length)throw Error('Transfer snapshots were released. Recreate the Figure, or use retain_notebook_data=True before display.');
    const composites=new Map();
    for(let i=0;i<manifest.length;i++){
      const spec=manifest[i],data=bytes(buffers[i]);
      // wasm-bindgen copies this input into WASM memory; upload creates GPU storage.
      const aligned=data.byteOffset%8===0?data:data.slice();
      const values=spec.dtype==='float32'?new Float32Array(aligned.buffer,aligned.byteOffset,aligned.byteLength/4):spec.dtype==='float64'?new Float64Array(aligned.buffer,aligned.byteOffset,aligned.byteLength/8):spec.dtype==='uint32'?new Uint32Array(aligned.buffer,aligned.byteOffset,aligned.byteLength/4):null;
      if(!values)throw Error(`Unsupported binary dtype: ${spec.dtype}`);
      if(spec.resource){let entry=composites.get(spec.resource);if(!entry){entry={kind:spec.kind,fields:{}};composites.set(spec.resource,entry);}entry.fields[spec.field]=values;}
      else if(spec.dtype==='float32')chart.registerColumnF32(spec.id,values);
      else chart.registerColumnF64(spec.id,values);
      stats.column_uploads++;stats.binary_upload_bytes+=data.byteLength;
    }
    for(const [id,entry]of composites){if(entry.kind==='record')chart.registerRecord(id,entry.fields);else if(entry.kind==='ragged')chart.registerRagged(id,entry.fields.values,entry.fields.offsets);else if(entry.kind==='triangles')chart.registerTriangles(id,entry.fields.indices);}
    if(!kind){
      chart.set_host_state(JSON.stringify(local.config),JSON.stringify(local.series));
      clearColor(local.background);
    }
    properties();
    // Ready covers the displayed surface, including a resize during compilation.
    // Do not immediately submit a second, unawaited frame at another resolution.
    await readyDisplayedFrame();
    observer.observe(canvas);status.textContent='Ready';
    if(disposed)return;
    controls.forEach(control=>control.disabled=false);historyControls();drawingUI();
    // Keep bounded diagnostics in the document coordinates used by their
    // callers. The renderer now takes and returns physical canvas pixels.
    const radialScale=()=>Math.min(canvas.width/local.config.chart_area.width,canvas.height/local.config.chart_area.height);
    const logicalGeometry=entries=>{
      const scale=radialScale(),logical=rect=>rect.map(v=>v/scale);
      return entries.map(entry=>({...entry,rect:logical(entry.rect),handles:entry.handles.map(logical)}));
    };
    root.figgy={stats,diagnostics,
      details:()=>enqueue(async()=>kind?null:await selectionDetails(),true),
      annotations:()=>enqueue(async()=>{const entries=await annotationGeometry();return kind?logicalGeometry(entries):entries;},true),
      snapshot:()=>clone(local),flush:async()=>{await controlQueue;await queue;await flush();},resize,
      pick:(x,y,distance)=>enqueue(()=>kind?chart.pick(x*radialScale(),y*radialScale(),false):chart.pickData(x,y,distance),true),
      decorations:()=>enqueue(async()=>{await geometryFrame();if(kind)return logicalGeometry(chart.decorations());return Object.fromEntries(ids.map(name=>{const id=elementName(name);return [id,chart.decorationBounds(id)];}));},true),
    };
    model.send({action:'ready',client,info:stats});initializedResolve();raf=requestAnimationFrame(frame);
    },true);
  }catch(e){initializedReject(e);if(!disposed){fail(e);status.textContent='WebGPU failed';model.send({action:'failed',client,error:String(e)});}}})();
  return ()=>{window.removeEventListener('pointerup',releaseSidebar,true);window.removeEventListener('pointercancel',releaseSidebar,true);window.removeEventListener('blur',blurDrawing);disposed=true;controlFinish?.();controlFinish=null;startInit();initializedReject(Error('Widget disposed'));cancelAnimationFrame(raf);observer.disconnect();model.off('change:state',onState);model.off('change:renderer_fit_request',scheduleRendererFit);model.off('msg:custom',onMessage);model.off('change:review',reviewState);model.off('change:status',reviewState);model.off('msg:custom',reviewMessage);if(reviewDialog.open)reviewDialog.close();disposeReviewImages();queue.finally(async()=>{try{await pendingFrame;}catch{}chart?.free();chart=null;}).catch(()=>{});model.send({action:'unmounted',client});root.remove();};
}
export default {render};

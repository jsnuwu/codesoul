import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { paintItemImage } from '../items/item-art.js';

export function mountInventoryMetrics(node,metrics){
  const root=createRoot(node);
  root.render(h('dl',{className:'inventory-metrics'},metrics.map(([label,value])=>
    h('div',{key:label},h('dt',null,label),h('dd',null,value)))));
  return ()=>root.unmount();
}

export function mountMerchantCatalog(node,items,trade){
  const root=createRoot(node);
  root.render(items.map(({id,name,detail,disabled})=>h('button',{
    type:'button',key:id,className:'item-button',disabled,'data-trade-item':id,onClick:()=>trade(id)
  },h('img',{className:'item-image',alt:'',ref:image=>{if(image) paintItemImage(image,id);}}),
  h('div',null,h('strong',null,name),h('span',null,detail)))));
  return ()=>root.unmount();
}

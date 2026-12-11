import {useLayoutEffect,useRef,useId} from 'react';
import {createPortal} from 'react-dom';

// Native HTML dialog provides top-layer rendering, inert background and focus containment.
export function Modal({open,title,description,children,onCancel,alert=false,className=''}) {
  const ref=useRef(null), titleId=useId(), descriptionId=useId();
  const cancel=useRef(onCancel); cancel.current=onCancel;
  useLayoutEffect(()=>{
    if(!open)return;
    const dialog=ref.current, previous=document.activeElement;
    const overflow=document.body.style.overflow;
    dialog.showModal(); document.body.style.overflow='hidden';
    (dialog.querySelector('[data-initial-focus]')||dialog.querySelector('button,input,select,textarea')||dialog).focus();
    return ()=>{
      if(dialog.open)dialog.close(); document.body.style.overflow=overflow;
      if(previous?.isConnected)previous.focus();
      else {const heading=document.querySelector('.page-heading h1, main h1');if(heading){heading.setAttribute('tabindex','-1');heading.focus();}}
    };
  },[open]);
  if(!open)return null;
  return createPortal(<dialog ref={ref} className={`app-modal ${className}`} role={alert?'alertdialog':'dialog'} aria-modal="true" aria-labelledby={titleId} aria-describedby={description?descriptionId:undefined} onCancel={e=>{e.preventDefault();cancel.current?.()}}>
    <header className="app-modal-header"><h2 id={titleId}>{title}</h2>{description&&<p id={descriptionId}>{description}</p>}</header>
    {children}
  </dialog>,document.body);
}

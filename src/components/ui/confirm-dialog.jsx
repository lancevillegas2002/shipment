import {useState,useRef,useEffect} from 'react';
import {Button} from './button';
import {Modal} from './modal';

export function ConfirmDialog({open,title,description,confirmLabel='Confirm',cancelLabel='Cancel',onConfirm,onCancel,destructive=true}){
  const [pending,setPending]=useState(false),[error,setError]=useState('');
  const busy=useRef(false);
  useEffect(()=>{if(!open){setError('');setPending(false);busy.current=false}},[open]);
  async function confirmAction(){
    if(busy.current)return;
    busy.current=true;setPending(true);setError('');
    try{await onConfirm()}catch(e){setError('The action could not be completed. Please try again.')}finally{busy.current=false;setPending(false)}
  }
  return <Modal open={open} title={title} description={description} alert className="app-confirm" onCancel={()=>{if(!busy.current)onCancel()}}>
    {error&&<p className="app-modal-error" role="alert">{error}</p>}
    <footer className="app-modal-actions"><Button data-initial-focus disabled={pending} onClick={onCancel}>{cancelLabel}</Button><Button variant={destructive?'destructive':'default'} disabled={pending} onClick={confirmAction}>{pending?'Working…':confirmLabel}</Button></footer>
  </Modal>;
}

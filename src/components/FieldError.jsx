export default function FieldError({id,message}){return message?<span id={id} role="alert" className="field-error">{message}</span>:null;}
export function errorProps(id,message){return {'aria-invalid':Boolean(message),'aria-describedby':message?id:undefined};}
export function focusInvalid(root=document){requestAnimationFrame(()=>{const control=root.querySelector('[aria-invalid="true"]');control?.focus();control?.scrollIntoView({block:'nearest'});});}

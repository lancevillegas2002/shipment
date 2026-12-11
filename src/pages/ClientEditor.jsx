import {useState} from 'react';
import {WandSparkles} from 'lucide-react';
import {randomClientAutofill} from '../utils/randomClientAutofill';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {ConfirmDialog} from '@/components/ui/confirm-dialog';
import FieldError,{errorProps,focusInvalid} from '../components/FieldError';
import {useData} from '../context/DataContext';
import {uid} from '../utils/calculateFreight';

const fields=[['contact','Contact person','Full name','text','name'],['phone','Phone number','09123456789','tel','tel'],['email','Email address','name@company.com','email','email'],['address','Company address','Complete address','text','street-address']];
const normalize=c=>({...c,name:c.name??'',contact:c.contact??'',phone:c.phone??'',email:c.email??'',address:c.address??''});

export default function ClientEditor(){
  const {clientId}=useParams();
  const {clients}=useData();
  const existing=clients.find(c=>c.id===clientId);
  if(clientId&&!existing)return <section className="shipment-page"><div className="breadcrumbs"><Link to="/clients">Clients</Link> / Edit client</div><div className="page-heading"><h1>Client not found</h1></div><p className="empty-state">This client no longer exists. <Link className="rate-link" to="/clients">Back to clients</Link></p></section>;
  return <ClientForm key={clientId||'new'} existing={existing}/>;
}

function ClientForm({existing}){
  const {clients,saveClient}=useData();
  const navigate=useNavigate();
  const editing=Boolean(existing);
  const [initial]=useState(()=>normalize(existing||{id:uid()}));
  const [draft,setDraft]=useState(initial);
  const [touched,setTouched]=useState({});
  const [discard,setDiscard]=useState(false);
  const [confirmAutofill,setConfirmAutofill]=useState(false);
  function fillSample(){
    setDraft(d=>({...d,...randomClientAutofill(clients,d.name)}));
    setTouched({});
    setConfirmAutofill(false);
  }
  const requestAutofill=()=>dirty?setConfirmAutofill(true):fillSample();
  const dirty=Object.keys(initial).some(k=>draft[k]!==initial[k]);
  const errors={
    name:!draft.name.trim()?'Enter a client name.':clients.some(c=>c.id!==draft.id&&c.name.trim().toLowerCase()===draft.name.trim().toLowerCase())?'A client with this name already exists.':'',
    phone:draft.phone.trim()&&!/^09\d{9}$/.test(draft.phone.trim())?'Enter an 11-digit phone number starting with 09.':'',
    email:draft.email.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())?'Enter a valid email address.':''
  };
  const change=(key,value)=>setDraft(d=>({...d,[key]:value}));
  const touch=key=>setTouched(t=>({...t,[key]:true}));
  const message=key=>touched[key]&&errors[key];
  const back=()=>dirty?setDiscard(true):navigate('/clients');
  function save(e){
    e.preventDefault();
    setTouched({name:true,phone:true,email:true});
    if(Object.values(errors).some(Boolean)){focusInvalid(e.currentTarget);return;}
    saveClient({...draft,...Object.fromEntries(['name',...fields.map(f=>f[0])].map(k=>[k,draft[k].trim()]))});
    navigate('/clients');
  }
  return <section className="shipment-page client-editor">
    <div className="breadcrumbs"><Link to="/clients" onClick={e=>{if(dirty){e.preventDefault();setDiscard(true)}}}>Clients</Link> / {editing?'Edit client':'New client'}</div>
    <form noValidate onSubmit={save}>
      <div className="page-heading">
        <div>
          <h1>{editing?'Edit client':'Add client'}</h1>
          <p className="subtext">{editing?'Update the client profile for shipping and custom pricing.':'Create a client profile for shipping and custom pricing.'}</p>
        </div>
        {!editing&&<Button type="button" variant="outline" onClick={requestAutofill}><WandSparkles size={16} aria-hidden="true"/> Autofill</Button>}
      </div>
      <div className="client-editor-body">
        <section className="client-form-section" aria-labelledby="client-general-heading">
          <div className="client-section-copy">
            <h2 id="client-general-heading">General information</h2>
            
          </div>
          <div className="client-editor-field">
            <label htmlFor="client-name">Client name *</label>
            <Input id="client-name" autoFocus required autoComplete="organization" placeholder="Enter client name" value={draft.name} onChange={e=>change('name',e.target.value)} onBlur={()=>touch('name')} {...errorProps('client-name-error',message('name'))}/>
            <FieldError id="client-name-error" message={message('name')}/>
          </div>
        </section>
        <section className="client-form-section" aria-labelledby="client-contact-heading">
          <div className="client-section-copy">
            <h2 id="client-contact-heading">Contact information</h2>
            
          </div>
          <div className="client-editor-fields">
            {fields.map(([key,label,placeholder,type,autoComplete])=>{
              const props={id:`client-${key}`,autoComplete,placeholder,value:draft[key],onChange:e=>change(key,e.target.value),onBlur:()=>touch(key),...errorProps(`client-${key}-error`,message(key))};
              return <div key={key} className={`client-editor-field ${key==='address'||key==='contact'?'client-editor-wide':''}`}>
                <label htmlFor={`client-${key}`}>{label}</label>
                {key==='address'?<textarea className="app-control client-address-input" rows={2} {...props}/>:<Input type={type} inputMode={key==='phone'?'tel':undefined} {...props}/>}
                <FieldError id={`client-${key}-error`} message={message(key)}/>
              </div>;
            })}
            <p className="subtext client-editor-wide">Contact information is optional.</p>
          </div>
        </section>
      </div>
      <div className="entry-actions"><Button type="button" variant="outline" onClick={back}>Cancel</Button><Button type="submit">{editing?'Save changes':'Create client'}</Button></div>
    </form>
    <ConfirmDialog open={confirmAutofill} title="Replace client details with sample data?" description="This replaces the current form values with fictional test data. Nothing is saved until you select Create client." confirmLabel="Autofill" destructive={false} onCancel={()=>setConfirmAutofill(false)} onConfirm={fillSample}/>
    <ConfirmDialog open={discard} title="Discard unsaved changes?" description="Your unsaved client details will be discarded. Saved client records will remain unchanged." confirmLabel="Discard changes" onCancel={()=>setDiscard(false)} onConfirm={()=>navigate('/clients')}/>
  </section>;
}

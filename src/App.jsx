import {useEffect,useState} from 'react';
import {NavLink,Routes,Route,Navigate} from 'react-router-dom';
import {Calculator,TableProperties,UsersRound,Layers,PanelLeftClose,PanelLeftOpen} from 'lucide-react';
import ClientManagement from './pages/ClientManagement';
import ClientEditor from './pages/ClientEditor';
import RateManagement from './pages/RateManagementModal';
import ShippingCalculator from './pages/ShippingCalculator';
import {useData} from './context/DataContext';

const navigation=[{group:'WORKSPACE',items:[{to:'/clients',label:'Clients',Icon:UsersRound}]},{group:'PRICING',items:[{to:'/publish-rates',label:'Publish Rates',Icon:TableProperties},{to:'/custom-rates',label:'Custom Rates',Icon:Layers},{to:'/shipping-calculator',label:'Calculator',Icon:Calculator}]}];
function initialCollapsed(){try{const saved=localStorage.getItem('shipment.sidebar.collapsed');if(saved!==null)return saved==='true';}catch{}return typeof window!=='undefined'&&window.matchMedia('(max-width:650px)').matches;}
export default function App(){
 const {storageError}=useData();
 const [collapsed,setCollapsed]=useState(initialCollapsed);
 const [mobile,setMobile]=useState(()=>typeof window!=='undefined'&&window.matchMedia('(max-width:650px)').matches);
 useEffect(()=>{const query=window.matchMedia('(max-width:650px)');const sync=()=>setMobile(query.matches);sync();query.addEventListener('change',sync);return ()=>query.removeEventListener('change',sync);},[]);
 useEffect(()=>{try{localStorage.setItem('shipment.sidebar.collapsed',String(collapsed));}catch{}},[collapsed]);
 const ToggleIcon=collapsed?PanelLeftOpen:PanelLeftClose;
 const toggleLabel=collapsed?'Expand navigation':'Collapse navigation';
 return <div className={`shipment-shell${collapsed?' sidebar-collapsed':''}`}>
  <aside className="shipment-sidebar">
   <div className="shipment-sidebar-heading">
    <button type="button" className="sidebar-toggle" aria-label={toggleLabel} title={toggleLabel} aria-expanded={!collapsed} aria-controls="shipment-navigation" onClick={()=>setCollapsed(v=>!v)}>
     <ToggleIcon size={19} aria-hidden="true"/>
    </button>
    <NavLink className="shipment-brand" to="/clients" aria-label="Shipment workspace" title="Shipment workspace">
     <strong>Lance Villegas</strong>
     <small>Shipment workspace</small>
    </NavLink>
   </div>
   <nav id="shipment-navigation" aria-label="Main navigation" hidden={mobile&&collapsed}>{navigation.map(({group,items})=><div className="sidebar-group" key={group}><p>{group}</p>{items.map(({to,label,Icon})=><NavLink key={to} to={to} aria-label={label} title={label}><Icon size={17} aria-hidden="true"/><span className="sidebar-link-label">{label}</span></NavLink>)}</div>)}</nav></aside><main className="shipment-main">{storageError&&<p role="alert" className="matrix-error">{storageError}</p>}<Routes><Route path="/" element={<Navigate to="/clients" replace/>}/><Route path="/clients" element={<ClientManagement/>}/><Route path="/clients/new" element={<ClientEditor key="new"/>}/><Route path="/clients/:clientId/edit" element={<ClientEditor key="edit"/>}/>{['publish','custom'].map(type=><Route key={type} path={`/${type}-rates`}><Route index element={<RateManagement key={type} type={type}/>}/><Route path=":id" element={<RateManagement key={type} type={type}/>}/><Route path=":id/add" element={<RateManagement key={type} type={type}/>}/><Route path=":id/edit" element={<RateManagement key={`${type}-edit`} type={type} editingDetails/>}/><Route path=":id/edit/:routeId" element={<RateManagement key={type} type={type}/>}/></Route>)}<Route path="/shipping-calculator" element={<ShippingCalculator/>}/><Route path="*" element={<Navigate to="/clients" replace/>}/></Routes></main></div>}

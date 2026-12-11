import {Card} from '@/components/ui/card';
import {Table,TableHeader,TableBody,TableRow,TableHead,TableCell} from '@/components/ui/table';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {useMemo,useState} from 'react';
import {Building2,Mail,Pencil,Phone,Plus,Search,Trash2,UserRound,UsersRound} from 'lucide-react';
import {ConfirmDialog} from '@/components/ui/confirm-dialog';
import {useData} from '../context/DataContext';
import {useNavigate} from 'react-router-dom';
import SummaryCards from '../components/SummaryCards';


export default function ClientManagement(){
  const {clients,tables,removeClient}=useData();
  const navigate=useNavigate();
  const [query,setQuery]=useState('');
  const [error,setError]=useState('');
  const [deleteTarget,setDeleteTarget]=useState(null);
  const filtered=useMemo(()=>{
    const needle=query.trim().toLowerCase();
    if(!needle)return clients;
    return clients.filter(c=>[c.name,c.contact,c.phone,c.email,c.address].some(v=>(v||'').toLowerCase().includes(needle)));
  },[clients,query]);

  const assigned=clients.filter(c=>tables.some(t=>t.type==='custom'&&t.clientId===c.id)).length;

  return (
    <section className="mx-auto max-w-[1500px] px-4 py-6 sm:px-8 sm:py-8">
      <div className="workspace-header mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="workspace-eyebrow mb-1 text-sm">Directory</p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">Clients</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage client records and assigned shipping rates.</p>
        </div>
        <Button className="orange-action" onClick={()=>navigate('/clients/new')}>
          <Plus className="h-4 w-4" /> Add client
        </Button>
      </div>

      {error&&<div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>}

      <SummaryCards items={[{label:'Total clients',value:clients.length,description:'Registered clients',icon:UsersRound},{label:'With custom rates',value:assigned,description:'Clients with assigned custom pricing',icon:Building2},{label:'Without custom rates',value:clients.length-assigned,description:'Clients without custom pricing',icon:UserRound}]}/>

      <Card className="overflow-hidden border-neutral-200 shadow-sm">
        <div className="flex flex-col gap-3 border-b border-neutral-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="font-semibold">Client directory</h2>
            <p className="mt-1 text-sm text-muted-foreground">{filtered.length} of {clients.length} clients</p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <Input className="pl-9" aria-label="Search clients" placeholder="Search clients..." value={query} onChange={e=>setQuery(e.target.value)} />
          </div>
        </div>

        {filtered.length>0?(
          <div className="overflow-x-auto">
            <Table className="min-w-[760px]">
              <TableHeader><TableRow className="bg-neutral-50/70"><TableHead>Client</TableHead><TableHead>Contact person</TableHead><TableHead>Contact details</TableHead><TableHead>Custom rates</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
              <TableBody>{filtered.map(c=>{
                const initials=c.name.split(/\s+/).filter(Boolean).slice(0,2).map(v=>v[0]).join('').toUpperCase();
                const count=tables.filter(t=>t.type==='custom'&&t.clientId===c.id).length;
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="flex items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-teal-50 text-xs font-semibold text-teal-700">{initials}</div><div><p className="font-medium text-neutral-900">{c.name}</p>{c.address&&<p className="mt-0.5 max-w-[220px] truncate text-xs text-muted-foreground">{c.address}</p>}</div></div>
                    </TableCell>
                    <TableCell>{c.contact?<div className="flex items-center gap-2"><UserRound className="h-3.5 w-3.5 text-neutral-400" />{c.contact}</div>:<span className="text-neutral-400">Not added</span>}</TableCell>
                    <TableCell><div className="space-y-1">{c.email&&<div className="flex items-center gap-2 text-sm"><Mail className="h-3.5 w-3.5 text-neutral-400" /><span className="max-w-[190px] truncate">{c.email}</span></div>}{c.phone&&<div className="flex items-center gap-2 text-sm"><Phone className="h-3.5 w-3.5 text-neutral-400" />{c.phone}</div>}{!c.email&&!c.phone&&<span className="text-neutral-400">Not added</span>}</div></TableCell>
                    <TableCell><span className="inline-flex min-w-7 justify-center rounded-full bg-neutral-100 px-2 py-1 text-xs font-medium text-neutral-700">{count}</span></TableCell>
                    <TableCell><div className="flex justify-end gap-1"><Button size="icon" variant="ghost" aria-label={`Edit ${c.name}`} onClick={()=>navigate(`/clients/${c.id}/edit`)}><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={`Delete ${c.name}`} onClick={()=>{if(tables.some(t=>t.clientId===c.id)){setError('Remove the client’s custom rate tables before deleting this client.');return;}setDeleteTarget(c);}}><Trash2 className="h-4 w-4" /></Button></div></TableCell>
                  </TableRow>
                );
              })}</TableBody>
            </Table>
          </div>
        ):(
          <div className="flex min-h-[300px] flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-teal-50 text-teal-700"><UsersRound className="h-6 w-6" /></div>
            <h3 className="font-semibold">{clients.length?'No matching clients':'No clients yet'}</h3>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">{clients.length?'Try adjusting your search to find a different client.':'Add your first client to start building your shipping directory.'}</p>
            {clients.length===0&&<Button className="mt-5" onClick={()=>navigate('/clients/new')}><Plus className="h-4 w-4" /> Add first client</Button>}
          </div>
        )}
      </Card>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete client?"
        description={deleteTarget?`“${deleteTarget.name}” will be permanently removed from this browser.`:''}
        confirmLabel="Delete client"
        onCancel={()=>setDeleteTarget(null)}
        onConfirm={()=>{if(deleteTarget){removeClient(deleteTarget.id);setDeleteTarget(null);setError('');}}}
      />
    </section>
  );
}

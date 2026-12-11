import {createContext,useContext,useState,useEffect} from 'react';
import {normalizeTable} from '../utils/calculateFreight';
import {seed} from '../data/seed';

const Context=createContext(null);
const KEY='ratrix-activity-2-v2';

export function DataProvider({children}){
  const [data,setData]=useState(()=>{
    try{
      const raw=localStorage.getItem(KEY);
      if(raw){
        const parsed=JSON.parse(raw);
        if(Array.isArray(parsed.clients)&&Array.isArray(parsed.tables))return {...parsed,tables:parsed.tables.map(normalizeTable)};
      }
    }catch{}
    return seed();
  });
  const [storageError,setStorageError]=useState('');

  useEffect(()=>{
    try{
      localStorage.setItem(KEY,JSON.stringify(data));
      setStorageError('');
    }catch{
      setStorageError('Unable to save locally. Changes may be lost on refresh.');
    }
  },[data]);

  function saveClient(client){
    setData(d=>({...d,clients:d.clients.some(c=>c.id===client.id)?d.clients.map(c=>c.id===client.id?client:c):[...d.clients,client]}));
  }

  function removeClient(id){
    if(data.tables.some(t=>t.clientId===id))return false;
    setData(d=>({...d,clients:d.clients.filter(c=>c.id!==id)}));
    return true;
  }

  function saveTable(table){
    table=normalizeTable({...table,updatedAt:new Date().toISOString()});
    setData(d=>({...d,tables:d.tables.some(t=>t.id===table.id)?d.tables.map(t=>t.id===table.id?table:t):[...d.tables,table]}));
  }

  function removeTable(id){
    setData(d=>({...d,tables:d.tables.filter(t=>t.id!==id)}));
  }

  return (
    <Context.Provider value={{...data,saveClient,removeClient,saveTable,removeTable,storageError}}>
      {children}
    </Context.Provider>
  );
}

export const useData=()=>useContext(Context);

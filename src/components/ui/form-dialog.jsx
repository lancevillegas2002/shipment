import {Modal} from './modal';
import {Button} from './button';
export function FormDialog({open,title,description,children,onClose,width='max-w-6xl'}){
  return <Modal open={open} title={title} description={description} onCancel={onClose} className={`app-form-modal ${width}`}><div className="app-modal-body">{children}</div><footer className="app-modal-actions"><Button onClick={onClose}>Close</Button></footer></Modal>;
}

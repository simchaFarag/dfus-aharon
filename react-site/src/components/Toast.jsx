import { useStore } from '../store.jsx';

export default function Toast() {
  const { toast } = useStore();
  return <div className={`toast${toast.show ? ' show' : ''}`} role="status" aria-live="polite">{toast.text}</div>;
}

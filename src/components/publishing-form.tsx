import { useState, type ReactNode } from 'react';
import { useRouter } from '@tanstack/react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export type PublishingField = {
  name: string; label: string; type?: string; value?: string | number; required?: boolean;
  min?: number; max?: number; step?: string; options?: { value: string; label: string }[];
};

export function PublishingForm({ title, action, fields, submit, children }: {
  title: string; action: string; fields: PublishingField[];
  submit: (values: Record<string, string>) => Promise<unknown>; children?: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string, string>;
    setBusy(true); setError('');
    try {
      await submit(values);
      await router.invalidate();
      toast.success('Saved.'); setOpen(false);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save.'); }
    finally { setBusy(false); }
  }
  return <Dialog open={open} onOpenChange={next => { setOpen(next); setError(''); }}>
    <DialogTrigger asChild><Button size="sm" variant="outline">{action}</Button></DialogTrigger>
    <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
      <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
      <form onSubmit={save} className="space-y-4">
        {children}
        {fields.map(field => <div key={field.name} className="space-y-2">
          <Label htmlFor={field.name}>{field.label}</Label>
          {field.options ? <Select name={field.name} defaultValue={String(field.value ?? '')} required={field.required !== false}>
            <SelectTrigger id={field.name} aria-label={field.label}><SelectValue placeholder="Choose…" /></SelectTrigger>
            <SelectContent>{field.options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
          </Select> : field.type === 'textarea' ? <Textarea id={field.name} name={field.name} defaultValue={field.value} required={field.required !== false} />
          : <Input id={field.name} name={field.name} type={field.type ?? 'text'} defaultValue={field.value} required={field.required !== false} min={field.min} max={field.max} step={field.step} />}
        </div>)}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full">{busy ? 'Saving…' : title}</Button>
      </form>
    </DialogContent>
  </Dialog>;
}
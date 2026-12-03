import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Package, Plus, Search, AlertTriangle, Boxes, Pencil, Trash2, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/panel/stock")({
  head: () => ({ meta: [{ title: "Stock · R&M Motors" }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(stockQuery),
  component: StockPage,
  errorComponent: ({ error }) => <p className="text-destructive">{error instanceof Error ? error.message : "No se pudo cargar el stock."}</p>,
});

const stockQuery = {
  queryKey: ["stock-productos"],
  queryFn: async () => {
    const { data, error } = await supabase.from("stock_productos")
      .select("id,codigo,nombre,cantidad,stock_minimo,precio_costo,precio_venta,created_at")
      .order("nombre");
    if (error) throw error;
    return data;
  },
};
const ars = (n:number) => new Intl.NumberFormat("es-AR",{style:"currency",currency:"ARS",maximumFractionDigits:2}).format(n || 0);
type Producto = { id:string; codigo:string|null; nombre:string; cantidad:number; stock_minimo:number; precio_costo:number; precio_venta:number };
const exportarStock = (productos: Producto[]) => {
  const escapar = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const filas = [
    ["Código", "Producto", "Cantidad", "Stock mínimo", "Costo unitario", "Precio de venta", "Valor a costo"],
    ...productos.map((p) => [p.codigo ?? "", p.nombre, p.cantidad, p.stock_minimo, Number(p.precio_costo).toFixed(2), Number(p.precio_venta).toFixed(2), (Number(p.cantidad) * Number(p.precio_costo)).toFixed(2)]),
  ];
  const csv = "\\uFEFF" + filas.map((f) => f.map(escapar).join(";")).join("\\r\\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `stock-taller-${new Date().toLocaleDateString("en-CA")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

function StockPage() {
  const {data: productos} = useSuspenseQuery(stockQuery);
  const qc = useQueryClient();
  const [q,setQ] = useState("");
  const [abierto,setAbierto] = useState(false);
  const [editando,setEditando] = useState<Producto|null>(null);
  const [nombre,setNombre] = useState("");
  const [codigo,setCodigo] = useState("");
  const [cantidad,setCantidad] = useState("0");
  const [minimo,setMinimo] = useState("0");
  const [costo,setCosto] = useState("0");
  const [venta,setVenta] = useState("0");
  const [soloBajo,setSoloBajo] = useState(false);
  const bajos = productos.filter(p => Number(p.cantidad) <= Number(p.stock_minimo));
  const lista = useMemo(() => productos.filter(p => (!soloBajo || Number(p.cantidad) <= Number(p.stock_minimo)) && (!q.trim() || [p.nombre,p.codigo ?? ""].join(" ").toLowerCase().includes(q.trim().toLowerCase()))),[productos,q,soloBajo]);
  const reset = () => {setNombre("");setCodigo("");setCantidad("0");setMinimo("0");setCosto("0");setVenta("0");setEditando(null);};
  const abrirNuevo = () => {reset();setAbierto(true);};
  const abrirEditar = (p:Producto) => {setEditando(p);setNombre(p.nombre);setCodigo(p.codigo ?? "");setCantidad(String(p.cantidad));setMinimo(String(p.stock_minimo));setCosto(String(p.precio_costo));setVenta(String(p.precio_venta));setAbierto(true);};
  const guardar = useMutation({
    mutationFn: async () => {
      if (!nombre.trim()) throw new Error("El nombre del producto es obligatorio.");
      const fila = {nombre:nombre.trim(),codigo:codigo.trim()||null,cantidad:Number(cantidad),stock_minimo:Number(minimo),precio_costo:Number(costo),precio_venta:Number(venta)};
      if ([fila.cantidad,fila.stock_minimo,fila.precio_costo,fila.precio_venta].some(v => !Number.isFinite(v)||v<0)) throw new Error("Las cantidades y los precios no pueden ser negativos.");
      const result = editando
        ? await supabase.from("stock_productos").update(fila).eq("id",editando.id)
        : await supabase.from("stock_productos").insert(fila);
      if (result.error) throw result.error;
    },
    onSuccess: () => {toast.success(editando ? "Producto actualizado" : "Producto agregado al stock");qc.invalidateQueries({queryKey:["stock-productos"]});setAbierto(false);reset();},
    onError: e => toast.error(e instanceof Error ? e.message : "No se pudo guardar el producto"),
  });
  const borrar = useMutation({
    mutationFn: async (id:string) => {const {error}=await supabase.from("stock_productos").delete().eq("id",id);if(error)throw error;},
    onSuccess: () => {toast.success("Producto eliminado");qc.invalidateQueries({queryKey:["stock-productos"]});},
    onError: e => toast.error(e instanceof Error ? e.message : "No se pudo eliminar"),
  });
  const valorStock = productos.reduce((s,p)=>s+Number(p.cantidad)*Number(p.precio_costo),0);
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-muted-foreground">Repuestos e insumos</p><h1 className="font-display text-2xl font-bold sm:text-3xl">Stock</h1></div><Button size="lg" className="h-12" onClick={abrirNuevo}><Plus className="size-5"/> Nuevo producto</Button></div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3"><div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Productos registrados</p><p className="mt-1 text-2xl font-bold">{productos.length}</p></div><div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Stock bajo</p><p className="mt-1 flex items-center gap-2 text-2xl font-bold">{bajos.length}{bajos.length>0&&<AlertTriangle className="size-5 text-amber-500"/>}</p></div><div className="col-span-2 rounded-xl border bg-card p-4 sm:col-span-1"><p className="text-xs text-muted-foreground">Valor de inventario (costo)</p><p className="mt-1 text-lg font-bold">{ars(valorStock)}</p></div></div>
    <div className="flex flex-col gap-2 sm:flex-row"><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input value={q} onChange={e=>setQ(e.target.value)} className="h-12 pl-10" placeholder="Buscar producto o código…"/></div><Button type="button" variant={soloBajo?"default":"outline"} className="h-12" onClick={()=>setSoloBajo(v=>!v)}><AlertTriangle className="size-4"/> {soloBajo?"Ver todo":"Ver stock bajo"}</Button><Button type="button" variant="outline" className="h-12" onClick={()=>exportarStock(lista)} disabled={!lista.length}><Download className="size-4"/> Exportar CSV</Button></div>
    {lista.length===0?<div className="rounded-xl border border-dashed p-10 text-center"><Boxes className="mx-auto size-9 text-muted-foreground"/><p className="mt-3 font-medium">{productos.length?"No hay productos para mostrar":"Todavía no cargaste productos"}</p><p className="mt-1 text-sm text-muted-foreground">Registrá repuestos e insumos para controlar cantidades y costos.</p>{!productos.length&&<Button className="mt-4" onClick={abrirNuevo}><Plus className="size-4"/> Agregar primer producto</Button>}</div>:<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{lista.map(p=>{const bajo=Number(p.cantidad)<=Number(p.stock_minimo);return <article key={p.id} className="rounded-xl border bg-card p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><h2 className="truncate font-semibold">{p.nombre}</h2><p className="text-xs text-muted-foreground">{p.codigo||"Sin código"}</p></div>{bajo&&<span className="shrink-0 rounded-full bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-600">Stock bajo</span>}</div><div className="mt-4 grid grid-cols-2 gap-3"><div><p className="text-xs text-muted-foreground">Disponible</p><p className="text-xl font-bold tabular-nums">{p.cantidad}</p><p className="text-xs text-muted-foreground">Mínimo: {p.stock_minimo}</p></div><div><p className="text-xs text-muted-foreground">Precio de venta</p><p className="font-semibold">{ars(Number(p.precio_venta))}</p><p className="text-xs text-muted-foreground">Costo: {ars(Number(p.precio_costo))}</p></div></div><div className="mt-4 flex justify-end gap-2 border-t pt-3"><Button size="sm" variant="outline" onClick={()=>abrirEditar(p)}><Pencil className="size-4"/> Editar</Button><Button size="icon" variant="ghost" aria-label="Eliminar producto" onClick={()=>{if(window.confirm(`¿Eliminar ${p.nombre} del stock?`))borrar.mutate(p.id);}}><Trash2 className="size-4 text-destructive"/></Button></div></article>})}</div>}
    <Dialog open={abierto} onOpenChange={v=>{setAbierto(v);if(!v)reset();}}><DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg"><DialogHeader><DialogTitle>{editando?"Editar producto":"Nuevo producto"}</DialogTitle></DialogHeader><form className="space-y-4" onSubmit={e=>{e.preventDefault();guardar.mutate();}}>
      <div className="space-y-1.5"><Label>Nombre *</Label><Input autoFocus required value={nombre} onChange={e=>setNombre(e.target.value)} placeholder="Ej. Filtro de aceite"/></div>
      <div className="space-y-1.5"><Label>Código / número de pieza</Label><Input value={codigo} onChange={e=>setCodigo(e.target.value)} placeholder="Opcional"/></div>
      <div className="grid grid-cols-2 gap-3"><div className="space-y-1.5"><Label>Cantidad actual</Label><Input type="number" min="0" step="0.01" value={cantidad} onChange={e=>setCantidad(e.target.value)}/></div><div className="space-y-1.5"><Label>Stock mínimo</Label><Input type="number" min="0" step="0.01" value={minimo} onChange={e=>setMinimo(e.target.value)}/></div><div className="space-y-1.5"><Label>Precio de costo</Label><Input type="number" min="0" step="0.01" value={costo} onChange={e=>setCosto(e.target.value)}/></div><div className="space-y-1.5"><Label>Precio de venta</Label><Input type="number" min="0" step="0.01" value={venta} onChange={e=>setVenta(e.target.value)}/></div></div>
      <Button type="submit" className="w-full" disabled={guardar.isPending}>{guardar.isPending?"Guardando…":editando?"Guardar cambios":"Agregar producto"}</Button>
    </form></DialogContent></Dialog>
  </div>;
}

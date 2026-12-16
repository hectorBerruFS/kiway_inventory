"use client";

import { useState, useMemo, useEffect } from "react";
import useSWR, { mutate } from "swr";
import Image from "next/image";
import { resolveProductImage } from "@/lib/images";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Plus, Search, Pencil, Trash2, Package, Loader2, FileJson, Upload, Download } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { toast } from "sonner";
import Papa from "papaparse";
import { swrArrayFetcher } from "@/lib/swr-fetcher";
import { DataError } from "@/components/dashboard/data-error";

interface Product {
  id: string;
  name: string;
  sku: string | null;
  brand: string;
  category: string;
  price: string;
  stock: number;
  imageUrl: string | null;
  isActive: boolean | null;
}

export default function ProductsPage() {
  const { data: products, error, isLoading } = useSWR<Product[]>("/api/products", swrArrayFetcher<Product>);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [exportingProducts, setExportingProducts] = useState(false);

  const filtered = products?.filter(
    (p) =>
      (p.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (p.brand || "").toLowerCase().includes(search.toLowerCase()) ||
      (p.category || "").toLowerCase().includes(search.toLowerCase())
  );

  const categories = filtered ? [...new Set(filtered.map((p) => p.category))] : [];

  function openEdit(product: Product) {
    setEditingProduct(product);
    setDialogOpen(true);
  }

  function openNew() {
    setEditingProduct(null);
    setDialogOpen(true);
  }

  async function handleExportProducts() {
    setExportingProducts(true);
    try {
      const response = await fetch("/api/products", { cache: "no-store" });
      if (!response.ok) throw new Error("No se pudieron cargar los productos");

      const allProducts: Product[] = await response.json();
      const activeProducts = allProducts.filter((product) => product.isActive === true);
      if (activeProducts.length === 0) {
        toast.error("No hay productos activos para exportar");
        return;
      }

      const csv = Papa.unparse({
        fields: ["SKU", "Nombre", "Marca", "Precio"],
        data: activeProducts.map(({ sku, name, brand, price }) => [
          sku ?? "",
          name,
          brand,
          price,
        ]),
      });
      const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const date = new Date();
      const dateLabel = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      link.href = url;
      link.download = `productos-${dateLabel}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch {
      toast.error("No se pudieron exportar los productos");
    } finally {
      setExportingProducts(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Desactivar este producto?")) return;
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    toast.success("Producto desactivado");
    mutate("/api/products");
  }

  return (
    <div className="flex flex-col gap-4 p-4 md:p-8 md:gap-8 lg:max-w-5xl lg:mx-auto lg:p-10">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-foreground md:text-2xl lg:text-3xl">Productos</h1>
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-10 gap-1 md:px-4 md:text-sm"
            onClick={handleExportProducts}
            disabled={exportingProducts}
          >
            {exportingProducts ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {exportingProducts ? "Exportando..." : "Exportar CSV"}
          </Button>
          <Button variant="outline" size="sm" className="gap-1 md:h-10 md:px-4 md:text-sm" onClick={() => setBulkDialogOpen(true)}>
            <FileJson className="h-4 w-4" />
            Actualizar Precios
          </Button>
          <Button size="sm" className="gap-1 md:h-10 md:px-4 md:text-sm" onClick={openNew}>
            <Plus className="h-4 w-4" />
            Nuevo
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar productos..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 h-11 md:h-12 md:text-base"
        />
      </div>

      {error ? (
        <DataError message={error.message} />
      ) : isLoading ? (
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : !filtered || filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-10 text-center">
            <Package className="h-12 w-12 text-muted-foreground mb-3 md:h-16 md:w-16" />
            <p className="text-sm text-muted-foreground md:text-base">No hay productos</p>
          </CardContent>
        </Card>
      ) : (
        <Accordion type="single" collapsible className="w-full">
          {categories.map((category) => (
            <AccordionItem key={category} value={category} className="border-b border-muted">
              <AccordionTrigger className="hover:no-underline py-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold uppercase tracking-wide text-foreground md:text-base">
                    {category}
                  </span>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {filtered?.filter(p => p.category === category).length}
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="flex flex-col gap-3 pt-1 pb-4">
                  {filtered
                    ?.filter((p) => p.category === category)
                    .map((product) => (
                      <Card key={product.id} className="border-none bg-muted/30">
                        <CardContent className="flex items-center justify-between p-3 md:p-4 lg:p-5">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center justify-center h-12 w-12 shrink-0 bg-background rounded-md overflow-hidden border md:h-16 md:w-16">
                              {product.imageUrl ? (
                                <Image 
                                  src={resolveProductImage(product.imageUrl)}
                                  alt={product.name} 
                                  width={48}
                                  height={48}
                                  loading="lazy"
                                  className="h-full w-full object-cover" 
                                />
                              ) : (
                                <Package className="h-6 w-6 text-muted-foreground" />
                              )}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-foreground md:text-base">{product.name}</p>
                              <p className="text-xs text-muted-foreground md:text-sm">
                                {product.brand}{product.sku ? ` | SKU: ${product.sku}` : ""} - {formatCurrency(Number(product.price))}
                              </p>
                              <p className="text-xs text-muted-foreground md:text-sm">Disponible: {product.stock}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openEdit(product)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive"
                              onClick={() => handleDelete(product.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      <ProductDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        product={editingProduct}
      />

      <BulkPriceUpdateDialog 
        open={bulkDialogOpen}
        onOpenChange={setBulkDialogOpen}
        products={products || []}
      />
    </div>
  );
}

function ProductDialog({
  open,
  onOpenChange,
  product,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
}) {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState(product?.name || "");
  const [sku, setSku] = useState(product?.sku || "");
  const [brand, setBrand] = useState(product?.brand || "");
  const [category, setCategory] = useState(product?.category || "");
  const [price, setPrice] = useState(product?.price || "");
  const [imageUrl, setImageUrl] = useState(product?.imageUrl || "");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Manejar el reset cuando se abre para un NUEVO producto
  useEffect(() => {
    if (open && !product) {
      setName("");
      setSku("");
      setBrand("");
      setCategory("");
      setPrice("");
      setImageUrl("");
    }
  }, [open, product]);

  // Reset form when product changes (edit mode)
  useEffect(() => {
    if (open && product) {
      setName(product.name || "");
      setSku(product.sku || "");
      setBrand(product.brand || "");
      setCategory(product.category || "");
      setPrice(product.price || "");
      setImageUrl(product.imageUrl || "");
      setImageFile(null);
      setImagePreview(product.imageUrl ? resolveProductImage(product.imageUrl) : null);
    }
  }, [open, product]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validaciones de cliente
      const MAX_SIZE = 500 * 1024; // 500kb
      const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
      
      if (file.size > MAX_SIZE) {
        toast.error("La imagen excede los 500kb permitidos");
        e.target.value = ""; // Limpiar el input
        return;
      }
      
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error("Formato no permitido. Solo jpg, png o webp");
        e.target.value = ""; // Limpiar el input
        return;
      }

      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      let finalImageUrl = imageUrl;

      // Si hay un archivo nuevo, subirlo a Cloudinary
      if (imageFile) {
        const formData = new FormData();
        formData.append("file", imageFile);
        
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!uploadRes.ok) throw new Error("Error al subir imagen");
        const uploadData = await uploadRes.json();
        finalImageUrl = uploadData.url;
      }

      const body = { 
        name, 
        sku, 
        brand, 
        category, 
        price: Number(price), 
        imageUrl: finalImageUrl || '/img/products/default.jpg' 
      };
      const url = product ? `/api/products/${product.id}` : "/api/products";
      const method = product ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error("Error al guardar");

      toast.success(product ? "Producto actualizado" : "Producto creado");
      mutate("/api/products");
      onOpenChange(false);
      setName("");
      setSku("");
      setBrand("");
      setCategory("");
      setPrice("");
      setImageUrl("");
    } catch {
      toast.error("Error al guardar producto");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm md:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {product ? "Editar Producto" : "Nuevo Producto"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label className="text-foreground">Nombre</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required className="h-11" placeholder="Ej: Resma A4" />
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-foreground">SKU (Opcional)</Label>
            <Input value={sku} onChange={(e) => setSku(e.target.value)} className="h-11" placeholder="Ej: RES-A4-001" />
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-foreground">Marca</Label>
            <Input value={brand} onChange={(e) => setBrand(e.target.value)} required className="h-11" placeholder="Ej: Ledesma" />
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-foreground">Categoria</Label>
            <Input value={category} onChange={(e) => setCategory(e.target.value)} required className="h-11" placeholder="Ej: Librería" />
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-foreground">Imagen del Producto</Label>
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-center h-32 w-full bg-muted rounded-md overflow-hidden border">
                {imagePreview ? (
                  <Image src={resolveProductImage(imagePreview)} alt="Preview" width={128} height={128} className="h-full w-full object-contain" />
                ) : (
                  <Package className="h-12 w-12 text-muted-foreground" />
                )}
              </div>
              <Input type="file" accept="image/*" onChange={handleFileChange} className="h-11" />
              <p className="text-[10px] text-muted-foreground">O ingresa una URL manual si prefieres:</p>
              <Input 
                type="text" 
                value={imageUrl} 
                onChange={(e) => {
                  const val = e.target.value.trim();
                  setImageUrl(val);
                  setImagePreview(val);
                }} 
                className="h-9 text-xs" 
                placeholder="https://..." 
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-foreground">Precio</Label>
            <Input
              type="number"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              className="h-11"
              placeholder="Ej: 1500.50"
            />
          </div>
          <Button type="submit" disabled={loading} className="h-11 md:h-14 md:text-base">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : product ? "Guardar Cambios" : "Crear Producto"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function BulkPriceUpdateDialog({
  open,
  onOpenChange,
  products,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
}) {
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<{ id: string; name: string; sku: string; oldPrice: number; newPrice: number }[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setErrors([]);
      
      Papa.parse(selectedFile, {
        header: true,
        skipEmptyLines: true,
        complete: (results: Papa.ParseResult<any>) => {
          const updates: any[] = [];
          const errs: string[] = [];

          results.data.forEach((row: any, index: number) => {
            const sku = row.sku?.trim();
            const newPrice = parseFloat(row.price);

            if (!sku || isNaN(newPrice)) {
              errs.push(`Fila ${index + 1}: SKU o precio inválido`);
              return;
            }

            const product = products.find(p => p.sku === sku);
            if (!product) {
              errs.push(`Fila ${index + 1}: SKU "${sku}" no encontrado`);
              return;
            }

            updates.push({
              id: product.id,
              name: product.name,
              sku: product.sku,
              oldPrice: Number(product.price),
              newPrice: newPrice
            });
          });

          setPreview(updates);
          setErrors(errs);
        }
      });
    }
  };

  const handleConfirm = async () => {
    if (preview.length === 0) return;
    setLoading(true);

    try {
      const res = await fetch("/api/products/bulk-update-prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          updates: preview.map(p => ({ id: p.id, price: p.newPrice }))
        }),
      });

      if (!res.ok) throw new Error("Error en la actualización");

      toast.success("Precios actualizados masivamente");
      mutate("/api/products");
      onOpenChange(false);
      setFile(null);
      setPreview([]);
    } catch (error) {
      toast.error("Error al actualizar precios");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl overflow-y-auto max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Actualización Masiva de Precios</DialogTitle>
        </DialogHeader>
        
        <div className="flex flex-col gap-4 py-4">
          <div className="flex flex-col gap-2">
            <Label>Seleccionar archivo CSV (columnas: sku, price)</Label>
            <Input type="file" accept=".csv" onChange={handleFileChange} className="h-11" />
          </div>

          {errors.length > 0 && (
            <div className="bg-destructive/10 border border-destructive rounded-md p-3">
              <p className="text-xs font-bold text-destructive mb-1">Errores encontrados:</p>
              <ul className="text-[10px] text-destructive list-disc pl-4 max-h-20 overflow-y-auto">
                {errors.map((err, i) => <li key={i}>{err}</li>)}
              </ul>
            </div>
          )}

          {preview.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-bold">Resumen de cambios ({preview.length}):</p>
              <div className="border rounded-md overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-muted">
                    <tr>
                      <th className="p-2 text-left">SKU</th>
                      <th className="p-2 text-left">Producto</th>
                      <th className="p-2 text-right">Anterior</th>
                      <th className="p-2 text-right">Nuevo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((p, i) => (
                      <tr key={i} className="border-t">
                        <td className="p-2 font-mono text-[10px]">{p.sku}</td>
                        <td className="p-2 truncate max-w-[150px]">{p.name}</td>
                        <td className="p-2 text-right text-muted-foreground">{formatCurrency(p.oldPrice)}</td>
                        <td className="p-2 text-right font-bold text-primary">{formatCurrency(p.newPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <Button 
            onClick={handleConfirm} 
            disabled={loading || preview.length === 0} 
            className="w-full h-11"
          >
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Confirmar y Actualizar Precios"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

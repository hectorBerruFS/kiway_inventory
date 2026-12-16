"use client";

import { useState, useEffect } from "react";
import useSWR, { mutate } from "swr";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Building2, Pencil, Loader2 } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { toast } from "sonner";
import { swrArrayFetcher } from "@/lib/swr-fetcher";
import { DataError } from "@/components/dashboard/data-error";

interface Company {
  id: string;
  name: string;
  monthlyBudget: string;
  supervisorId: string;
  supervisorName: string;
  consumedBudget: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  role: number;
}

export default function CompaniesPage() {
  const { data: companies, error, isLoading } = useSWR<Company[]>("/api/companies", swrArrayFetcher<Company>);
  const { data: users, error: usersError } = useSWR<User[]>("/api/users", swrArrayFetcher<User>);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);

  const supervisors = users?.filter((u) => u.role >= 1) || [];

  function openEdit(company: Company) {
    setEditingCompany(company);
    setDialogOpen(true);
  }

  function openNew() {
    setEditingCompany(null);
    setDialogOpen(true);
  }

  return (
    <div className="flex flex-col gap-4 p-4 md:p-8 md:gap-8 lg:max-w-5xl lg:mx-auto lg:p-10">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-foreground md:text-2xl lg:text-3xl">Empresas</h1>
        <Button size="sm" className="gap-1 md:h-10 md:px-4 md:text-sm" onClick={openNew}>
          <Plus className="h-4 w-4" />
          Nueva
        </Button>
      </div>

      {usersError ? (
        <DataError message={usersError.message} />
      ) : error ? (
        <DataError message={error.message} />
      ) : isLoading ? (
        <div className="flex flex-col gap-3">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-lg" />
          ))}
        </div>
      ) : !companies || companies.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center p-10 text-center">
            <Building2 className="h-12 w-12 text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">No hay empresas</p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3 md:grid md:grid-cols-2 md:gap-4 lg:gap-6">
          {companies.map((company) => {
            const budget = Number(company.monthlyBudget);
            const consumed = Number(company.consumedBudget);
            const percentage = budget > 0 ? Math.min((consumed / budget) * 100, 100) : 0;
            const isOverBudget = consumed > budget;

            return (
              <Card key={company.id}>
                <CardContent className="p-4 md:p-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent md:h-11 md:w-11">
                        <Building2 className="h-4 w-4 text-accent-foreground md:h-5 md:w-5" />
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-foreground md:text-base">{company.name}</p>
                        <p className="text-xs text-muted-foreground">
                          Supervisor: {company.supervisorName}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEdit(company)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs md:text-sm">
                      <span className="text-muted-foreground">Presupuesto mensual</span>
                      <span className="font-semibold text-foreground">{formatCurrency(budget)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs md:text-sm">
                      <span className="text-muted-foreground">Consumido este mes</span>
                      <span className={isOverBudget ? "font-semibold text-destructive" : "text-foreground"}>
                        {formatCurrency(consumed)}
                      </span>
                    </div>
                    <Progress
                      value={percentage}
                      className={`h-2 ${isOverBudget ? "[&>div]:bg-destructive" : ""}`}
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CompanyDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        company={editingCompany}
        supervisors={supervisors}
      />
    </div>
  );
}

function CompanyDialog({
  open,
  onOpenChange,
  company,
  supervisors,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company: Company | null;
  supervisors: User[];
}) {
  const [loading, setLoading] = useState<boolean>(false);
  const [name, setName] = useState<string>("");
  const [monthlyBudget, setMonthlyBudget] = useState<string>("");
  const [supervisorId, setSupervisorId] = useState<string>("");

  useEffect(() => {
    if (company) {
      setName(company.name ?? "");
      setMonthlyBudget(company.monthlyBudget ?? "");
      setSupervisorId(company.supervisorId ?? "");
    } else {
      setName("");
      setMonthlyBudget("");
      setSupervisorId("");
    }
  }, [company, open]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = name.trim();
    const budgetNumber = Number(monthlyBudget);

    if (!trimmedName) {
      toast.error("El nombre es obligatorio");
      return;
    }

    if (!supervisorId) {
      toast.error("Debe seleccionar un supervisor");
      return;
    }

    if (isNaN(budgetNumber) || budgetNumber < 0) {
      toast.error("Presupuesto inválido");
      return;
    }

    setLoading(true);

    try {
      const body = {
        name: trimmedName,
        monthlyBudget: budgetNumber,
        supervisorId,
      };

      const url = company
        ? `/api/companies/${company.id}`
        : "/api/companies";

      const method = company ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Error al guardar");
      }

      toast.success(company ? "Empresa actualizada" : "Empresa creada");

      await mutate("/api/companies");

      onOpenChange(false);
    } catch (err) {
      if (err instanceof Error) {
        toast.error(err.message);
      } else {
        toast.error("Error al guardar empresa");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm md:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {company ? "Editar Empresa" : "Nueva Empresa"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label>Nombre</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Presupuesto Mensual</Label>
            <Input
              type="number"
              step="0.01"
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label>Supervisor</Label>
            <Select
              value={supervisorId}
              onValueChange={(value) => setSupervisorId(value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar supervisor" />
              </SelectTrigger>
              <SelectContent>
                {supervisors.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} ({s.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button type="submit" disabled={loading} className="md:h-12 md:text-base">
            {loading ? "Guardando..." : company ? "Guardar Cambios" : "Crear Empresa"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

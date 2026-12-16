"use client";

import useSWR from "swr";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, Settings2, Clock, CheckCircle2, XCircle, AlertTriangle, FileText } from "lucide-react";
import { StatusBadge } from "./supervisor-dashboard";
import { formatCurrency } from "@/lib/format";
import { swrArrayFetcher } from "@/lib/swr-fetcher";
import { DataError } from "@/components/dashboard/data-error";

interface Order {
  id: string;
  companyName: string;
  supervisorName: string;
  status: string;
  total: string;
  createdAt: string;
  budgetAssessment?: {
    withinBudget: boolean;
    exceededBy: string;
    availableBeforeApproval: string;
    approvedConsumed: string;
    monthlyBudget: string;
    month: string;
  };
}

interface ExtraAuth {
  id: string;
  companyName: string;
  supervisorName: string;
  month: string;
  reason: string;
  createdAt: string;
}

export function AdminDashboard() {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const { data: pendingOrders, error: ordersError, isLoading: ordersLoading } = useSWR<Order[]>(
    `/api/orders?status=sent&month=all`,
    swrArrayFetcher<Order>
  );
  const { data: monthOrders, error: monthOrdersError } = useSWR<Order[]>(`/api/orders?month=${currentMonth}`, swrArrayFetcher<Order>);

  const { data: extraAuths, error: authsError, mutate: mutateAuths, isLoading: authsLoading } = useSWR<ExtraAuth[]>(
    "/api/extra-authorizations",
    swrArrayFetcher<ExtraAuth>
  );

  async function handleAction(id: string, approve: boolean) {
    try {
      const res = await fetch(`/api/extra-authorizations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approve }),
      });
      if (!res.ok) throw new Error("Error al procesar acción");
      mutateAuths();
    } catch (error) {
      console.error(error);
    }
  }

  const stats = {
    pending: pendingOrders?.length || 0,
    approved: monthOrders?.filter((o) => o.status === "approved").length || 0,
    rejected: monthOrders?.filter((o) => o.status === "rejected").length || 0,
  };

  return (
    <div className="flex flex-col gap-6 p-4 pb-12 md:p-8 md:gap-8 lg:max-w-5xl lg:mx-auto lg:p-10">
      <h1 className="text-xl font-bold text-foreground md:text-2xl lg:text-3xl">Panel de Administracion</h1>
      {monthOrdersError && <DataError message={monthOrdersError.message} />}

      <div className="grid grid-cols-3 gap-3 md:gap-5 lg:gap-6">
  {/* Pendientes */}
  <Link href={{ pathname: "/dashboard/orders", query: { status: "sent", month: "all" } }} prefetch={false}>
    <Card className="cursor-pointer hover:shadow-md transition">
      <CardContent className="flex flex-col items-center p-3 md:p-5 lg:p-6">
        <Clock className="h-5 w-5 text-chart-3 mb-1 md:h-7 md:w-7" />
        <span className="text-2xl font-bold text-foreground md:text-3xl lg:text-4xl">
          {ordersError ? "N/D" : stats.pending}
        </span>
        <span className="text-xs text-muted-foreground md:text-sm">Pendientes</span>
      </CardContent>
    </Card>
  </Link>

  {/* Aprobados */}
  <Link href={{ pathname: "/dashboard/orders", query: { status: "approved", month: currentMonth } }} prefetch={false}>
    <Card className="cursor-pointer hover:shadow-md transition">
      <CardContent className="flex flex-col items-center p-3 md:p-5 lg:p-6">
        <CheckCircle2 className="h-5 w-5 text-green-500 mb-1 md:h-7 md:w-7" />
        <span className="text-2xl font-bold text-foreground md:text-3xl lg:text-4xl">
          {monthOrdersError ? "N/D" : stats.approved}
        </span>
        <span className="text-xs text-muted-foreground md:text-sm">Aprobados</span>
      </CardContent>
    </Card>
  </Link>

  {/* Rechazados */}
  <Link href={{ pathname: "/dashboard/orders", query: { status: "rejected", month: currentMonth } }} prefetch={false}>
    <Card className="cursor-pointer hover:shadow-md transition">
      <CardContent className="flex flex-col items-center p-3 md:p-5 lg:p-6">
        <XCircle className="h-5 w-5 text-destructive mb-1 md:h-7 md:w-7" />
        <span className="text-2xl font-bold text-foreground md:text-3xl lg:text-4xl">
          {monthOrdersError ? "N/D" : stats.rejected}
        </span>
        <span className="text-xs text-muted-foreground md:text-sm">Rechazados</span>
      </CardContent>
    </Card>
  </Link>
</div>


      <div className="grid grid-cols-3 gap-3 md:gap-5 lg:gap-6">
        <Link href="/dashboard/orders" prefetch={false}>
          <Card className="hover:bg-accent/50 transition-colors cursor-pointer">
            <CardContent className="flex flex-col items-center p-4 md:p-6 lg:p-7">
              <ShoppingCart className="h-6 w-6 text-primary mb-1 md:h-8 md:w-8" />
              <span className="text-xs font-medium text-foreground md:text-sm lg:text-base">Pedidos</span>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/receipts" prefetch={false}>
          <Card className="hover:bg-accent/50 transition-colors cursor-pointer">
            <CardContent className="flex flex-col items-center p-4 md:p-6 lg:p-7">
              <FileText className="h-6 w-6 text-primary mb-1 md:h-8 md:w-8" />
              <span className="text-xs font-medium text-foreground md:text-sm lg:text-base">Remitos</span>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/settings" prefetch={false}>
          <Card className="hover:bg-accent/50 transition-colors cursor-pointer">
            <CardContent className="flex flex-col items-center p-4 md:p-6 lg:p-7">
              <Settings2 className="h-6 w-6 text-primary mb-1 md:h-8 md:w-8" />
              <span className="text-xs font-medium text-foreground md:text-sm lg:text-base">Ajustes</span>
            </CardContent>
          </Card>
        </Link>
      </div>

          {/* Pedidos Pendientes de Aprobacion Section */}
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-foreground md:text-xl lg:text-2xl">Pedidos Pendientes de Aprobacion</h2>

        {ordersError ? (
          <DataError message={ordersError.message} />
        ) : ordersLoading ? (
          <div className="flex flex-col gap-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-lg" />
            ))}
          </div>
        ) : !pendingOrders || pendingOrders.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center p-8 text-center">
              <CheckCircle2 className="h-10 w-10 text-green-500 mb-2" />
              <p className="text-sm text-muted-foreground">No hay pedidos pendientes</p>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-2">
            {pendingOrders.map((order) => (
              <Link key={order.id} href={`/dashboard/orders/${order.id}`} prefetch={false}>
                <Card className="hover:bg-accent/50 transition-colors">
                  <CardContent className="p-3 md:p-4 lg:p-5">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-semibold text-foreground md:text-base">{order.companyName}</p>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">
                        Por: {order.supervisorName} -{" "}
                        {new Date(order.createdAt).toLocaleDateString("es-AR")}
                      </p>
                      <span className="text-sm font-bold text-foreground md:text-base">
                        {formatCurrency(Number(order.total))}
                      </span>
                    </div>
                    {order.budgetAssessment && (
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p
                          className={`text-xs font-medium ${
                            order.budgetAssessment.withinBudget
                              ? "text-green-600"
                              : "text-amber-700"
                          }`}
                        >
                          {order.budgetAssessment.withinBudget
                            ? "En presupuesto"
                            : `Excede presupuesto por ${formatCurrency(
                                Number(order.budgetAssessment.exceededBy)
                              )}`}
                        </p>
                        <span className="text-[11px] text-muted-foreground">
                          Mes: {order.budgetAssessment.month}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Autorizaciones Extra Section */}
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-foreground flex items-center gap-2 md:text-xl lg:text-2xl">
          <AlertTriangle className="h-5 w-5 text-amber-500" />
          Solicitudes de Pedido Extra
        </h2>

        {authsError ? (
          <DataError message={authsError.message} />
        ) : authsLoading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
        ) : !extraAuths || extraAuths.length === 0 ? (
          <Card className="border-border bg-muted/30">
            <CardContent className="flex flex-col items-center justify-center p-6 text-center">
              <CheckCircle2 className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-xs text-muted-foreground">No hay solicitudes de pedidos extra pendientes</p>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-2">
            {extraAuths.map((auth) => (
              <Card key={auth.id} className="border-amber-200 bg-amber-50/30">
                <CardContent className="p-3 md:p-4 lg:p-5">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="text-sm font-bold text-foreground md:text-base">{auth.companyName}</p>
                      <p className="text-xs text-muted-foreground md:text-sm">Periodo: {auth.month}</p>
                    </div>
                  </div>
                  <div className="bg-white/50 p-2 rounded border border-amber-100 mb-3">
                    <p className="text-xs italic text-foreground">"{auth.reason}"</p>
                  </div>
                  <div className="flex gap-2 mb-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-10 text-destructive border-destructive/20 hover:bg-destructive/5 md:h-11 md:text-sm"
                      onClick={() => handleAction(auth.id, false)}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Rechazar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-10 text-green-700 border-green-200 bg-green-50 hover:bg-green-100 md:h-11 md:text-sm"
                      onClick={() => handleAction(auth.id, true)}
                    >
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Autorizar
                    </Button>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Solicitado por: {auth.supervisorName} - {new Date(auth.createdAt).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>


    </div>
  );
}

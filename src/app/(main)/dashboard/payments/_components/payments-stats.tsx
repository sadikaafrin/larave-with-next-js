"use client";

import * as React from "react";
import { Banknote, FileText, Wallet } from "lucide-react";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api/v1/admin/";
const PAYMENT_API_URL = process.env.NEXT_PUBLIC_API_PAYMENT_URL || "payments";

const getPaymentUrl = (path: string = '') => {
  let baseUrl = API_BASE_URL;
  if (!baseUrl.endsWith('/')) baseUrl += '/';
  const paymentPath = PAYMENT_API_URL.replace(/^\/|\/$/g, '');
  const cleanPath = path.replace(/^\/|\/$/g, '');
  const fullPath = cleanPath ? `${paymentPath}/${cleanPath}` : paymentPath;
  return `${baseUrl}${fullPath}`.replace(/([^:]\/)\/+/g, "$1");
};

interface PaymentsStatsProps {
  refreshTrigger?: number;
}

interface PaymentStats {
  totalRecords: number;
  fullPaidCount: number;
  fullPaidAmount: number;
  partialPaidCount: number;
  partialPaidAmount: number;
}

export function PaymentsStats({ refreshTrigger }: PaymentsStatsProps) {
  const [stats, setStats] = React.useState<PaymentStats>({
    totalRecords: 0,
    fullPaidCount: 0,
    fullPaidAmount: 0,
    partialPaidCount: 0,
    partialPaidAmount: 0,
  });
  const [isLoading, setIsLoading] = React.useState(true);

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const url = getPaymentUrl();
      console.log("Fetching payments from:", url);
      
      const response = await fetch(url, {
        headers: { 
          Accept: "application/json", 
          "Content-Type": "application/json" 
        },
      });

      if (!response.ok) throw new Error(`Failed to fetch payments: ${response.status}`);

      const result = await response.json();
      let paymentsData = [];
      
      if (result.data && Array.isArray(result.data)) {
        paymentsData = result.data;
      } else if (Array.isArray(result)) {
        paymentsData = result;
      } else if (result.payments && Array.isArray(result.payments)) {
        paymentsData = result.payments;
      }

      console.log(`Found ${paymentsData.length} payments`);

      const totalRecords = paymentsData.length;
      
      // Calculate total paid amount from all payments
      const fullPaidAmount = paymentsData.reduce((sum: number, payment: any) => sum + (payment.paid_amount || 0), 0);
      const fullPaidCount = paymentsData.length;
      
      // For partial payments - you can customize this logic based on your business rules
      // For example, if you have an order_total field, you can compare paid_amount vs order_total
      const partialPaidAmount = 0;
      const partialPaidCount = 0;

      setStats({
        totalRecords,
        fullPaidCount,
        fullPaidAmount,
        partialPaidCount,
        partialPaidAmount,
      });
      
    } catch (error) {
      console.error("Error fetching payment stats:", error);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    fetchStats();
  }, [refreshTrigger]);

  const statItems = [
    {
      title: "Total Records",
      value: isLoading ? "..." : stats.totalRecords.toString(),
      subtitle: "Total payment entries",
      icon: FileText,
    },
    {
      title: "Full Paid",
      value: isLoading ? "..." : `৳${stats.fullPaidAmount.toLocaleString()}`,
      subtitle: `${stats.fullPaidCount} transactions`,
      icon: Banknote,
    },
    {
      title: "Partially Paid",
      value: isLoading ? "..." : `৳${stats.partialPaidAmount.toLocaleString()}`,
      subtitle: `${stats.partialPaidCount} transactions`,
      icon: Wallet,
    },
  ];

  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10">
        <div className="grid grid-cols-1 *:data-[slot=card]:rounded-none *:data-[slot=card]:ring-0 [&>*]:border-b md:grid-cols-3 md:[&>*]:border-b-0 md:[&>*:not(:last-child)]:border-r md:[&>*:last-child]:border-r-0">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <CardTitle className="font-normal text-sm">Loading...</CardTitle>
                <CardAction>
                  <div className="size-4 bg-muted rounded" />
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-col gap-1">
                <div className="h-6 w-24 bg-muted rounded"></div>
                <div className="h-3 w-32 bg-muted rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl bg-card shadow-xs ring-1 ring-foreground/10">
      <div className="grid grid-cols-1 *:data-[slot=card]:rounded-none *:data-[slot=card]:ring-0 [&>*]:border-b md:grid-cols-3 md:[&>*]:border-b-0 md:[&>*:not(:last-child)]:border-r md:[&>*:last-child]:border-r-0">
        {statItems.map((stat, i) => (
          <Card key={i}>
            <CardHeader>
              <CardTitle className="font-normal text-sm">{stat.title}</CardTitle>
              <CardAction>
                <stat.icon className="size-4 text-muted-foreground" />
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              <div className="font-medium text-xl tabular-nums leading-none tracking-tight">{stat.value}</div>
              <p className="text-muted-foreground text-xs">{stat.subtitle}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
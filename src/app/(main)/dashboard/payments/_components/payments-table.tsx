"use client";

import * as React from "react";

import {
  type ColumnDef,
  type ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type PaginationState,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { Archive, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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

type PaymentItem = {
  id: number;
  order_no: string;
  payment_method: string;
  acc_number: string | null;
  transaction_id: string | null;
  paid_amount: number;
  store_amount: number;
  created_at: string;
  updated_at: string;
  status: "Full Paid" | "Partially Paid";
};

interface PaymentsTableProps {
  refreshTrigger?: number;
}

export function PaymentsTable({ refreshTrigger }: PaymentsTableProps) {
  const [payments, setPayments] = React.useState<PaymentItem[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [pagination, setPagination] = React.useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const [searchQuery, setSearchQuery] = React.useState("");
  const [methodFilter, setMethodFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");

  const fetchPayments = async () => {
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

      // Direct mapping to database fields with status calculation
      const transformedData: PaymentItem[] = paymentsData.map((payment: any) => {
        // Calculate status based on paid_amount vs store_amount
        // Full Paid if paid_amount equals store_amount, otherwise Partially Paid
        const isFullPaid = payment.paid_amount >= payment.store_amount;
        
        return {
          id: payment.id,
          order_no: payment.order_no,
          payment_method: payment.payment_method,
          acc_number: payment.acc_number,
          transaction_id: payment.transaction_id,
          paid_amount: payment.paid_amount,
          store_amount: payment.store_amount,
          created_at: payment.created_at,
          updated_at: payment.updated_at,
          status: isFullPaid ? "Full Paid" : "Partially Paid",
        };
      });

      setPayments(transformedData);
    } catch (error) {
      console.error("Error fetching payments:", error);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    fetchPayments();
  }, [refreshTrigger]);

  const columns: ColumnDef<PaymentItem>[] = [
    {
      id: "search",
      accessorFn: (row) => `${row.order_no} ${row.transaction_id || ''} ${row.acc_number || ''}`,
      filterFn: "includesString",
      enableHiding: true,
    },
    {
      accessorKey: "payment_method",
      filterFn: "equals",
      enableHiding: true,
    },
    {
      accessorKey: "status",
      filterFn: "equals",
      enableHiding: true,
    },
    {
      accessorKey: "id",
      header: "#",
      cell: ({ row }) => <span className="font-medium text-muted-foreground">{row.index + 1}</span>,
    },
    {
      accessorKey: "order_no",
      header: "Order ID",
      cell: ({ row }) => <span className="font-medium">{row.original.order_no}</span>,
    },
    {
      accessorKey: "payment_method",
      header: "Method",
      cell: ({ row }) => {
        const method = row.original.payment_method;
        let displayMethod = method;
        if (method === 'bkash') displayMethod = 'bKash';
        if (method === 'nagad') displayMethod = 'Nagad';
        if (method === 'rocket') displayMethod = 'Rocket';
        if (method === 'sslcommerz') displayMethod = 'SSLCommerz';
        if (method === 'cash_on_delivery') displayMethod = 'Cash on Delivery';
        return <span className="capitalize">{displayMethod}</span>;
      },
    },
    {
      accessorKey: "acc_number",
      header: "Account",
      cell: ({ row }) => <span className="text-muted-foreground">{row.original.acc_number || '-'}</span>,
    },
    {
      accessorKey: "transaction_id",
      header: "Transaction",
      cell: ({ row }) => <span className="text-muted-foreground">{row.original.transaction_id || '-'}</span>,
    },
    {
      accessorKey: "paid_amount",
      header: "Paid Amount",
      cell: ({ row }) => (
        <span className="tabular-nums font-medium text-emerald-600 dark:text-emerald-500">
          ৳{row.original.paid_amount.toLocaleString()}
        </span>
      ),
    },
    {
      accessorKey: "store_amount",
      header: "Store Amount",
      cell: ({ row }) => (
        <span className="tabular-nums font-medium text-blue-600 dark:text-blue-500">
          ৳{row.original.store_amount.toLocaleString()}
        </span>
      ),
    },
    {
      accessorKey: "created_at",
      header: "Date",
      cell: ({ row }) => {
        const date = new Date(row.original.created_at);
        return <span className="text-muted-foreground tabular-nums">{date.toLocaleDateString()}</span>;
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status;
        return (
          <Badge variant={status === "Full Paid" ? "default" : "secondary"}>
            {status}
          </Badge>
        );
      },
    },
  ];

  // Apply client-side date filtering
  const filteredPayments = React.useMemo(() => {
    let filtered = [...payments];
    
    // Apply date range filter
    if (dateFrom) {
      const fromDate = new Date(dateFrom);
      filtered = filtered.filter(payment => new Date(payment.created_at) >= fromDate);
    }
    
    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59);
      filtered = filtered.filter(payment => new Date(payment.created_at) <= toDate);
    }
    
    return filtered;
  }, [payments, dateFrom, dateTo]);

  const table = useReactTable({
    data: filteredPayments,
    columns,
    state: {
      columnFilters,
      sorting,
      columnVisibility: { search: false, payment_method: false, status: false },
      pagination,
    },
    getRowId: (row) => row.id.toString(),
    onColumnFiltersChange: setColumnFilters,
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const totalCount = table.getFilteredRowModel().rows.length;

  const handleFilter = () => {
    table.getColumn("search")?.setFilterValue(searchQuery || undefined);
    table.getColumn("payment_method")?.setFilterValue(methodFilter === "all" ? undefined : methodFilter);
    table.getColumn("status")?.setFilterValue(statusFilter === "all" ? undefined : statusFilter);
    table.setPageIndex(0);
  };

  const handleReset = () => {
    setSearchQuery("");
    setMethodFilter("all");
    setStatusFilter("all");
    setDateFrom("");
    setDateTo("");
    table.resetColumnFilters();
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="font-normal text-muted-foreground text-sm">All Transactions</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-muted-foreground">Loading payments...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-normal text-muted-foreground text-sm">All Transactions</CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-4 px-0">
        <div className="flex flex-wrap items-center gap-3 px-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-8 w-60 rounded-[min(var(--radius-md),12px)] pl-8"
              placeholder="Order ID / Transaction ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <Select value={methodFilter} onValueChange={setMethodFilter}>
            <SelectTrigger className="h-8 w-[140px]">
              <SelectValue placeholder="Method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Methods</SelectItem>
              <SelectItem value="bkash">bKash</SelectItem>
              <SelectItem value="nagad">Nagad</SelectItem>
              <SelectItem value="rocket">Rocket</SelectItem>
              <SelectItem value="sslcommerz">SSLCommerz</SelectItem>
              <SelectItem value="cash_on_delivery">Cash on Delivery</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-8 w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Full Paid">Full Paid</SelectItem>
              <SelectItem value="Partially Paid">Partially Paid</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2">
            <Input
              type="date"
              className="h-8 w-[140px]"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              placeholder="Date From"
            />
            <span className="text-muted-foreground text-xs">-</span>
            <Input
              type="date"
              className="h-8 w-[140px]"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              placeholder="Date To"
            />
          </div>

          <Button size="sm" onClick={handleFilter}>
            Filter
          </Button>
          <Button size="sm" variant="outline" onClick={handleReset}>
            Reset
          </Button>
        </div>

        <div className="overflow-hidden">
          <Table className="**:data-[slot='table-cell']:px-4.5 **:data-[slot='table-head']:px-4.5">
            <TableHeader className="border-t **:data-[slot='table-head']:h-11 **:data-[slot='table-head']:font-normal **:data-[slot='table-head']:text-foreground **:data-[slot='table-head']:text-sm">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id} colSpan={header.colSpan}>
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody className="**:data-[slot='table-row']:border-border/50 **:data-[slot='table-cell']:py-3 **:data-[slot='table-row']:hover:bg-transparent">
              {table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={table.getVisibleLeafColumns().length} className="h-24 text-center">
                    <div className="flex flex-col items-center justify-center gap-3 py-8">
                      <Archive className="size-6 text-muted-foreground" />
                      <p className="text-sm font-medium text-muted-foreground">No records found</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between px-4 pb-1">
          <p className="text-muted-foreground text-sm">
            Viewing {table.getRowModel().rows.length} of {totalCount} records
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="hidden size-8 lg:flex"
              size="icon"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
            >
              <span className="sr-only">Go to first page</span>
              <ChevronsLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              className="size-8"
              size="icon"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <span className="sr-only">Go to previous page</span>
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              className="size-8"
              size="icon"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <span className="sr-only">Go to next page</span>
              <ChevronRight className="size-4" />
            </Button>
            <Button
              variant="outline"
              className="hidden size-8 lg:flex"
              size="icon"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
            >
              <span className="sr-only">Go to last page</span>
              <ChevronsRight className="size-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
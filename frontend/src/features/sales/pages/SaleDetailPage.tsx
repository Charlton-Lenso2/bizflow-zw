import { CustomSelect } from "../../../components/ui/CustomSelect";
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useParams } from 'react-router-dom'
import { CreditCard, Printer, Wallet } from 'lucide-react'
import { Alert } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { useBusiness } from '../../business/hooks/useActiveBusiness'
import {
  fetchSaleDetail,
  getSaleStatusLabel,
  makeCustomerPayment,
  refundPackagingDeposit,
} from '../services/salesService'
import type { SaleDetailRow } from '../types/sales'

const PAYMENT_OPTIONS = ['cash', 'bank_transfer', 'mobile_money']

function formatMoney(value: number | null | undefined, currency: string | null | undefined): string {
  const amount = Number(value ?? 0)
  const code = String(currency ?? 'USD').trim().toUpperCase() === 'ZWG' ? 'ZWG' : 'USD'
  return `${code} ${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0)}`
}

function readRpcBalance(result: Record<string, unknown> | null | undefined): number | null {
  if (!result) {
    return null
  }

  for (const key of ['remaining_balance', 'outstanding_balance', 'balance_remaining', 'new_balance', 'balance']) {
    const value = result[key]
    if (value == null) {
      continue
    }
    const numeric = Number(value)
    if (Number.isFinite(numeric)) {
      return numeric
    }
  }

  return null
}

function isDepositHeld(status: string | null | undefined): boolean {
  const value = String(status ?? '').trim().toLowerCase()
  return value === 'held' || value === 'pending_refund' || value === 'pending' || value === 'active'
}

export function SaleDetailPage() {
  const { activeBusinessId, businesses, activeBusiness } = useBusiness()
  const { saleId } = useParams()
  const [sale, setSale] = useState<SaleDetailRow | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false)
  const [isRefundingDepositId, setIsRefundingDepositId] = useState<string | null>(null)
  const [paymentForm, setPaymentForm] = useState({ amount: '', paymentMethod: 'cash', reference: '' })
  const [paymentStatus, setPaymentStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [depositStatus, setDepositStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const currentBusinessRole = useMemo(() => {
    if (!activeBusinessId) {
      return null
    }

    return businesses.find((membership) => membership.business_id === activeBusinessId)?.role ?? null
  }, [activeBusinessId, businesses])

  const paymentEntries = useMemo(
    () => (sale?.payments ?? []).filter((entry) => entry.entry_type === 'payment'),
    [sale],
  )

  const outstandingBalance = useMemo(() => {
    if (!sale) return 0

    const paidTotal = paymentEntries.reduce(
      (sum, entry) => sum + Math.abs(Number(entry.amount ?? 0)),
      0,
    )

    return Math.max(Number(sale.total_amount ?? 0) - paidTotal, 0)
  }, [sale, paymentEntries])

  const totalPaid = paymentEntries.reduce(
    (sum, entry) => sum + Math.abs(Number(entry.amount ?? 0)),
    0,
  )

  const loadSale = async () => {
    if (!activeBusinessId || !saleId) {
      return
    }

    const nextSale = await fetchSaleDetail(activeBusinessId, saleId)
    setSale(nextSale)
  }

  useEffect(() => {
    if (!activeBusinessId || !saleId) {
      return
    }

    let isMounted = true

    const loadSaleData = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const nextSale = await fetchSaleDetail(activeBusinessId, saleId)
        if (!isMounted) {
          return
        }
        setSale(nextSale)
      } catch (err) {
        console.error('Failed to fetch sale detail', err)
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'The sale detail could not be loaded.')
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    void loadSaleData()

    return () => {
      isMounted = false
    }
  }, [activeBusinessId, saleId])

  const handleRecordPayment = async () => {
    if (!sale || !activeBusinessId || !saleId) {
      setPaymentStatus({ type: 'error', text: 'A sale is required before recording a payment.' })
      return
    }

    const amount = Number(paymentForm.amount)

    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentStatus({ type: 'error', text: 'Enter a valid payment amount greater than zero.' })
      return
    }

    if (amount > outstandingBalance) {
      setPaymentStatus({ type: 'error', text: 'The payment cannot exceed the outstanding balance.' })
      return
    }

    if (!paymentForm.paymentMethod.trim()) {
      setPaymentStatus({ type: 'error', text: 'Choose a payment method.' })
      return
    }

    setIsSubmittingPayment(true)
    setPaymentStatus(null)

    try {
      const result = await makeCustomerPayment({
        businessId: activeBusinessId,
        saleId: sale.id,
        amount,
        paymentMethod: paymentForm.paymentMethod,
        reference: paymentForm.reference.trim(),
      })

      const remainingBalance = readRpcBalance(result)
      const remainingAmount = Number.isFinite(remainingBalance) ? remainingBalance : Math.max(outstandingBalance - amount, 0)

      try {
        await loadSale()
        setPaymentStatus({
          type: 'success',
          text: `Payment recorded successfully. Remaining balance: ${formatMoney(remainingAmount, sale.currency)}.`,
        })
        setPaymentForm({ amount: '', paymentMethod: 'cash', reference: '' })
      } catch (refreshError) {
        console.error('Failed to refresh sale after customer payment', refreshError)
        setPaymentStatus({
          type: 'success',
          text: `Payment recorded successfully. Remaining balance: ${formatMoney(remainingAmount, sale.currency)}. The displayed sale data could not refresh.`,
        })
      }
    } catch (err) {
      console.error('Failed to record customer payment', err)
      setPaymentStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'The payment could not be recorded.',
      })
    } finally {
      setIsSubmittingPayment(false)
    }
  }

  const handleRefundDeposit = async (depositId: string) => {
    if (!window.confirm('Refund this packaging deposit? This cannot be undone from the UI.')) {
      return
    }

    setIsRefundingDepositId(depositId)
    setDepositStatus(null)

    try {
      await refundPackagingDeposit(depositId)

      try {
        await loadSale()
        setDepositStatus({
          type: 'success',
          text: 'Packaging deposit refund was processed successfully.',
        })
      } catch (refreshError) {
        console.error('Failed to refresh sale after deposit refund', refreshError)
        setDepositStatus({
          type: 'success',
          text: 'Packaging deposit refund was processed successfully, but the sale details could not refresh.',
        })
      }
    } catch (err) {
      console.error('Failed to refund packaging deposit', err)
      setDepositStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'The deposit refund could not be processed.',
      })
    } finally {
      setIsRefundingDepositId(null)
    }
  }

  if (isLoading) {
    return <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">Loading sale…</div>
  }

  if (error) {
    return <Alert variant="error" title="Sale detail unavailable">{error}</Alert>
  }

  if (!sale) {
    return <Alert variant="info" title="No sale found">This sale is not available in the current business.</Alert>
  }

  const canRecordPayment = sale.status === 'completed' && outstandingBalance > 0
  const canRefundDeposits = ['owner', 'administrator', 'manager'].includes((currentBusinessRole ?? '').toLowerCase())

  return (
    <>
      <div className="space-y-6">
      <div className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Sale detail</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{sale.sale_number ?? 'Draft sale'}</h1>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {getSaleStatusLabel(sale.status)}
          </span>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/30">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Customer</p>
            <p className="mt-2 font-medium text-slate-900 dark:text-white">{sale.customers ? `${sale.customers.full_name ?? ''} ${sale.customers.business_name ?? ''}`.trim() || 'Customer' : 'Unknown customer'}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/30">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Issued</p>
            <p className="mt-2 font-medium text-slate-900 dark:text-white">{sale.created_at ? new Date(sale.created_at).toLocaleString() : '—'}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/30">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Outstanding</p>
            <p className="mt-2 font-medium text-slate-900 dark:text-white">{formatMoney(outstandingBalance, sale.currency)}</p>
          </div>
        </div>
      </div>

      {canRecordPayment ? (
        <div className="rounded-[26px] border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
            <CreditCard className="h-5 w-5" />
            Record payment
          </div>

          {paymentStatus ? (
            <div className="mb-4">
              <Alert variant={paymentStatus.type === 'error' ? 'error' : 'success'} title={paymentStatus.type === 'error' ? 'Payment issue' : 'Payment recorded'}>{paymentStatus.text}</Alert>
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-3">
            <label className="block text-sm text-slate-700 dark:text-slate-200">
              <span className="mb-1 block">Amount</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={paymentForm.amount}
                onChange={(event) => setPaymentForm((current) => ({ ...current, amount: event.target.value }))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </label>

            <label className="block text-sm text-slate-700 dark:text-slate-200">
              <span className="mb-1 block">Payment method</span>
              <CustomSelect
  value={paymentForm.paymentMethod}
  onChange={(value) =>
    setPaymentForm((current) => ({
      ...current,
      paymentMethod: value,
    }))
  }
  options={PAYMENT_OPTIONS.map((option) => ({
    value: option,
    label: option.replace(/_/g, " "),
  }))}
/>
            </label>

            <label className="block text-sm text-slate-700 dark:text-slate-200">
              <span className="mb-1 block">Reference (optional)</span>
              <input
                type="text"
                value={paymentForm.reference}
                onChange={(event) => setPaymentForm((current) => ({ ...current, reference: event.target.value }))}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </label>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">Available balance: <span className="font-semibold text-slate-900 dark:text-white">{formatMoney(outstandingBalance, sale.currency)}</span></p>
            <Button type="button" variant="primary" onClick={handleRecordPayment} disabled={isSubmittingPayment} isLoading={isSubmittingPayment}>
              Record payment
            </Button>
          </div>
        </div>
      ) : null}

      <div className="rounded-[26px] border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Payment history</h2>
        </div>

        {paymentEntries.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No payments have been recorded for this sale.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="pb-3 pr-4 font-medium">Date</th>
                  <th className="pb-3 pr-4 font-medium">Amount</th>
                  <th className="pb-3 pr-4 font-medium">Method</th>
                  <th className="pb-3 pr-4 font-medium">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {paymentEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">{entry.created_at ? new Date(entry.created_at).toLocaleString() : '—'}</td>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">{formatMoney(Math.abs(Number(entry.amount ?? 0)), sale.currency)}</td>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">{entry.payment_method ?? '—'}</td>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">{entry.reference ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-[26px] border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
          <Wallet className="h-5 w-5" />
          Packaging deposits
        </div>

        {depositStatus ? (
          <div className="mb-4">
            <Alert variant={depositStatus.type === 'error' ? 'error' : 'success'} title={depositStatus.type === 'error' ? 'Deposit issue' : 'Deposit update'}>{depositStatus.text}</Alert>
          </div>
        ) : null}

        {(sale.packaging_deposits ?? []).length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No packaging deposits are attached to this sale.</p>
        ) : (
          <div className="space-y-3">
            {(sale.packaging_deposits ?? []).map((deposit) => {
              const status = String(deposit.status ?? '').trim()
              const refundable = isDepositHeld(status)
              const packagingName = deposit.packaging_types?.name ?? deposit.packaging_type_name ?? 'Packaging'

              return (
                <div
                  key={deposit.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/30"
                >
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">
                        {packagingName}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        Quantity: {deposit.quantity_owed ?? 0} · Status:{" "}
                        {status || "Unknown"}
                      </p>
                    </div>
                    <div className="text-right text-sm text-slate-700 dark:text-slate-200">
                      <div>
                        Amount: {formatMoney(deposit.amount, deposit.currency)}
                      </div>
                      <div>{deposit.currency ?? "USD"}</div>
                    </div>
                  </div>

                  {refundable && canRefundDeposits ? (
                    <div className="mt-3 flex justify-end">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => handleRefundDeposit(deposit.id)}
                        disabled={isRefundingDepositId === deposit.id}
                        isLoading={isRefundingDepositId === deposit.id}
                      >
                        Refund deposit
                      </Button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-[26px] border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-white">Line items</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-slate-500 dark:text-slate-400">
              <tr>
                <th className="pb-3 pr-4 font-medium">Product</th>
                <th className="pb-3 pr-4 font-medium">Qty</th>
                <th className="pb-3 pr-4 font-medium">Unit price</th>
                <th className="pb-3 pr-4 font-medium">Discount</th>
                <th className="pb-3 pr-4 font-medium">Line total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {(sale.sale_items ?? []).map((item) => (
                <tr key={item.id}>
                  <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">{item.product_name_snapshot ?? 'Product'}</td>
                  <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">{item.quantity_crates ?? 0}</td>
                  <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">{formatMoney(item.unit_price, sale.currency)}</td>
                  <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">{formatMoney(item.discount_amount, sale.currency)}</td>
                  <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">{formatMoney(item.line_total, sale.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Document</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Receipt preview</h2>
        </div>
        <Button type="button" variant="secondary" onClick={() => window.print()}>
          <span className="inline-flex items-center gap-2">
            <Printer className="h-4 w-4" />
            Print receipt
          </span>
        </Button>
      </div>

      <div className="rounded-[26px] border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 print:shadow-none">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-700">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Non-fiscal receipt</p>
            <h3 className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">{sale.sale_number ?? 'Draft sale'}</h3>
          </div>
          <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {getSaleStatusLabel(sale.status)}
          </span>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Customer</p>
            <p className="mt-2 font-medium text-slate-900 dark:text-white">{sale.customers ? `${sale.customers.full_name ?? ''} ${sale.customers.business_name ?? ''}`.trim() || 'Customer' : 'Unknown customer'}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">Date</p>
            <p className="mt-2 font-medium text-slate-900 dark:text-white">{sale.created_at ? new Date(sale.created_at).toLocaleString() : '—'}</p>
          </div>
        </div>

        <div className="mt-6 space-y-2 text-sm text-slate-700 dark:text-slate-200">
          {(sale.sale_items ?? []).map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3">
              <span>{item.product_name_snapshot ?? 'Product'} × {item.quantity_crates ?? 0}</span>
              <span>{formatMoney(item.line_total, sale.currency)}</span>
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-2 border-t border-slate-200 pt-4 text-sm dark:border-slate-700">
          <div className="flex items-center justify-between text-slate-700 dark:text-slate-200">
            <span>Subtotal</span>
            <span>{formatMoney(sale.subtotal, sale.currency)}</span>
          </div>
          <div className="flex items-center justify-between text-slate-700 dark:text-slate-200">
            <span>Discount</span>
            <span>{formatMoney(sale.discount_amount, sale.currency)}</span>
          </div>
          <div className="flex items-center justify-between text-base font-semibold text-slate-900 dark:text-white">
            <span>Total</span>
            <span>{formatMoney(sale.total_amount, sale.currency)}</span>
          </div>
          <div className="flex items-center justify-between text-slate-700 dark:text-slate-200">
            <span>Outstanding balance</span>
            <span>{formatMoney(outstandingBalance, sale.currency)}</span>
          </div>
        </div>
      </div>
    </div>
      {createPortal(
        <div className="receipt-print-root" aria-hidden="true">
          <article className="receipt-paper">
            <header className="receipt-header">
              <div className="receipt-brand">
                {activeBusiness?.logo_url ? (
                  <img
                    src={activeBusiness.logo_url}
                    alt="Business logo"
                    className="receipt-brand-logo"
                  />
                ) : null}
                <div>
                  <h1 className="receipt-business-name">
                    {activeBusiness?.name ?? 'Business'}
                  </h1>
                  {activeBusiness?.address ? (
                    <p className="receipt-muted">{activeBusiness.address}</p>
                  ) : null}
                  {activeBusiness?.phone ? (
                    <p className="receipt-muted">{activeBusiness.phone}</p>
                  ) : null}
                </div>
              </div>

              <div className="receipt-document-title">
                <p className="receipt-kicker">NON-FISCAL</p>
                <h2>SALES RECEIPT</h2>
                <p className="receipt-muted">{getSaleStatusLabel(sale.status)}</p>
              </div>
            </header>

            <section className="receipt-meta">
              <div className="receipt-meta-item receipt-meta-wide">
                <p className="receipt-label">Receipt number</p>
                <p className="receipt-meta-value">{sale.sale_number ?? 'Draft sale'}</p>
              </div>
              <div className="receipt-meta-item">
                <p className="receipt-label">Date issued</p>
                <p className="receipt-meta-value">
                  {sale.created_at
                    ? new Date(sale.created_at).toLocaleString('en-GB', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                    : '—'}
                </p>
              </div>
            </section>

            <section className="receipt-customer">
              <p className="receipt-label">Received from</p>
              <p className="receipt-customer-name">
                {sale.customers
                  ? `${sale.customers.full_name ?? ''} ${sale.customers.business_name ?? ''}`.trim() || 'Customer'
                  : 'Unknown customer'}
              </p>
            </section>

            <section className="receipt-items-section">
              <h3 className="receipt-section-title">Items purchased</h3>
              <table className="receipt-items">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="receipt-amount-column">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {(sale.sale_items ?? []).map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span className="receipt-item-name">
                          {item.product_name_snapshot ?? 'Product'}
                        </span>
                        {item.variant_name_snapshot ? (
                          <span className="receipt-item-variant">
                            {item.variant_name_snapshot}
                          </span>
                        ) : null}
                        <span className="receipt-item-meta">
                          {item.quantity_crates ?? 0} crates × {formatMoney(item.unit_price, sale.currency)}
                        </span>
                        {Number(item.discount_amount ?? 0) > 0 ? (
                          <span className="receipt-item-meta">
                            Discount: {formatMoney(item.discount_amount, sale.currency)}
                          </span>
                        ) : null}
                      </td>
                      <td className="receipt-amount-column">
                        {formatMoney(item.line_total, sale.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="receipt-totals receipt-avoid-break">
              <div className="receipt-total-row">
                <span>Subtotal</span>
                <span>{formatMoney(sale.subtotal, sale.currency)}</span>
              </div>
              <div className="receipt-total-row">
                <span>Discount</span>
                <span>{formatMoney(sale.discount_amount, sale.currency)}</span>
              </div>
              <div className="receipt-total-row receipt-grand-total">
                <strong>Total</strong>
                <strong>{formatMoney(sale.total_amount, sale.currency)}</strong>
              </div>
              <div className="receipt-total-row">
                <span>Payment received</span>
                <span>{formatMoney(totalPaid, sale.currency)}</span>
              </div>
              <div className="receipt-total-row receipt-balance">
                <strong>Balance due</strong>
                <strong>{formatMoney(outstandingBalance, sale.currency)}</strong>
              </div>
            </section>

            {paymentEntries.length > 0 ? (
              <section className="receipt-payments receipt-avoid-break">
                <h3 className="receipt-section-title">Payment details</h3>
                {paymentEntries.map((entry) => (
                  <div key={entry.id} className="receipt-payment-row">
                    <div>
                      <p className="receipt-payment-method">
                        {String(entry.payment_method ?? 'Payment').replace(/_/g, ' ')}
                      </p>
                      <p className="receipt-muted">
                        {entry.created_at
                          ? new Date(entry.created_at).toLocaleString('en-GB', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })
                          : ''}
                        {entry.reference ? ` · Ref: ${entry.reference}` : ''}
                      </p>
                    </div>
                    <strong>
                      {formatMoney(Math.abs(Number(entry.amount ?? 0)), sale.currency)}
                    </strong>
                  </div>
                ))}
              </section>
            ) : null}

            {(sale.packaging_deposits ?? []).length > 0 ? (
              <section className="receipt-deposits receipt-avoid-break">
                <h3 className="receipt-section-title">Packaging deposits</h3>
                {(sale.packaging_deposits ?? []).map((deposit) => (
                  <div key={deposit.id} className="receipt-payment-row">
                    <div>
                      <p className="receipt-payment-method">
                        {deposit.packaging_types?.name ?? deposit.packaging_type_name ?? 'Packaging'}
                      </p>
                      <p className="receipt-muted">
                        Quantity: {deposit.quantity_owed ?? 0} · Status: {deposit.status ?? 'Unknown'}
                      </p>
                    </div>
                    <strong>{formatMoney(deposit.amount, deposit.currency)}</strong>
                  </div>
                ))}
                <p className="receipt-muted receipt-deposit-note">
                  Packaging deposits are recorded separately from the sale balance.
                </p>
              </section>
            ) : null}

            <footer className="receipt-footer">
              <p className="receipt-thank-you">Thank you for your business.</p>
              <p>This is a non-fiscal receipt and is not a tax invoice.</p>
            </footer>
          </article>
        </div>,
        document.body,
      )}
    </>
  )
}

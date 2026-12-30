import type { Workspace } from '@/app/actions/workspace'
import { dayKey, fullName, monthKey } from '@/lib/domain'

/** Días 'AAAA-MM-DD' de Argentina, los dos incluidos. Vacío: sin límite. */
export type Period = { from?: string; to?: string }

/** Ventas, cobros, gastos, movimientos y pedidos a fábrica de un período. Lo demás (productos, clientes, cuentas) queda entero. */
export function inPeriod(w: Workspace, { from, to }: Period): Workspace {
  if (!from && !to) return w
  const inside = (value: Date | string) => { const day = dayKey(value); return (!from || day >= from) && (!to || day <= to) }
  return {
    ...w,
    orders: w.orders.filter((row) => inside(row.createdAt)),
    payments: w.payments.filter((row) => inside(row.paidAt)),
    expenses: w.expenses.filter((row) => inside(row.paidAt)),
    movements: w.movements.filter((row) => inside(row.occurredAt)),
    batches: w.batches.filter((row) => inside(row.requestedAt)),
  }
}

/** Datos derivados que usan las pantallas. Función pura: se recalcula cuando cambia el workspace. */
export function buildView(w: Workspace) {
  const customerById = new Map(w.customers.map((row) => [row.id, row]))
  const productById = new Map(w.products.map((row) => [row.id, row]))
  const supplierById = new Map(w.suppliers.map((row) => [row.id, row]))
  const accountById = new Map(w.accounts.map((row) => [row.id, row]))
  const batchById = new Map(w.batches.map((row) => [row.id, row]))
  const batchIdByOrder = new Map(w.batchOrders.map((link) => [link.orderId, link.batchId]))

  const itemsByOrder = new Map<string, ReturnType<typeof line>[]>()
  function line(item: Workspace['items'][number]) {
    const product = productById.get(item.productId)
    return { ...item, name: product?.name ?? 'Producto eliminado', color: product?.color ?? null, category: product?.category ?? null }
  }
  for (const item of w.items) {
    const list = itemsByOrder.get(item.orderId) ?? []
    list.push(line(item))
    itemsByOrder.set(item.orderId, list)
  }

  const orders = w.orders.map((order) => {
    const items = itemsByOrder.get(order.id) ?? []
    const batch = batchById.get(batchIdByOrder.get(order.id) ?? '') ?? null
    const customer = customerById.get(order.customerId)
    return {
      ...order,
      items,
      batch,
      customerName: customer?.name ?? 'Cliente eliminado',
      customerPhone: customer?.phone ?? null,
      recipient: fullName(order.firstName, order.lastName),
      units: items.reduce((sum, item) => sum + item.quantity, 0),
      costCents: items.reduce((sum, item) => sum + item.unitCostCents * item.quantity, 0),
      balanceCents: order.status === 'cancelled' ? 0 : Math.max(0, order.totalCents - order.paidCents),
      summary: items.map((item) => `${item.quantity}× ${item.name}${item.size ? ` ${item.size}` : ''}`).join(' · ') || (order.size ? `Talle ${order.size}` : 'Sin productos'),
    }
  })
  const orderById = new Map(orders.map((row) => [row.id, row]))
  const live = orders.filter((order) => order.status !== 'cancelled')

  const customers = w.customers.map((customer) => {
    const own = live.filter((order) => order.customerId === customer.id)
    return { ...customer, orderCount: own.length, totalCents: own.reduce((s, o) => s + o.totalCents, 0), balanceCents: own.reduce((s, o) => s + o.balanceCents, 0) }
  })

  const reservedItems = orders.filter((order) => order.status === 'ready').flatMap((order) => order.items)
  const openLines = w.stockLines.filter((line) => batchById.get(line.batchId)?.status !== 'received')
  const sum = <T,>(rows: T[], pick: (row: T) => number) => rows.reduce((total, row) => total + pick(row), 0)
  const sameSize = (a: string | null | undefined, b: string | null | undefined) => (a ?? '') === (b ?? '')
  const availableFor = (productId: string, size: string | null, excludeOrderId?: string) => {
    const product = productById.get(productId)
    const held = sum(reservedItems.filter((item) => item.productId === productId && sameSize(item.size, size) && item.orderId !== excludeOrderId), (item) => item.quantity)
    return (product?.stockBySize[size ?? ''] ?? 0) - held
  }
  /** Alcanza el stock libre para reservar o entregar toda la venta. */
  const canFulfill = (order: typeof orders[number]) => {
    if (!order.items.length || !['pending', 'in_production', 'ready'].includes(order.status)) return false
    if (order.status === 'ready') return true
    const quantities = new Map<string, number>()
    for (const item of order.items) {
      const key = `${item.productId}|${item.size ?? ''}`
      const need = (quantities.get(key) ?? 0) + item.quantity
      quantities.set(key, need)
      if (availableFor(item.productId, item.size, order.id) < need) return false
    }
    return true
  }
  const pendingItems = live.filter((order) => order.status === 'pending').flatMap((order) => order.items)
  const products = w.products.map((product) => {
    const sold = live.flatMap((order) => order.items).filter((item) => item.productId === product.id)
    const revenueCents = sum(sold, (item) => item.unitPriceCents * item.quantity)
    const costCents = sum(sold, (item) => item.unitCostCents * item.quantity)
    // Talles del producto más cualquier talle viejo que todavía tenga stock (por ejemplo «sin talle»).
    const sizes = [...new Set([...product.sizes, ...Object.keys(product.stockBySize).filter((size) => (product.stockBySize[size] ?? 0) !== 0 || !product.sizes.length)])]
    const inventory = (sizes.length ? sizes : ['']).map((size) => {
      const stock = product.stockBySize[size] ?? 0
      const reserved = sum(reservedItems.filter((item) => item.productId === product.id && sameSize(item.size, size)), (item) => item.quantity)
      return {
        size, stock, reserved, available: stock - reserved,
        incoming: sum(openLines.filter((line) => line.productId === product.id && sameSize(line.size, size)), (line) => line.quantity),
        waiting: sum(pendingItems.filter((item) => item.productId === product.id && sameSize(item.size, size)), (item) => item.quantity),
        legacy: size === '' && product.sizes.length > 0,
      }
    })
    return {
      ...product,
      inventory,
      reservedStock: sum(inventory, (row) => row.reserved),
      availableStock: sum(inventory, (row) => Math.max(0, row.available)),
      /** Unidades en pedidos a fábrica que todavía no llegaron. */
      requestedStock: sum(inventory, (row) => row.incoming),
      /** Unidades de ventas pendientes: ni reservadas ni encargadas. */
      unbatchedUnits: sum(inventory, (row) => row.waiting),
      soldUnits: sum(sold, (item) => item.quantity),
      revenueCents,
      profitCents: revenueCents - costCents,
      marginPct: product.priceCents > 0 ? Math.round(((product.priceCents - product.costCents) / product.priceCents) * 100) : null,
    }
  })

  const accounts = w.accounts.map((account) => {
    const own = w.movements.filter((movement) => movement.accountId === account.id)
    const income = own.filter((m) => m.type === 'income').reduce((s, m) => s + m.amountCents, 0)
    const outcome = own.filter((m) => m.type !== 'income').reduce((s, m) => s + m.amountCents, 0)
    return { ...account, incomeCents: income, outcomeCents: outcome, balanceCents: account.openingBalanceCents + income - outcome }
  })

  const batches = w.batches.map((batch) => {
    const included = new Set(w.batchOrders.filter((link) => link.batchId === batch.id).map((link) => link.orderId))
    const own = orders.filter((order) => included.has(order.id))
    const raw = w.stockLines.filter((line) => line.batchId === batch.id)
    // Lo que se le pide a la fábrica, agrupado por producto y talle.
    const lines = new Map<string, { productId: string; name: string; size: string | null; quantity: number; costCents: number }>()
    for (const item of raw) {
      const product = productById.get(item.productId)
      const key = `${item.productId}|${item.size ?? ''}`
      const current = lines.get(key) ?? { productId: item.productId, name: product ? `${product.name}${product.color ? ` · ${product.color}` : ''}` : 'Producto eliminado', size: item.size, quantity: 0, costCents: 0 }
      current.quantity += item.quantity
      current.costCents += item.unitCostCents * item.quantity
      lines.set(key, current)
    }
    const summary = [...lines.values()].sort((a, b) => a.name.localeCompare(b.name) || (a.size ?? '').localeCompare(b.size ?? ''))
    const stockItems = raw.filter((line) => !line.orderId)
    const stockUnits = sum(stockItems, (line) => line.quantity)
    return {
      ...batch,
      kind: own.length && stockUnits ? 'Ventas y reposición' : own.length ? 'Para ventas' : 'Reposición de stock',
      stockItems, stockUnits,
      supplierContact: supplierById.get(batch.supplierId)?.contact ?? null,
      supplierName: supplierById.get(batch.supplierId)?.name ?? 'Proveedor eliminado',
      orders: own, lines: summary,
      units: sum(summary, (line) => line.quantity),
      costCents: sum(summary, (line) => line.costCents),
    }
  })

  const stockMovements = w.stockMovements.map((movement) => {
    const product = productById.get(movement.productId)
    // Entregas guardan la cantidad en positivo: el signo sale del tipo.
    const signed = movement.type === 'delivered' ? -Math.abs(movement.quantity) : movement.type === 'received' || movement.type === 'returned' ? Math.abs(movement.quantity) : movement.quantity
    return { ...movement, signed, productName: product ? `${product.name}${product.color ? ` · ${product.color}` : ''}` : 'Producto eliminado' }
  })

  const payments = w.payments.map((payment) => {
    const order = orderById.get(payment.orderId)
    return { ...payment, code: order?.code ?? '—', customerName: order?.customerName ?? '—' }
  })

  // Últimos 6 meses, del más viejo al actual.
  const now = new Date()
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 15)
    const key = monthKey(date)
    const sold = live.filter((order) => monthKey(order.createdAt) === key)
    return {
      key,
      label: new Intl.DateTimeFormat('es-AR', { month: 'short' }).format(date).replace('.', ''),
      salesCents: sold.reduce((s, o) => s + o.totalCents, 0),
      costCents: sold.reduce((s, o) => s + o.costCents, 0),
      orders: sold.length,
      collectedCents: w.payments.filter((p) => monthKey(p.paidAt) === key).reduce((s, p) => s + p.amountCents, 0),
      expensesCents: w.expenses.filter((e) => monthKey(e.paidAt) === key).reduce((s, e) => s + e.amountCents, 0),
    }
  })

  const totals = {
    salesCents: live.reduce((s, o) => s + o.totalCents, 0),
    paidCents: live.reduce((s, o) => s + o.paidCents, 0),
    receivableCents: live.reduce((s, o) => s + o.balanceCents, 0),
    owing: live.filter((o) => o.balanceCents > 0).length,
    open: live.filter((o) => o.status !== 'delivered').length,
    /** Ventas pendientes que no alcanza el stock: hay que encargarlas. */
    unbatched: live.filter((o) => o.status === 'pending' && o.items.length > 0 && !canFulfill(o)).length,
    /** Ventas pendientes o en fábrica que ya se pueden entregar con lo que hay. */
    deliverable: live.filter((o) => (o.status === 'pending' || o.status === 'in_production') && canFulfill(o)).length,
    incomingUnits: openLines.reduce((s, l) => s + l.quantity, 0),
    ready: live.filter((o) => o.status === 'ready').length,
    cashCents: accounts.filter((a) => a.active).reduce((s, a) => s + a.balanceCents, 0),
    expensesCents: w.expenses.reduce((s, e) => s + e.amountCents, 0),
  }

  return { availableFor, canFulfill, orders, orderById, customers, customerById, products, productById, suppliers: w.suppliers, supplierById, accounts, accountById, batches, stockMovements, payments, expenses: w.expenses, movements: w.movements, months, month: months[5], previousMonth: months[4], totals }
}

export type View = ReturnType<typeof buildView>
export type OrderView = View['orders'][number]
export type BatchView = View['batches'][number]
export type ProductView = View['products'][number]
export type CustomerView = View['customers'][number]

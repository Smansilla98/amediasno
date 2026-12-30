'use server'

import { and, eq, isNull, sql } from 'drizzle-orm'
import { db, type Tx } from '@/lib/db'
import { cashMovements, customers, orderItems, orders, payments, products } from '@/lib/db/schema'
import { ORDER_STATUS, PAYMENT_METHODS, paymentStatusFor, type OrderStatus } from '@/lib/domain'
import { amount, clean, lockOrder, openAccount, ownCustomer, required } from '@/lib/guards'
import { run, UserError } from '@/lib/session'
import { applyOrderStatus } from '@/lib/stock'

type ItemInput = { productId: string; size?: string; quantity: number; unitPriceCents?: number }

async function validateLines(tx: Tx, userId: string, items: ItemInput[]) {
  const lines = []
  for (const item of items) {
    const [product] = await tx.select().from(products).where(and(eq(products.id, item.productId), eq(products.userId, userId)))
    if (!product || !product.active) throw new UserError('Uno de los productos ya no está disponible.')
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10_000) throw new UserError(`Revisá la cantidad de ${product.name}.`)
    if (product.sizes.length && (!item.size || !product.sizes.includes(item.size))) throw new UserError(`Elegí un talle válido de ${product.name}.`)
    const unitPriceCents = amount(item.unitPriceCents ?? product.priceCents, `Revisá el precio de ${product.name}.`, { allowZero: true })
    lines.push({ product, size: clean(item.size), quantity: item.quantity, unitPriceCents })
  }
  return lines
}

const method = (value?: string) => (PAYMENT_METHODS as readonly string[]).includes(value ?? '') ? value! : 'Efectivo'

export type OrderInput = {
  fulfillment?: 'pending' | 'ready' | 'delivered'
  customerId?: string
  newCustomer?: { name: string; phone?: string }
  firstName?: string
  lastName?: string
  block?: string
  professor?: string
  venue?: string
  deliveryDate?: string
  notes?: string
  items: ItemInput[]
  /** Sólo cuando el pedido no lleva productos del catálogo. */
  manualTotalCents?: number
  depositCents?: number
  method?: string
  accountId?: string
}

export async function createOrder(input: OrderInput) {
  return run(async (userId) => {
    if (!input.customerId && !input.newCustomer?.name.trim()) throw new UserError('Elegí un cliente o cargá uno nuevo.')
    if (input.accountId) await openAccount(db, userId, input.accountId)

    return db.transaction(async (tx) => {
      // Un pedido a la vez por cuenta: evita códigos repetidos si se cargan dos juntos.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${userId}))`)

      const customer = input.customerId
        ? await ownCustomer(tx, userId, input.customerId)
        : (await tx.insert(customers).values({ id: crypto.randomUUID(), userId, name: input.newCustomer!.name.trim(), phone: clean(input.newCustomer!.phone) }).returning())[0]

      const lines = await validateLines(tx, userId, input.items)
      const totalCents = lines.length ? lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0) : amount(input.manualTotalCents ?? 0, 'Agregá al menos un producto o un total.')
      if (totalCents <= 0) throw new UserError('El total del pedido tiene que ser mayor a cero.')
      const depositCents = amount(input.depositCents ?? 0, 'Revisá la seña.', { allowZero: true })
      if (depositCents > totalCents) throw new UserError('La seña no puede ser mayor al total.')

      const codes = await tx.select({ code: orders.code }).from(orders).where(eq(orders.userId, userId))
      const last = codes.reduce((max, row) => Math.max(max, Number(/^PED-(\d+)$/.exec(row.code)?.[1] ?? 0)), 1000)
      const [first, ...rest] = customer.name.split(' ')
      const sizes = [...new Set(lines.map((line) => line.size).filter(Boolean))].join(', ')

      const [order] = await tx.insert(orders).values({
        id: crypto.randomUUID(), userId, customerId: customer.id, code: `PED-${last + 1}`,
        status: 'pending', paymentStatus: paymentStatusFor(totalCents, depositCents),
        totalCents, depositCents, paidCents: depositCents,
        firstName: clean(input.firstName) ?? first, lastName: clean(input.lastName) ?? (clean(input.firstName) ? null : rest.join(' ') || null),
        size: sizes || null, block: clean(input.block), professor: clean(input.professor), venue: clean(input.venue),
        deliveryDate: clean(input.deliveryDate), notes: clean(input.notes),
      }).returning()

      for (const line of lines) {
        await tx.insert(orderItems).values({ id: crypto.randomUUID(), orderId: order.id, productId: line.product.id, size: line.size, quantity: line.quantity, unitPriceCents: line.unitPriceCents, unitCostCents: line.product.costCents })
      }
      if (input.fulfillment && !['pending', 'ready', 'delivered'].includes(input.fulfillment)) throw new UserError('Forma de entrega inválida.')
      // Sin productos del catálogo no hay stock que mover: se marca a mano.
      if (input.fulfillment && input.fulfillment !== 'pending') {
        await applyOrderStatus(tx, order, input.fulfillment)
        order.status = input.fulfillment
      }
      if (depositCents > 0) {
        const paymentId = crypto.randomUUID()
        await tx.insert(payments).values({ id: paymentId, userId, orderId: order.id, amountCents: depositCents, method: method(input.method), notes: 'Seña' })
        if (input.accountId) await tx.insert(cashMovements).values({ id: crypto.randomUUID(), userId, accountId: input.accountId, type: 'income', amountCents: depositCents, description: `Seña ${order.code}`, orderId: order.id, paymentId })
      }
      return order
    })
  })
}

export async function updateOrder(input: { id: string; firstName?: string; lastName?: string; block?: string; professor?: string; venue?: string; deliveryDate?: string; notes?: string; items?: ItemInput[] }) {
  return run(async (userId) => db.transaction(async (tx) => {
    const order = await lockOrder(tx, userId, input.id)
    const values: Partial<typeof orders.$inferInsert> = {
      firstName: required(input.firstName, 'Indicá para quién es la venta.'), lastName: clean(input.lastName),
      block: clean(input.block), professor: clean(input.professor), venue: clean(input.venue),
      deliveryDate: clean(input.deliveryDate), notes: clean(input.notes),
    }
    // Los productos solo se corrigen mientras la venta está pendiente: todavía no reservó ni se encargó nada.
    if (input.items) {
      if (order.status !== 'pending') throw new UserError('Solo se pueden cambiar los productos de una venta pendiente. Liberá la reserva o sacala del pedido a fábrica antes.')
      if (!input.items.length) throw new UserError('La venta tiene que tener al menos un producto.')
      const lines = await validateLines(tx, userId, input.items)
      const totalCents = lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0)
      if (totalCents <= 0) throw new UserError('El total de la venta tiene que ser mayor a cero.')
      if (totalCents < order.paidCents) throw new UserError(`Ya se cobraron ${(order.paidCents / 100).toLocaleString('es-AR')} pesos: el nuevo total no puede ser menor. Anulá pagos antes.`)
      await tx.delete(orderItems).where(eq(orderItems.orderId, order.id))
      for (const line of lines) await tx.insert(orderItems).values({ id: crypto.randomUUID(), orderId: order.id, productId: line.product.id, size: line.size, quantity: line.quantity, unitPriceCents: line.unitPriceCents, unitCostCents: line.product.costCents })
      Object.assign(values, { totalCents, paymentStatus: paymentStatusFor(totalCents, order.paidCents), size: [...new Set(lines.map((line) => line.size).filter(Boolean))].join(', ') || null })
    }
    await tx.update(orders).set(values).where(eq(orders.id, order.id))
    return undefined
  }))
}

export async function setOrderStatus(id: string, status: OrderStatus) {
  return run(async (userId) => {
    if (!Object.hasOwn(ORDER_STATUS, status)) throw new UserError('Estado inválido.')
    return db.transaction(async (tx) => {
      const order = await lockOrder(tx, userId, id)
      if (order.status === 'cancelled' && status !== 'pending') throw new UserError('Para retomar un pedido cancelado, primero volvelo a «Pendiente».')
      await applyOrderStatus(tx, order, status)
      return undefined
    })
  })
}

export async function recordPayment(input: { orderId: string; amountCents: number; method?: string; accountId?: string; notes?: string }) {
  return run(async (userId) => {
    const cents = amount(input.amountCents, 'Ingresá el importe del pago.')
    if (input.accountId) await openAccount(db, userId, input.accountId)
    return db.transaction(async (tx) => {
      const order = await lockOrder(tx, userId, input.orderId)
      if (order.status === 'cancelled') throw new UserError('La venta está cancelada.')
      const balance = order.totalCents - order.paidCents
      if (cents > balance) throw new UserError(balance > 0 ? `El saldo de la venta es menor al importe ingresado.` : 'Esta venta ya está pagada.')
      const paid = order.paidCents + cents
      const paymentId = crypto.randomUUID()
      await tx.insert(payments).values({ id: paymentId, userId, orderId: order.id, amountCents: cents, method: method(input.method), notes: clean(input.notes) })
      await tx.update(orders).set({ paidCents: paid, paymentStatus: paymentStatusFor(order.totalCents, paid) }).where(eq(orders.id, order.id))
      if (input.accountId) await tx.insert(cashMovements).values({ id: crypto.randomUUID(), userId, accountId: input.accountId, type: 'income', amountCents: cents, description: `Pago ${order.code}`, orderId: order.id, paymentId })
      return undefined
    })
  })
}

/** Devuelve lo cobrado de una venta cancelada: queda asentado como pago negativo y, si se elige cuenta, sale de la caja. */
export async function refundOrder(input: { orderId: string; method?: string; accountId?: string; notes?: string }) {
  return run(async (userId) => {
    if (input.accountId) await openAccount(db, userId, input.accountId)
    return db.transaction(async (tx) => {
      const order = await lockOrder(tx, userId, input.orderId)
      if (order.status !== 'cancelled') throw new UserError('Para devolver la plata, primero cancelá la venta.')
      const cents = order.paidCents
      if (cents <= 0) throw new UserError('Esta venta no tiene plata para devolver.')
      const paymentId = crypto.randomUUID()
      await tx.insert(payments).values({ id: paymentId, userId, orderId: order.id, amountCents: -cents, method: method(input.method), notes: clean(input.notes) ?? 'Devolución' })
      await tx.update(orders).set({ paidCents: 0, depositCents: 0, paymentStatus: paymentStatusFor(order.totalCents, 0) }).where(eq(orders.id, order.id))
      if (input.accountId) await tx.insert(cashMovements).values({ id: crypto.randomUUID(), userId, accountId: input.accountId, type: 'expense', amountCents: cents, description: `Devolución ${order.code}`, orderId: order.id, paymentId })
      return undefined
    })
  })
}

/** Anula un pago (o una devolución) cargado por error y corrige el saldo de la venta y la caja. */
export async function voidPayment(id: string) {
  return run(async (userId) => db.transaction(async (tx) => {
    const own = and(eq(payments.id, id), eq(payments.userId, userId))
    const [found] = await tx.select({ orderId: payments.orderId }).from(payments).where(own)
    if (!found) throw new UserError('No encontré ese pago.')
    const order = await lockOrder(tx, userId, found.orderId)
    // Se borra con la venta ya bloqueada: si dos personas lo anulan a la vez, solo una lo encuentra.
    const [payment] = await tx.delete(payments).where(own).returning()
    if (!payment) throw new UserError('Ese pago ya estaba anulado.')
    const paid = order.paidCents - payment.amountCents
    if (paid < 0) throw new UserError('Esa plata ya se devolvió: anulá primero la devolución.')
    if (paid > order.totalCents) throw new UserError('Con esa devolución anulada, lo cobrado superaría el total de la venta.')
    await tx.update(orders).set({ paidCents: paid, depositCents: Math.min(order.depositCents, paid), paymentStatus: paymentStatusFor(order.totalCents, paid) }).where(eq(orders.id, order.id))
    const linked = await tx.delete(cashMovements).where(and(eq(cashMovements.userId, userId), eq(cashMovements.paymentId, id))).returning({ id: cashMovements.id })
    if (linked.length) return undefined
    // Los pagos viejos no guardan su movimiento: se quita el ingreso equivalente más reciente de esa venta que no sea de otro pago.
    const [movement] = await tx.select().from(cashMovements)
      .where(and(eq(cashMovements.userId, userId), eq(cashMovements.orderId, order.id), eq(cashMovements.type, 'income'), eq(cashMovements.amountCents, payment.amountCents), isNull(cashMovements.paymentId)))
      .orderBy(sql`${cashMovements.occurredAt} desc`).limit(1)
    if (movement) await tx.delete(cashMovements).where(eq(cashMovements.id, movement.id))
    return undefined
  }))
}

import { requireSupabaseClient } from '../lib/supabase';
import {
  AuditLog,
  Loan,
  LoanStatus,
  PaymentMethod,
  Repayment,
  RepaymentFrequency,
  Vendor,
  VendorStatus,
} from '../types';

type DbRow = Record<string, unknown>;

function toStr(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : val == null ? fallback : String(val);
}

function toNum(val: unknown, fallback = 0): number {
  const n = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function toIsoDate(val: unknown, fallback = ''): string {
  if (!val) return fallback;
  const s = String(val);
  return s.length >= 10 ? s.slice(0, 10) : s;
}

function shortId(id: string): string {
  if (id.length <= 14) return id;
  return id.slice(0, 8).toUpperCase();
}

function normalizeVendorStatus(row: DbRow): VendorStatus {
  if (typeof row.is_active === 'boolean') {
    return row.is_active ? 'Active' : 'Inactive';
  }
  const raw = toStr(row.status, 'Active').toLowerCase();
  return raw === 'inactive' || raw === 'disabled' ? 'Inactive' : 'Active';
}

function normalizeLoanStatus(rawStatus: unknown): LoanStatus {
  const s = toStr(rawStatus, 'Active').toLowerCase();
  if (s === 'completed' || s === 'paid' || s === 'closed' || s === 'settled') {
    return 'Completed';
  }
  if (s === 'overdue' || s === 'past_due' || s === 'past due') {
    return 'Overdue';
  }
  return 'Active';
}

function normalizeFrequency(raw: unknown): RepaymentFrequency {
  const s = toStr(raw, 'Weekly').toLowerCase();
  if (s === 'daily') return 'Daily';
  if (s === 'bi-weekly' || s === 'biweekly' || s === 'bi_weekly') return 'Bi-Weekly';
  if (s === 'monthly') return 'Monthly';
  return 'Weekly';
}

function normalizePaymentMethod(raw: unknown): PaymentMethod {
  const s = toStr(raw, 'UPI').toLowerCase();
  if (s === 'cash') return 'Cash';
  if (s === 'bank transfer' || s === 'bank_transfer' || s === 'neft' || s === 'imps') {
    return 'Bank Transfer';
  }
  return 'UPI';
}

export function mapVendorRow(row: DbRow): Vendor {
  const id = toStr(row.id);
  const vendorCode = row.vendor_code ? toStr(row.vendor_code) : undefined;
  return {
    id,
    vendorCode: vendorCode || shortId(id),
    fullName: toStr(row.full_name ?? row.owner_name ?? row.name, 'Vendor'),
    phone: toStr(row.phone ?? row.phone_number ?? row.mobile),
    email: toStr(row.email),
    businessName: toStr(row.business_name ?? row.shop_name ?? row.full_name, 'Business'),
    businessType: toStr(row.business_type ?? row.business_category ?? row.category, 'Retail Store'),
    address: toStr(row.address ?? row.shop_address),
    registrationDate: toIsoDate(row.registration_date ?? row.created_at),
    status: normalizeVendorStatus(row),
    avatarUrl: typeof row.avatar_url === 'string' ? row.avatar_url : undefined,
  };
}

export function mapLoanSummaryRow(row: DbRow, vendorById: Map<string, Vendor>): Loan {
  const id = toStr(row.loan_id ?? row.id);
  const vendorId = toStr(row.vendor_id);
  const matchedVendor = vendorById.get(vendorId);

  const principalAmount = toNum(row.principal_amount, 0);
  const interestAmount = toNum(row.interest_amount ?? row.fixed_interest, 0);
  const repaymentAmount = toNum(
    row.total_payable ?? row.repayment_amount ?? row.total_amount,
    Number((principalAmount + interestAmount).toFixed(2))
  );
  const paidAmount = toNum(row.total_paid ?? row.paid_amount ?? row.repaid_amount, 0);
  const outstandingBalance = toNum(
    row.outstanding_balance ?? row.remaining_balance ?? row.balance_due,
    Math.max(0, Number((repaymentAmount - paidAmount).toFixed(2)))
  );

  const loanCode = row.loan_code ? toStr(row.loan_code) : undefined;

  return {
    id,
    loanCode: loanCode || shortId(id),
    vendorId,
    vendorName: toStr(
      row.vendor_business_name ?? row.business_name ?? row.vendor_name,
      matchedVendor?.businessName ?? 'Vendor'
    ),
    principalAmount,
    interestAmount,
    repaymentAmount,
    repaymentFrequency: normalizeFrequency(row.repayment_frequency),
    paidAmount,
    outstandingBalance,
    loanDate: toIsoDate(row.loan_date ?? row.disbursement_date ?? row.created_at),
    repaymentStartDate: toIsoDate(row.repayment_start_date ?? row.loan_date ?? row.created_at),
    dueDate: toIsoDate(row.due_date ?? row.final_due_date),
    status: normalizeLoanStatus(row.calculated_status ?? row.loan_status ?? row.status),
    purpose: typeof row.purpose === 'string' ? row.purpose : undefined,
    notes: typeof row.notes === 'string' ? row.notes : undefined,
  };
}

export function mapRepaymentRow(
  row: DbRow,
  vendorById: Map<string, Vendor>,
  loanById: Map<string, Loan>
): Repayment {
  const id = toStr(row.id);
  const loanId = toStr(row.loan_id);
  const linkedLoan = loanById.get(loanId);
  const vendorId = toStr(row.vendor_id ?? linkedLoan?.vendorId);
  const matchedVendor = vendorById.get(vendorId);

  return {
    id,
    vendorId,
    vendorName: toStr(
      row.vendor_name ?? row.business_name,
      matchedVendor?.businessName ?? linkedLoan?.vendorName ?? 'Vendor'
    ),
    loanId,
    loanCode: linkedLoan?.loanCode ?? shortId(loanId),
    amount: toNum(row.amount ?? row.payment_amount, 0),
    paymentDate: toIsoDate(row.payment_date ?? row.paid_at ?? row.created_at),
    paymentMethod: normalizePaymentMethod(row.payment_method),
    referenceNumber:
      typeof row.reference_number === 'string' && row.reference_number
        ? row.reference_number
        : undefined,
    notes: toStr(row.notes, ''),
    receiptNumber: toStr(row.receipt_number, `RCT-${shortId(id)}`),
  };
}

export function mapAuditLogRow(row: DbRow): AuditLog {
  const detailsVal = row.details ?? row.metadata ?? row.description ?? '';
  const detailsStr =
    typeof detailsVal === 'string' ? detailsVal : JSON.stringify(detailsVal ?? {});
  return {
    id: toStr(row.id),
    userId: typeof row.user_id === 'string' ? row.user_id : undefined,
    action: toStr(row.action ?? row.event_type, 'Record updated'),
    entityType: toStr(row.entity_type ?? row.table_name ?? row.resource, 'system'),
    entityId: row.entity_id ? toStr(row.entity_id) : undefined,
    details: detailsStr,
    createdAt: toStr(row.created_at),
  };
}

async function logAuditEvent(params: {
  userId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details: Record<string, unknown> | string;
}): Promise<void> {
  try {
    const client = requireSupabaseClient();
    await client.from('audit_logs').insert({
      user_id: params.userId ?? null,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      details:
        typeof params.details === 'string'
          ? params.details
          : JSON.stringify(params.details),
    });
  } catch {
    // Non-blocking: database triggers or stricter RLS on audit_logs may handle audit inserts server-side.
  }
}

export interface SupabaseWorkspaceSnapshot {
  vendors: Vendor[];
  loans: Loan[];
  repayments: Repayment[];
  auditLogs: AuditLog[];
}

export async function fetchWorkspaceData(): Promise<SupabaseWorkspaceSnapshot> {
  const client = requireSupabaseClient();

  const [vendorsRes, loanSummaryRes, repaymentsRes, auditRes] = await Promise.all([
    client.from('vendors').select('*').order('created_at', { ascending: false }),
    client.from('loan_summary').select('*').order('loan_date', { ascending: false }),
    client.from('repayments').select('*').order('payment_date', { ascending: false }),
    client
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  if (vendorsRes.error) {
    throw new Error(`Failed to load vendors: ${vendorsRes.error.message}`);
  }
  if (loanSummaryRes.error) {
    throw new Error(`Failed to load loan_summary: ${loanSummaryRes.error.message}`);
  }
  if (repaymentsRes.error) {
    throw new Error(`Failed to load repayments: ${repaymentsRes.error.message}`);
  }

  const vendors = (vendorsRes.data ?? []).map((r) => mapVendorRow(r as DbRow));
  const vendorById = new Map(vendors.map((v) => [v.id, v]));

  const loans = (loanSummaryRes.data ?? []).map((r) => mapLoanSummaryRow(r as DbRow, vendorById));
  const loanById = new Map(loans.map((l) => [l.id, l]));

  const repayments = (repaymentsRes.data ?? []).map((r) =>
    mapRepaymentRow(r as DbRow, vendorById, loanById)
  );

  // audit_logs is non-fatal if user lacks read permission
  const auditLogs = auditRes.error
    ? []
    : (auditRes.data ?? []).map((r) => mapAuditLogRow(r as DbRow));

  return { vendors, loans, repayments, auditLogs };
}

export async function createVendorRecord(
  input: Omit<Vendor, 'id'>,
  userId?: string
): Promise<Vendor> {
  const client = requireSupabaseClient();
  const basePayload = {
    full_name: input.fullName,
    phone: input.phone,
    email: input.email,
    business_name: input.businessName,
    business_type: input.businessType,
    address: input.address,
    registration_date: input.registrationDate,
    status: input.status,
  };

  const payloadWithUser: Record<string, unknown> = userId
    ? { ...basePayload, user_id: userId }
    : basePayload;

  let res = await client
    .from('vendors')
    .insert(payloadWithUser)
    .select('*')
    .single();

  if (res.error && res.error.code === 'PGRST204' && userId) {
    res = await client.from('vendors').insert(basePayload).select('*').single();
  }

  if (res.error) {
    throw new Error(res.error.message);
  }

  const created = mapVendorRow(res.data as DbRow);
  await logAuditEvent({
    userId,
    action: 'VENDOR_CREATED',
    entityType: 'vendors',
    entityId: created.id,
    details: { businessName: created.businessName, fullName: created.fullName },
  });
  return created;
}

export async function updateVendorRecord(
  id: string,
  input: Partial<Vendor>,
  userId?: string
): Promise<Vendor> {
  const client = requireSupabaseClient();
  const payload: Record<string, unknown> = {};
  if (input.fullName !== undefined) payload.full_name = input.fullName;
  if (input.phone !== undefined) payload.phone = input.phone;
  if (input.email !== undefined) payload.email = input.email;
  if (input.businessName !== undefined) payload.business_name = input.businessName;
  if (input.businessType !== undefined) payload.business_type = input.businessType;
  if (input.address !== undefined) payload.address = input.address;
  if (input.registrationDate !== undefined) payload.registration_date = input.registrationDate;
  if (input.status !== undefined) payload.status = input.status;

  const { data, error } = await client
    .from('vendors')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  const updated = mapVendorRow(data as DbRow);
  await logAuditEvent({
    userId,
    action: 'VENDOR_UPDATED',
    entityType: 'vendors',
    entityId: id,
    details: payload,
  });
  return updated;
}

export async function deleteVendorRecord(id: string, userId?: string): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client.from('vendors').delete().eq('id', id);
  if (error) {
    throw new Error(error.message);
  }
  await logAuditEvent({
    userId,
    action: 'VENDOR_DELETED',
    entityType: 'vendors',
    entityId: id,
    details: { vendorId: id },
  });
}

export interface CreateLoanPayload {
  vendorId: string;
  principalAmount: number;
  interestAmount: number;
  repaymentFrequency: RepaymentFrequency;
  loanDate: string;
  repaymentStartDate: string;
  dueDate: string;
  status: LoanStatus;
  purpose?: string;
  notes?: string;
}

export async function createLoanRecord(
  input: CreateLoanPayload,
  userId?: string
): Promise<string> {
  const client = requireSupabaseClient();
  const basePayload = {
    vendor_id: input.vendorId,
    principal_amount: input.principalAmount,
    interest_amount: input.interestAmount,
    repayment_frequency: input.repaymentFrequency,
    loan_date: input.loanDate,
    repayment_start_date: input.repaymentStartDate,
    due_date: input.dueDate,
    status: input.status,
    purpose: input.purpose || null,
    notes: input.notes || null,
  };

  const payloadWithUser: Record<string, unknown> = userId
    ? { ...basePayload, user_id: userId }
    : basePayload;

  let res = await client
    .from('loans')
    .insert(payloadWithUser)
    .select('id')
    .single();

  if (res.error && res.error.code === 'PGRST204' && userId) {
    res = await client.from('loans').insert(basePayload).select('id').single();
  }

  if (res.error) {
    throw new Error(res.error.message);
  }

  const createdId = toStr((res.data as DbRow).id);
  await logAuditEvent({
    userId,
    action: 'LOAN_CREATED',
    entityType: 'loans',
    entityId: createdId,
    details: {
      vendorId: input.vendorId,
      principalAmount: input.principalAmount,
      interestAmount: input.interestAmount,
    },
  });
  return createdId;
}

export async function updateLoanRecord(
  id: string,
  input: Partial<CreateLoanPayload>,
  userId?: string
): Promise<void> {
  const client = requireSupabaseClient();
  const payload: Record<string, unknown> = {};
  if (input.vendorId !== undefined) payload.vendor_id = input.vendorId;
  if (input.principalAmount !== undefined) payload.principal_amount = input.principalAmount;
  if (input.interestAmount !== undefined) payload.interest_amount = input.interestAmount;
  if (input.repaymentFrequency !== undefined)
    payload.repayment_frequency = input.repaymentFrequency;
  if (input.loanDate !== undefined) payload.loan_date = input.loanDate;
  if (input.repaymentStartDate !== undefined)
    payload.repayment_start_date = input.repaymentStartDate;
  if (input.dueDate !== undefined) payload.due_date = input.dueDate;
  if (input.status !== undefined) payload.status = input.status;
  if (input.purpose !== undefined) payload.purpose = input.purpose || null;
  if (input.notes !== undefined) payload.notes = input.notes || null;

  const { error } = await client.from('loans').update(payload).eq('id', id);
  if (error) {
    throw new Error(error.message);
  }

  await logAuditEvent({
    userId,
    action: 'LOAN_UPDATED',
    entityType: 'loans',
    entityId: id,
    details: payload,
  });
}

export async function deleteLoanRecord(id: string, userId?: string): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client.from('loans').delete().eq('id', id);
  if (error) {
    throw new Error(error.message);
  }
  await logAuditEvent({
    userId,
    action: 'LOAN_DELETED',
    entityType: 'loans',
    entityId: id,
    details: { loanId: id },
  });
}

export interface RecordRepaymentRpcInput {
  loanId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
}

export async function recordRepaymentRpc(
  input: RecordRepaymentRpcInput
): Promise<unknown> {
  const client = requireSupabaseClient();

  // Always execute repayment creation through the PostgreSQL public.record_repayment RPC
  let res = await client.rpc('record_repayment', {
    p_loan_id: input.loanId,
    p_amount: input.amount,
    p_payment_date: input.paymentDate,
    p_payment_method: input.paymentMethod,
    p_reference_number: input.referenceNumber ?? null,
    p_notes: input.notes ?? null,
  });

  if (res.error && res.error.code === 'PGRST202') {
    res = await client.rpc('record_repayment', {
      loan_id: input.loanId,
      amount: input.amount,
      payment_date: input.paymentDate,
      payment_method: input.paymentMethod,
      reference_number: input.referenceNumber ?? null,
      notes: input.notes ?? null,
    });
  }

  if (res.error) {
    throw new Error(res.error.message);
  }

  return res.data;
}

export const vipColors = {
  none:     { bg: 'bg-slate-100',   text: 'text-slate-600',  border: 'border-slate-200' },
  silver:   { bg: 'bg-slate-100',   text: 'text-slate-700',  border: 'border-slate-300' },
  gold:     { bg: 'bg-gold-100',    text: 'text-gold-700',   border: 'border-gold-300'  },
  platinum: { bg: 'bg-violet-100',  text: 'text-violet-700', border: 'border-violet-300'},
  diamond:  { bg: 'bg-azure-100',   text: 'text-azure-700',  border: 'border-azure-300' },
}

export const roomStatusColors = {
  available:   { bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  occupied:    { bg: 'bg-sky-100',     text: 'text-sky-700',     dot: 'bg-sky-500'     },
  dirty:       { bg: 'bg-amber-100',   text: 'text-amber-800',   dot: 'bg-amber-500'   },
  maintenance: { bg: 'bg-rose-100',    text: 'text-rose-700',    dot: 'bg-rose-500'    },
  blocked:     { bg: 'bg-slate-100',   text: 'text-slate-700',   dot: 'bg-slate-500'   },
}

export const bookingStatusColors = {
  pending:      { bg: 'bg-slate-100',   text: 'text-slate-700'   },
  pending_payment: { bg: 'bg-orange-50', text: 'text-orange-800' },
  pending_approval: { bg: 'bg-violet-100', text: 'text-violet-700' },
  confirmed:    { bg: 'bg-sky-100',     text: 'text-sky-700'     },
  checked_in:   { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  checked_out:  { bg: 'bg-slate-100',   text: 'text-slate-700'   },
  cancelled:    { bg: 'bg-rose-100',    text: 'text-rose-700'    },
  no_show:      { bg: 'bg-amber-100',   text: 'text-amber-800'   },
}

export const paymentStatusColors = {
  pending:               { bg: 'bg-amber-50',   text: 'text-amber-800' },
  pending_verification:  { bg: 'bg-violet-100', text: 'text-violet-700' },
  verified:              { bg: 'bg-sky-100',    text: 'text-sky-700' },
  completed:             { bg: 'bg-emerald-100',text: 'text-emerald-700' },
  failed:                { bg: 'bg-rose-100',   text: 'text-rose-700' },
  refunded:              { bg: 'bg-slate-100',  text: 'text-slate-700' },
}

export const invoiceStatusColors = {
  draft:          { bg: 'bg-slate-100',  text: 'text-slate-700' },
  sent:           { bg: 'bg-cyan-50',    text: 'text-cyan-800' },
  partially_paid: { bg: 'bg-amber-50',   text: 'text-amber-800' },
  paid:           { bg: 'bg-emerald-100',text: 'text-emerald-700' },
  overdue:        { bg: 'bg-rose-100',   text: 'text-rose-700' },
  cancelled:      { bg: 'bg-slate-100',  text: 'text-slate-700' },
}

export const priorityColors = {
  low:      { bg: 'bg-slate-100',   text: 'text-slate-600'   },
  normal:   { bg: 'bg-azure-100',   text: 'text-azure-600'   },
  medium:   { bg: 'bg-gold-100',    text: 'text-gold-700'    },
  high:     { bg: 'bg-rose-100',    text: 'text-rose-700'    },
  urgent:   { bg: 'bg-rose-200',    text: 'text-rose-800'    },
  critical: { bg: 'bg-rose-300',    text: 'text-rose-900'    },
}
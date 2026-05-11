-- Add columns for Partial Payments
ALTER TABLE fee_invoices 
ADD COLUMN IF NOT EXISTS paid_amount DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS transactions JSONB DEFAULT '[]';

-- Update Status Check Constraint to allow 'PARTIAL'
ALTER TABLE fee_invoices DROP CONSTRAINT IF EXISTS fee_invoices_status_check;
ALTER TABLE fee_invoices ADD CONSTRAINT fee_invoices_status_check 
CHECK (status IN ('PAID', 'PENDING', 'OVERDUE', 'PARTIAL'));

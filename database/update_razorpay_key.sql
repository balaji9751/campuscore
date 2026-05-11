-- Update Razorpay Key in Database
INSERT INTO academic_settings (key, value)
VALUES ('razorpay_key_id', 'rzp_test_RwAfbwS8vZKXOE')
ON CONFLICT (key) DO UPDATE
SET value = 'rzp_test_RwAfbwS8vZKXOE';

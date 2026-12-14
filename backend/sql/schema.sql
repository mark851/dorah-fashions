-- ============================================================================
-- DORAH FASHIONS — Server-Side SQL Schema (PostgreSQL / SQLite compatible)
-- Supports MarzPay mobile money collections, webhook events, and order ledger.
-- ============================================================================

CREATE TABLE IF NOT EXISTS users (
    uid VARCHAR(128) PRIMARY KEY,
    display_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL,
    role VARCHAR(24) NOT NULL DEFAULT 'customer',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(128) PRIMARY KEY,
    order_number VARCHAR(40) NOT NULL UNIQUE,
    customer_id VARCHAR(128) NOT NULL,
    customer_name VARCHAR(120) NOT NULL,
    customer_email VARCHAR(160) NOT NULL,
    customer_phone VARCHAR(40) NOT NULL,
    delivery_location VARCHAR(120),
    shipping_address VARCHAR(400) NOT NULL,
    payment_method VARCHAR(40) NOT NULL,
    payment_reference VARCHAR(80),
    payment_status VARCHAR(32) NOT NULL DEFAULT 'pending',
    subtotal_ugx BIGINT NOT NULL,
    shipping_fee_ugx BIGINT NOT NULL,
    total_amount_ugx BIGINT NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS marzpay_transactions (
    reference VARCHAR(80) PRIMARY KEY,
    provider_uuid VARCHAR(80),
    order_id VARCHAR(128) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    order_number VARCHAR(40) NOT NULL,
    customer_id VARCHAR(128) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    provider VARCHAR(32) NOT NULL,
    amount_ugx BIGINT NOT NULL,
    currency VARCHAR(8) NOT NULL DEFAULT 'UGX',
    status VARCHAR(32) NOT NULL,
    mode VARCHAR(24) NOT NULL DEFAULT 'sandbox',
    status_message VARCHAR(300) NOT NULL,
    raw_payload TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_srv_marzpay_order ON marzpay_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_srv_marzpay_status ON marzpay_transactions(status);
